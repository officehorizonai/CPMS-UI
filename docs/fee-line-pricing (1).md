# Cập nhật đơn giá phí điện/nước

## API sử dụng

Giữ API hiện có: `FeeGenerate.UpdateUtilityUnitPrice`.
Không dùng `UpdateFeeGenerateFeeDetailAmount` để cập nhật đơn giá điện/nước.
Không thêm API mới; không thay đổi phí gửi xe, phí thuê hoặc phí quản lý.

### Sửa một dòng đồng hồ

```json
{
  "id": 45,
  "feeGenerateFeeDetailLogId": 123,
  "unitPrice": 5000
}
```

- `id`: ID khoản phí sinh ra (`FeeGenerateFeeDetail.Id`), không phải ID kỳ phí.
- `feeGenerateFeeDetailLogId`: ID dòng đồng hồ thuộc khoản phí đó,
  lấy từ `feeGenerateFeeDetailLogs[].id`.
- `unitPrice`: đơn giá mới; không âm và tối đa 3 chữ số thập phân.
- Chỉ dòng được chọn thay đổi đơn giá; giữ nguyên chỉ số và sản lượng.

### Giữ tương thích cách gọi cũ

```json
{
  "id": 45,
  "unitPrice": 5000
}
```

Nếu không gửi `feeGenerateFeeDetailLogId`, API áp dụng đơn giá cho tất cả dòng
đồng hồ của khoản phí, giống hành vi cũ. Giao diện sửa từng dòng phải gửi ID dòng.

## Dữ liệu tự động cập nhật

1. Thành tiền mỗi dòng = sản lượng × đơn giá mới.
2. Tính lại VAT và phí môi trường/VAT phí môi trường nếu có cấu hình.
3. Đồng bộ các dòng `FeeDetailLogs` đã xác nhận tương ứng.
4. Cộng lại tiền trước VAT, VAT và tiền phải thu của khoản phí.
5. Cộng lại `FeeGenerate.TotalAmount` từ các khoản phí đang hoạt động, hợp lệ.

Khi nhiều dòng có đơn giá khác nhau, đơn giá tổng hợp của khoản phí là `null`;
giao diện hiển thị đơn giá theo từng dòng, không dùng một giá chung cho tất cả.

## Kiểm tra trước khi cho sửa

- Chỉ cho phép phí điện/nước trong dự án hiện tại, đang hoạt động và hợp lệ.
- Kỳ phí đã sinh xong, chờ xác nhận hoặc đã xác nhận; không đang chạy job.
- Không có IPC đang liên kết; không có thanh toán hoặc khấu trừ thành công.
- Nếu đã xác nhận, dữ liệu chi tiết phải khớp với dữ liệu sinh phí trước khi sửa.
- Nếu không xác định duy nhất dòng đã xác nhận, từ chối thay vì gán nhầm đồng hồ.
- Không tự tạo lại hoặc thay thế các dòng đã xác nhận bị thiếu/sai lệch.

## Thông báo phí

Sau khi cập nhật thành công, tải lại dữ liệu và tạo lại thông báo phí.
Thông báo điện/nước dùng thành tiền và VAT đã lưu; giữ đúng cách làm tròn VAT
trên khoản phí, có xử lý dữ liệu cũ lưu tiền sau VAT vào trường tiền trước VAT.
Đơn giá trên PDF hiển thị tối đa 3 chữ số thập phân.
File PDF cũ không tự thay đổi và không có email được gửi tự động.

## Kiểm thử

```powershell
dotnet build src/CPMS.Core/CPMS.Core.csproj --no-restore
dotnet test tests/CPMS.UtilityPricing.Tests/CPMS.UtilityPricing.Tests.csproj
```

Tests dùng entity thật từ DLL Core Debug và source calculator của Application.
Chưa kiểm thử API với DB, thao tác giao diện hoặc tạo PDF trên UAT/Production.
Không có migration hoặc thay đổi appsettings; cần build/deploy backend và nối
editor đơn giá vào API này trước khi kiểm tra luồng thực tế.
