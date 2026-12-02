import { Tooltip } from 'antd'
import { LOrDefault } from '@lib/abpUtility'

// Cột "Đang chờ duyệt" cho danh sách phiếu yêu cầu (R7–R14, R23, R42).
// BE trả trong statusHistory: approvalProgress ("2/3 - Kỹ thuật BQL"), pendingApprovers ("Nguyễn A, Trần B").
// Phiếu đã duyệt/từ chối thì các field pending là null -> cột trạng thái vẫn hiển thị người duyệt/ngày duyệt như cũ.
export const renderPendingApproval = (statusHistory: any) => {
  if (statusHistory?.approvalProgress) {
    return (
      <Tooltip title={statusHistory?.pendingApprovers || undefined}>
        <div>
          <div className="fw-semibold">{statusHistory.approvalProgress}</div>
          {statusHistory?.pendingApprovers && (
            <div className="text-muted small text-truncate">{statusHistory.pendingApprovers}</div>
          )}
        </div>
      </Tooltip>
    )
  }

  return '--'
}

// Hàm (không phải hằng) để L() được gọi sau khi đã nạp bản dịch.
export const getColumnPendingApproval = (width: number | string = 180) => ({
  title: LOrDefault('PENDING_APPROVAL', 'Đang chờ duyệt'),
  dataIndex: 'statusHistory',
  key: 'pendingApproval',
  width,
  ellipsis: true,
  render: (statusHistory) => renderPendingApproval(statusHistory)
})
