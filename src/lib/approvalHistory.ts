import dayjs from 'dayjs'
import { LOrDefault } from './abpUtility'

// Dùng cho bảng lịch sử duyệt của các phiếu có thể được hệ thống tự duyệt
// (xác nhận chỉ số điện, chỉ số nước, số lượng xe).

// Tên người duyệt hiển thị trên UI. Với dòng hệ thống duyệt, `approvedUser` chỉ là tên tương thích
// cho client cũ, không phải tài khoản thật, nên không dùng tới.
export const getApproverName = (item: any): string | undefined => {
  if (item?.isSystemApproved === true) {
    return LOrDefault('SYSTEM_APPROVED', 'Hệ thống duyệt')
  }
  return item?.approvedByName || item?.approvedUser?.displayName || undefined
}

// Chuẩn hóa danh sách lịch sử để đổ vào Form.List `histories`.
export const mapApprovalHistoriesForForm = (list: any[] | undefined | null) =>
  (list ?? []).map((item) => ({
    ...item,
    approverName: getApproverName(item),
    lastModificationTime: item?.lastModificationTime ? dayjs(item.lastModificationTime) : null
  }))

// ID dòng lịch sử (cấp duyệt) mà người dùng hiện tại đang thao tác, gửi kèm UpdateStatus
// dưới tên `expectedHistoryId` để backend từ chối nếu cấp duyệt đã thay đổi.
export const getPendingHistoryId = (list: any[] | undefined | null): number | undefined =>
  (list ?? []).find((item) => item?.canSendRequest === true)?.id
