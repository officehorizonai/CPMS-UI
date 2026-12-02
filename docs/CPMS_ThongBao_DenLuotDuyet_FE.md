# CPMS - Bấm thông báo (chuông) mở chi tiết phiếu

BE gửi sẵn đường dẫn trong dữ liệu thông báo. **FE không tự map route theo Type nữa.**

- `notificationName = "App.SendEmailPosition"`: tới lượt duyệt.
- `notificationName = "App.SendEmailResultApproval"`: phiếu đã duyệt / từ chối.

Bấm vào thông báo:

```ts
const url = notification.data.properties.Url; // vd "ticket-request-event/20061"
if (url) navigate(`/${url}`);
```

`Url` là đường dẫn tương đối (không có domain), giống link trong email:

| Loại phiếu | Url |
|---|---|
| Vận chuyển vào / ra | `transport-in-out/{id}` |
| Cải tạo | `ticket-request-renovation/{id}` |
| Tăng ca | `ticket-request-overtime/{id}` |
| Sự kiện | `ticket-request-event/{id}` |
| Thi công | `ticket-request-construction/{id}` |
| Xác nhận chỉ số điện | `confirm-meter-electric-office/{id}` |
| Xác nhận chỉ số nước | `confirm-meter-water-office/{id}` |
| Xác nhận số lượng xe | `confirm-quality-vehicle` |
| Thẻ thang máy & xe | `ticket-request-card/{id}` |

Loại phiếu chưa có route trong bảng trên thì `Url` rỗng: FE giữ cách mở cũ.

Chỉ thông báo tạo sau khi deploy BE mới có `Url`.
