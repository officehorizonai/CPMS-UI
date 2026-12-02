# CPMS - Điều chỉnh tính năng (22/11/2026) - Tài liệu cho FE

> Nguồn: `Tổng hợp điều chỉnh tính năng CPMS (3).xlsx`. Chỉ xử lý các dòng **có ghi chú** và **không tô vàng**.
> Đã bỏ qua: dòng tô vàng R28 (Xác nhận chỉ số điện), R30 (Xác nhận chỉ số nước), R41 (App di động khách thuê) và các dòng không có ghi chú.
> Branch: `NamLong/Develop`. Script DB: `Desktop\SCRIPT\22-11-2026_CPMS.sql` (đã chạy trên DevCPMSDb, chạy lại nhiều lần được).
> `ProjectId` của tất cả API lấy từ token (như hiện tại). Tất cả API mới đều cần đăng nhập.

## 1. Tổng hợp theo dòng Excel

| Dòng | Mục | Yêu cầu | Backend | FE cần làm |
|---|---|---|---|---|
| R5 | Nhân viên | Xuất Excel | ✅ `GET /api/ReportExport/Employees` | Nút "Xuất Excel" |
| R7, R8 | Vận chuyển vào / ra | Báo cáo, cột cấp duyệt đang chờ, form mẫu | ✅ Export + cột cấp duyệt | Nút xuất, cột mới, **form mẫu (FE)** |
| R9 | Thi công ngắn hạn (Cải tạo nội thất) | như trên | ✅ | như trên + đổi tên menu thành "Thi công ngắn hạn" |
| R10 | Thi công dài hạn (Danh sách thi công) | như trên | ✅ | như trên + đổi tên menu thành "Thi công dài hạn" |
| R11 | Sự kiện | như trên + **file đính kèm bắt buộc** | ✅ chặn gửi duyệt khi chưa có file | Bắt buộc chọn file ở form khách thuê |
| R12 | Tăng ca & làm việc ngoài giờ | + **Tên quản lý, SĐT (bắt buộc)**; máy lạnh bỏ cột đơn giá, tổng tiền | ✅ thêm `managerName`, `managerPhone` (bắt buộc) | Thêm 2 trường. **Ẩn cột Đơn giá / Tổng tiền** ở bảng máy lạnh phía khách thuê (FE) |
| R13 | Yêu cầu thẻ thang máy | + **file đính kèm bắt buộc** | ✅ | Bắt buộc chọn file |
| R14 | Yêu cầu thẻ xe | + **file đính kèm bắt buộc** | ✅ | Bắt buộc chọn file |
| R15 | Thứ tự các yêu cầu | Vào, Ra, Thẻ xe, Thẻ thang máy, Tăng ca, Sự kiện, TC ngắn hạn, TC dài hạn | ✅ `RequestConfig/GetAll` trả `sortOrder` và đã sắp xếp | Sắp xếp **menu** theo thứ tự này (xem mục 4) |
| R16 | Hợp đồng (Công ty - BQL) | Xuất báo cáo; cấu hình nhắc HĐ sắp hết hạn trước 2 tháng | ✅ Export + job nhắc hằng ngày + API cấu hình | Nút xuất; màn hình cấu hình (mục 6) |
| R20 | Góp ý | Báo cáo Excel; lịch sử chat từ trên xuống | ✅ Export; `IsAscending=true` cho chat | Nút xuất; gọi chat với `IsAscending=true` |
| R22 | Quản lý xe | Ngày bắt đầu / kết thúc → tính phí theo kỳ; loại phí theo loại xe | ✅ (mục 7) | Thêm 2 ô ngày khi gán xe vào thẻ |
| R23 | Xác nhận số lượng xe | Thêm cột tiến độ người duyệt | ✅ cột cấp duyệt + Export | Thêm cột |
| R24 | Quản lý thẻ thang máy | Thêm mới | ✅ module mới `ElevatorCard` | Màn hình mới (mục 8) |
| R25 | Kế hoạch vệ sinh | Xuất báo cáo | ✅ **đã có sẵn** `GET /api/Export/ServicePlan` | Gắn nút xuất (Type = 0 Vệ sinh, 1 Cây cảnh) |
| R27 | Ghi chỉ số điện | Xuất báo cáo, "điều chỉnh chức năng" | ✅ Export. ⚠️ "Điều chỉnh chức năng" chưa rõ nội dung | Nút xuất. Cần BA làm rõ phần điều chỉnh |
| R29 | Ghi chỉ số nước | Xuất báo cáo | ✅ Export | Nút xuất |
| R35 | Luồng duyệt | Chỉ hiện công ty có HĐ của dự án | ✅ `Company/GetList?onlyHasLeaseAgreementInProject=true` | Đổi API dropdown công ty ở màn Luồng duyệt |
| R40 | Quyền truy cập | Cột diễn giải quyền bằng tiếng Việt | ✅ `descriptionVi` | Thêm cột |
| R42 | Khách thuê - phiếu yêu cầu, xác nhận chỉ số điện, nước, xe | Cột người duyệt; nhắc khi chưa thanh toán; tự duyệt sau N ngày nếu khách không xác nhận | ✅ cột cấp duyệt (cả API phía khách thuê) + job + cấu hình (mục 6) | Thêm cột; màn hình cấu hình |
| R44 | Dropdown | Chỉ hiện dữ liệu của dự án / HĐ của khách thuê | ✅ một phần (mục 9) | Rà soát dropdown, dùng đúng API |
| R45 | File hướng dẫn sử dụng | | ❌ không thuộc BE | BA / FE |

## 2. Cột "Cấp duyệt đang chờ" (R7–R14, R23, R42)

Mọi API danh sách phiếu yêu cầu trả thêm các field trong `statusHistory`, cả phía BQL (`GetAll`) lẫn phía khách thuê (`GetAllByResident`):
`RegistrationInOutForm`, `RenovationForm`, `ConstructionListForm`, `EventPlanningForm`, `OverTimeForm`, `CardRequestForm`, `VehicleRegistrationForm`, `ElectricForm`, `WaterForm`.

```json
"statusHistory": {
  "statusId": 1,
  "aprrovalUser": null,
  "approvalDate": null,
  "pendingStep": 2,                       // cấp đang chờ duyệt (null nếu không còn chờ)
  "totalStep": 3,                         // tổng số cấp duyệt
  "pendingPositionName": "Kỹ thuật BQL",  // chức vụ đang chờ duyệt
  "pendingApprovers": "Nguyễn A, Trần B", // người có quyền duyệt cấp này
  "approvalProgress": "2/3 - Kỹ thuật BQL"
}
```

Gợi ý hiển thị: cột **"Đang chờ duyệt"** = `approvalProgress`, tooltip = `pendingApprovers`. Khi phiếu đã duyệt hoặc bị từ chối thì các field pending là `null`; khi đó dùng `aprrovalUser` / `approvalDate` như cũ.

## 3. Xuất Excel - `api/ReportExport/*` (GET, trả file .xlsx)

Query string **giống hệt bộ lọc** của API danh sách tương ứng; API không phân trang và xuất toàn bộ kết quả theo bộ lọc. Quyền dùng giống quyền xem danh sách. Tải về bằng `responseType: 'blob'`, tên file lấy từ header `Content-Disposition`.

| Màn hình | API | Bộ lọc (giống API) |
|---|---|---|
| Nhân viên | `/api/ReportExport/Employees` | `Employees/GetAll` |
| Hợp đồng Công ty-BQL | `/api/ReportExport/Contracts` | `Contracts/FilterContracts` (thêm `IsIncludeExpired=true` nếu muốn lấy cả HĐ hết hạn) |
| Góp ý | `/api/ReportExport/Feedbacks` | `Feedback/GetAll` |
| Vận chuyển vào/ra | `/api/ReportExport/InOutForms` | `RegistrationInOutForm/GetAll` (`TypeId` 0 = vào, 1 = ra) |
| Thi công ngắn hạn | `/api/ReportExport/RenovationForms` | `RenovationForm/GetAll` |
| Thi công dài hạn | `/api/ReportExport/ConstructionListForms` | `ConstructionListForm/GetAll` |
| Sự kiện | `/api/ReportExport/EventPlanningForms` | `EventPlanningForm/GetAll` |
| Tăng ca | `/api/ReportExport/OverTimeForms` | `OverTimeForm/GetAll` |
| Yêu cầu thẻ thang máy / thẻ xe | `/api/ReportExport/CardRequestForms?CardKind=1` (thang máy) / `CardKind=2` (xe) | `CardRequestForm/GetAll` |
| Xác nhận số lượng xe | `/api/ReportExport/VehicleRegistrationForms` | `VehicleRegistrationForm/GetAll` |
| Ghi / xác nhận chỉ số điện | `/api/ReportExport/ElectricForms` | `ElectricForm/GetAll` |
| Ghi / xác nhận chỉ số nước | `/api/ReportExport/WaterForms` | `WaterForm/GetAll` |
| Thẻ thang máy | `/api/ReportExport/ElevatorCards` | `ElevatorCard/GetAll` |
| Kế hoạch vệ sinh / cây cảnh | `/api/Export/ServicePlan` (**đã có**) | `ServicePlans/GetServicePlan` |

Ngày giờ trong file đã được đổi sang múi giờ cấu hình của hệ thống (giờ Việt Nam), định dạng `dd/MM/yyyy` hoặc `dd/MM/yyyy HH:mm`.
Báo cáo Góp ý có thêm cột **"Lịch sử trao đổi"**: tin nhắn (không gồm tin nội bộ) xếp từ cũ đến mới, mỗi dòng có dạng `[dd/MM/yyyy HH:mm] Người gửi: nội dung`.

Các báo cáo phiếu yêu cầu có chung bộ cột: STT, Mã phiếu, Loại yêu cầu, Công ty, Mã công ty, Người liên hệ, SĐT, Từ ngày, Đến ngày, Nội dung, Trạng thái, **Tiến độ duyệt, Cấp duyệt đang chờ, Người duyệt đang chờ**, Người duyệt/từ chối, Ngày duyệt, Người tạo, Ngày tạo.

## 4. Thứ tự loại yêu cầu (R15)

`GET /api/services/app/RequestConfig/GetAll`: mỗi item có thêm `sortOrder`, và danh sách đã được sắp xếp tăng dần theo field này.

| sortOrder | requestTypeId | Hiển thị |
|---:|---:|---|
| 1 | 1 (InOut) | **Vận chuyển vào**, rồi **Vận chuyển ra** (cùng 1 loại, FE tách theo `TypeId`) |
| 2 | 12 (CardRequest) | **Yêu cầu thẻ xe** (`CardKind=2`), rồi **Yêu cầu thẻ thang máy** (`CardKind=1`) |
| 3 | 3 | Tăng ca & làm việc ngoài giờ |
| 4 | 4 | Sự kiện |
| 5 | 2 | Thi công ngắn hạn |
| 6 | 6 | Thi công dài hạn |
| 7+ | 5, 7, 11, 10, 8, 9 | Xác nhận xe, Chỉ số điện, Chỉ số nước, ... |

Menu sidebar do FE quản lý nên FE cần sắp xếp lại menu theo đúng thứ tự trên.

## 5. Form phiếu yêu cầu

### 5.1 Tăng ca - `OverTimeForm/Create`, `OverTimeForm/Update`

Thêm 2 field **bắt buộc**:

```json
{
  "managerName": "Nguyễn Văn A",   // bắt buộc, tối đa 256 ký tự
  "managerPhone": "0909123456"     // bắt buộc, 8-20 ký tự gồm số, khoảng trắng, + - ( ) .
}
```

Response (`Get`, `GetAll`, `GetAllByResident`) cũng trả về `managerName`, `managerPhone`. Thiếu một trong hai field thì API trả lỗi validation (400).
⚠️ App mobile hoặc client cũ gọi `OverTimeForm/Create` hay `Update` mà không gửi 2 field này sẽ bị lỗi, cần cập nhật cùng lúc.

Bảng máy lạnh: BE vẫn trả `pricePerHour` và `totalPrice` (BQL vẫn dùng). FE ẩn 2 cột này ở màn hình **khách thuê**.

### 5.2 File đính kèm bắt buộc - Sự kiện, Yêu cầu thẻ thang máy, Yêu cầu thẻ xe

Luồng upload không đổi:
1. `Create`, nhận `uniqueId`.
2. Upload file qua `api/Documents/UploadEventPlanningFormDocument` hoặc `api/Documents/UploadCardRequestFormDocument`.
3. Gửi duyệt bằng `Request/UpdateStatus` với `statusId = 1`.

Ở bước 3, nếu phiếu **chưa có file**, BE trả lỗi: `"Vui lòng đính kèm file trước khi gửi yêu cầu."`. FE nên chặn ngay ở form (bắt buộc chọn ít nhất 1 file) để người dùng không phải chờ đến bước gửi.

### 5.3 Form mẫu

"Màn hình chi tiết bên cho thuê: thêm form mẫu" do FE làm (file mẫu tĩnh hoặc link tải). BE không thay đổi.

## 6. Cấu hình tự động (R16, R42) - `CpmsAutomation`

Một màn hình cấu hình theo dự án (đặt trong mục Cấu hình / Luồng duyệt):

- `GET  /api/services/app/CpmsAutomation/GetSettings`
- `PUT  /api/services/app/CpmsAutomation/UpdateSettings`: cần quyền `PagesAdministration.RequestConfig.Update`
- `POST /api/services/app/CpmsAutomation/Preview`: **xem trước** (không gửi email, không duyệt phiếu). Trả về số HĐ sẽ được nhắc, số phiếu sẽ nhắc / tự duyệt, số công ty sẽ nhắc phí, tính cả các tác vụ đang tắt. Nên gọi sau khi lưu cấu hình để hiển thị "Sẽ ảnh hưởng: ...".
- `POST /api/services/app/CpmsAutomation/RunNow`: chạy thật ngay cho dự án hiện tại; cần quyền `PagesAdministration.RequestConfig.Update`.

Response của `Preview` / `RunNow`: `{ "contractReminders": 0, "confirmReminders": 2, "autoApproved": 2, "unpaidFeeReminders": 0, "dryRun": true }`

**Mặc định tất cả tác vụ đều tắt.** Dự án phải bật trong màn cấu hình thì job mới gửi email hoặc tự duyệt.

```json
{
  "contractExpiryReminderEnabled": false,     // nhắc HĐ sắp hết hạn (mặc định tắt)
  "contractExpiryReminderDays": 60,           // trước bao nhiêu ngày (mặc định 60 = 2 tháng)
  "contractExpiryReminderEmails": ["bql@x.vn"],// email nhận thêm (ngoài người/email đã cấu hình trên từng HĐ)

  "confirmReminderEnabled": false,            // nhắc khách chưa xác nhận chỉ số điện / nước / số lượng xe
  "confirmReminderAfterDays": 2,              // sau N ngày kể từ khi gửi phiếu; mỗi ngày nhắc tối đa 1 lần
  "autoApproveEnabled": false,                // tự duyệt khi khách không xác nhận
  "autoApproveAfterDays": 5,

  "unpaidFeeReminderEnabled": false,          // nhắc khách chưa thanh toán phí
  "unpaidFeeReminderAfterDays": 0,            // quá hạn (DueDate) bao nhiêu ngày thì nhắc
  "unpaidFeeReminderRepeatDays": 7            // lặp lại mỗi N ngày nếu vẫn chưa thanh toán
}
```

Job chạy hằng ngày lúc **08:00 (giờ VN)**.
- **Nhắc HĐ**: mỗi HĐ (Công ty - BQL) chỉ nhắc 1 lần cho mỗi ngày hết hạn; nếu gia hạn (đổi ngày hết hạn) thì sẽ nhắc lại. Nếu HĐ có cấu hình nhắc riêng (`Reminder.ReminderInDay` / `RemindBefore`) thì dùng cấu hình đó, nếu không thì dùng `contractExpiryReminderDays`.
- **Nhắc xác nhận / tự duyệt**: chỉ áp dụng khi cấp duyệt đang chờ là cấp của **khách thuê** (Position.TypeId = Tenant). Khi tự duyệt, hệ thống duyệt các cấp khách thuê liên tiếp. Nếu cấp tiếp theo là BQL thì phiếu chuyển sang chờ BQL duyệt và BQL nhận email như bình thường. Nếu là cấp cuối thì phiếu được duyệt hoàn tất và chỉ số được áp vào đồng hồ. Ghi chú trên lịch sử duyệt: *"Hệ thống tự động duyệt do khách thuê không xác nhận sau N ngày."*
- **Nhắc phí**: gửi email về `PrimaryEmail`, `SecondEmail`, `ContactEmail` của công ty, kèm bảng các khoản phí quá hạn.

## 7. Quản lý xe (R22)

- `Card/Create`, `Card/Update`: trong `vehicleAttachment` thêm `fromDate`, `toDate` (tùy chọn). Đây là ngày bắt đầu / kết thúc gửi xe.
  - Không truyền `fromDate`: giữ giá trị cũ, nếu chưa có thì lấy ngày hiện tại.
  - `toDate < fromDate`: lỗi `"Ngày kết thúc gửi xe phải lớn hơn hoặc bằng ngày bắt đầu."`
  - Màn `VehicleDetail` vốn đã có `fromDate` / `toDate`.
- Phí gửi xe của kỳ phí được **chia theo số ngày** xe nằm trong kỳ, dựa vào 2 ngày trên. Logic này đã có sẵn trong phiếu xác nhận số lượng xe.
- **Giá theo loại xe**: BE chọn giá trong cấu hình phí gửi xe (`FeeParkingConfiguration`) theo `VehicleTypeId` của xe: Xe đạp = 1, Xe máy = 2, Ô tô = 3. Nếu loại xe không có giá riêng thì lấy dòng cấu hình không gắn loại xe, rồi đến dòng đầu tiên (giữ hành vi cũ). FE màn cấu hình phí gửi xe cho phép nhập **mỗi loại xe 1 dòng giá**.

## 8. Quản lý thẻ thang máy (R24 - mới)

Dùng chung quyền với Yêu cầu thẻ: `PagesAdministration.CardRequestForm.Read/Create/Update/Delete/Detail`.

| API | Method | Ghi chú |
|---|---|---|
| `/api/services/app/ElevatorCard/GetAll` | GET | lọc: `Keyword` (số thẻ / người dùng / SĐT / công ty), `CompanyId`, `UnitId`, `Status`, `ExpiredFrom`, `ExpiredTo`, `SkipCount`, `MaxResultCount` |
| `/api/services/app/ElevatorCard/GetAllByResident` | GET | phía khách thuê, tự lọc theo công ty của user |
| `/api/services/app/ElevatorCard/Get?Id=` | GET | |
| `/api/services/app/ElevatorCard/Create` | POST | body bên dưới |
| `/api/services/app/ElevatorCard/Update` | PUT | body + `id` |
| `/api/services/app/ElevatorCard/UpdateStatus?id=&status=&note=` | PUT | đổi trạng thái nhanh |
| `/api/services/app/ElevatorCard/Delete?Id=` | DELETE | xóa mềm |
| `/api/ReportExport/ElevatorCards` | GET | xuất Excel |

```json
{
  "companyId": 12,
  "unitId": 2886,                 // tùy chọn
  "cardNumber": "TM-000123",      // bắt buộc, duy nhất trong dự án
  "holderName": "Nguyễn Văn A",
  "holderPhone": "0909123456",
  "allowedFloors": "B1, 1, 5-7",
  "issueDate": "2026-11-22",
  "expiredDate": "2027-11-22",    // >= issueDate
  "status": 1,                    // 1 Đang sử dụng, 2 Tạm khóa, 3 Báo mất, 4 Đã hủy
  "cardRequestFormId": 55,        // tùy chọn: phiếu yêu cầu thẻ thang máy sinh ra thẻ
  "note": ""
}
```

Response có thêm: `companyName`, `companyCode`, `unitCode`, `statusName`, `creatorName`, `creationTime`, ...

## 9. Dropdown theo dự án (R35, R44)

| Nhu cầu | API |
|---|---|
| Công ty có HĐ thuê **đang hiệu lực** trong dự án (Luồng duyệt, các form BQL tạo cho khách) | `GET /api/services/app/Company/GetList?onlyHasLeaseAgreementInProject=true` |
| Như trên nhưng tính cả HĐ đã hết hạn (báo cáo) | `...&includeExpiredLeaseAgreement=true` |
| Tất cả công ty (màn tạo hợp đồng thuê cho công ty mới) | `GET /api/services/app/Company/GetList` (không đổi) |
| Mặt bằng của dự án | `Units/GetLists`, `Units/GetListUnits` (đã lọc theo dự án) |
| Mặt bằng thuộc HĐ của khách thuê (giao diện khách thuê) | `Units/GetAllUnitByLa`, `Units/GetAllUnitByCurrentEmployee` (đã có) |
| Hợp đồng (Công ty-BQL) | `Contracts/FilterContracts` (đã lọc theo dự án) |

FE cần rà soát các dropdown ở giao diện khách thuê để dùng đúng API "theo HĐ của khách thuê" ở trên.

## 10. Quyền truy cập (R40)

`Role/GetAllPermissions` và `Role/GetRoleForEdit` (`permissions[]`) có thêm field **`descriptionVi`**. Giá trị lấy theo thứ tự ưu tiên:
1. Bản dịch tiếng Việt trong bảng ngôn ngữ, nếu có.
2. Diễn giải sinh từ tên quyền, ví dụ `PagesAdministration.Contract.Export`: "Hợp đồng - Xuất Excel".

FE thêm cột **"Diễn giải"** = `descriptionVi`. Muốn sửa câu chữ thì cập nhật bản dịch `vi` (nguồn `ServiceRoles`) trong màn Ngôn ngữ.

## 11. Góp ý - lịch sử chat từ trên xuống (R20)

`ChatMessage/GetAll` và `ChatMessage/GetAllV1` có thêm tham số `IsAscending=true`. Khi bật, tin nhắn được sắp xếp từ **cũ đến mới** và phân trang theo chiều đó (trang 1 = các tin cũ nhất). Không truyền tham số thì giữ hành vi cũ.

## 12. Còn mở / cần BA xác nhận

1. **R27** "điều chỉnh chức năng" (Ghi chỉ số điện): chưa rõ nội dung. Hiện mới làm export.
2. **R42** "nhắc nhở nếu khách chưa thanh toán": đã làm job nhắc **phí quá hạn chưa thanh toán** qua email (mặc định tắt). Cần xác nhận đúng ý nghĩa, vì cũng có thể hiểu là "nhắc khách chưa xác nhận chỉ số"; trường hợp này cũng đã làm (`confirmReminder*`).
3. **R43** (dịch đồng nhất tiếng Việt) không có ghi chú nên chưa xử lý. R40 đã có diễn giải tiếng Việt cho quyền.
4. **R45** file hướng dẫn sử dụng: không thuộc BE.
