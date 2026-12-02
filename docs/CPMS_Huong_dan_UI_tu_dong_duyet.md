# CPMS: Hướng dẫn triển khai UI tự động duyệt

Phạm vi: **Cài đặt hệ thống** và **Lịch sử duyệt** của phiếu xác nhận chỉ số điện, chỉ số nước và số lượng xe. Backend chịu trách nhiệm tính hạn và duyệt. UI không tự gọi API duyệt khi hết hạn.

## 1. Cài đặt chung

Trong **Cài đặt hệ thống > Cài đặt chung**, thêm trường số **Số ngày chờ khách thuê trước khi tự duyệt** (`approvalAutoApproveAfterDays`). Dùng ô nhập số và nút **Lưu** hiện có, không cần tạo màn hình riêng hay thêm công tắc bật/tắt.

| Giá trị | Hành vi |
| --- | --- |
| `0` | Tắt tự động duyệt. |
| `1` đến `36500` | Bật tự động duyệt sau số ngày lịch tương ứng. |
| Trống, số âm, số lẻ hoặc vượt `36500` | Không lưu; báo lỗi tại trường nhập. |

Chỉ hiển thị trường cho người có quyền `PagesAdministration.Host.Settings` trong tenant mặc định CPMS (`TenantId = 1`). Không hiện trường dưới dạng mặc định `0` nếu API trả `null` ngoài tenant này. Không dùng quyền hiển thị trên UI thay cho kiểm tra quyền của backend.

Khi thay đổi từ `0` sang số dương, có thể dùng hộp xác nhận trước khi lưu: **Bật tự động duyệt cho phiếu điện, nước và số lượng xe sau {N} ngày chờ khách thuê?** Khi đổi số ngày, không đổi hạn của phiếu đã ghi hạn. Đặt lại `0` sẽ dừng các lượt tự duyệt tiếp theo, không đảo ngược các lần đã duyệt.

### Đọc và lưu

| Thao tác | API |
| --- | --- |
| Đọc cài đặt | `/api/services/app/HostSettings/GetAllSettings` |
| Lưu cài đặt | `/api/services/app/HostSettings/UpdateAllSettings` |

Dùng service proxy hoặc HTTP client CPMS hiện có. Với proxy đã bóc response ABP, giá trị nằm ở `settings.general.approvalAutoApproveAfterDays`; với response thô, đọc trong `result`. Nếu proxy chưa có trường mới, cập nhật kiểu dữ liệu hoặc sinh lại proxy theo API của môi trường test.

API lưu nhận **toàn bộ** `TenantSettingsEditDto`. Bổ sung trường mới vào payload của màn cài đặt hiện có; không gửi chỉ riêng `general.approvalAutoApproveAfterDays`. Giữ các trường đã nhập và những nhóm cấu hình còn lại. Không ghi log toàn bộ payload cài đặt.

```ts
// settings là payload đầy đủ từ luồng lưu hiện tại của màn Cài đặt.
const input = {
  ...settings,
  general: { ...settings.general, approvalAutoApproveAfterDays: days },
};
await hostSettingsService.updateAllSettings(input);
```

Gửi `days` dưới dạng số nguyên JSON, kể cả `0`. Trường bỏ qua hoặc `null` không được dùng để tắt; backend giữ giá trị cũ. Khi đang lưu, vô hiệu hóa nút **Lưu**; nếu lỗi, giữ giá trị người dùng vừa nhập để sửa hoặc thử lại.

## 2. Lịch sử duyệt trên màn chi tiết phiếu

Dùng API hiện có: `/api/services/app/Request/GetListRequestHistory?id={formId}&requestTypeId={typeId}`. `id` là **ID phiếu nghiệp vụ**, không phải `requestId` hoặc ID dòng lịch sử.

| Loại phiếu | `requestTypeId` |
| --- | ---: |
| Xác nhận số lượng xe | `5` |
| Xác nhận chỉ số điện | `7` |
| Xác nhận chỉ số nước | `11` |

Hiển thị từng cấp trong bảng lịch sử hiện có:

| Cột UI | Cách lấy dữ liệu |
| --- | --- |
| Cấp duyệt | `step` và vị trí duyệt hiện có. |
| Người duyệt | Nếu `isSystemApproved === true`, hiển thị **Hệ thống duyệt**. Còn lại ưu tiên `approvedByName`, sau đó `approvedUser.displayName`; bước chưa duyệt để trống. |
| Trạng thái | Giữ cách hiển thị `status` của từng cấp. Tự duyệt vẫn là một lần **Đã duyệt**, không tạo trạng thái riêng cho phiếu. |
| Ngày thực hiện | Dùng `lastModificationTime` cho dòng đã xử lý, định dạng theo cách hiện tại của CPMS. Không dùng `creationTime` làm ngày duyệt. |
| Ghi chú | Hiển thị `description`, ví dụ **Tự động duyệt do quá thời hạn chờ khách thuê**. |

Với dòng do hệ thống duyệt, không dùng đối tượng `approvedUser` để mở hồ sơ nhân viên: backend trả tên tương thích cho client cũ, không phải một tài khoản thật. Tiếp tục dùng `canSendRequest` và trạng thái phiếu cho nút thao tác. Dữ liệu lịch sử cũ không có `isSystemApproved` vẫn hiển thị theo cách cũ.

## 3. Duyệt hoặc từ chối thủ công

Giữ API `/api/services/app/Request/UpdateStatus`. Khi người dùng bấm trên cấp đang chờ và có quyền thao tác, gửi thêm `expectedHistoryId` bằng `id` của **dòng lịch sử đang được thao tác** trong response trên. Không dùng `step` hoặc `requestId` cho trường này.

```json
{
  "id": 30160,
  "requestTypeId": 7,
  "statusId": 2,
  "description": "",
  "expectedHistoryId": 41285
}
```

Ví dụ trên là duyệt (`statusId = 2`); từ chối dùng `3` và giữ quy tắc nhập lý do hiện có. Sau khi lưu thành công, tải lại phiếu và lịch sử. Nếu API báo cấp duyệt đã thay đổi, tải lại dữ liệu và yêu cầu người dùng kiểm tra; **không tự gửi lại** với ID của cấp mới.

## 4. Phạm vi không làm trên UI

- Không tính hạn từ `creationTime`, ngày gửi BQL hoặc đồng hồ trình duyệt. Mốc đúng là **ngày phiếu đến lượt khách thuê**, theo giờ Việt Nam.
- API lịch sử hiện không trả ngày tự duyệt. Không hiện bộ đếm hay ngày dự kiến bằng cách suy ra từ cấu hình hiện tại. Nếu cần hiển thị hạn, bổ sung trường đọc từ backend trong yêu cầu riêng.
- Không thêm nút **Duyệt tự động ngay**. Quartz quét khoảng 15 phút một lần, không bảo đảm cập nhật đúng 00:00. Không tự tạo phí từ UI.

## 5. Checklist nghiệm thu UI

- [ ] Người có quyền đọc và lưu được `0`, `3`; người ngoài phạm vi không thấy trường. Lưu không làm mất cấu hình khác.
- [ ] Chặn trống, `-1`, `1.5`, `36501`. Đọc lại sau khi lưu hiển thị đúng giá trị.
- [ ] Lịch sử cả ba loại phiếu hiển thị đúng tên người duyệt tay hoặc **Hệ thống duyệt**, ngày thực hiện và ghi chú.
- [ ] Phiếu đến lượt khách thuê ngày 18/11, cài 3 ngày: chưa duyệt ngày 20/11, đủ hạn từ 21/11. Nếu khách thuê duyệt tay trước hạn, các cấp sau làm theo luồng thường.
- [ ] Khi job vừa duyệt trong lúc người dùng đang mở màn hình, thao tác cũ bị từ chối và UI tải lại đúng trạng thái mới.
