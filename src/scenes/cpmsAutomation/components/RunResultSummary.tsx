import { Alert } from 'antd'
import { LOrDefault } from '@lib/abpUtility'
import { CpmsAutomationRunResult } from '@services/cpmsAutomation/cpmsAutomationService'

const tr = LOrDefault

interface Props {
  result: CpmsAutomationRunResult
}

// Hiển thị kết quả Preview (dryRun = true) hoặc RunNow (dryRun = false).
const RunResultSummary = ({ result }: Props) => {
  const contractReminders = result.contractReminders ?? 0
  const confirmReminders = result.confirmReminders ?? 0
  const autoApproved = result.autoApproved ?? 0
  const unpaidFeeReminders = result.unpaidFeeReminders ?? 0
  const counts = [contractReminders, confirmReminders, autoApproved, unpaidFeeReminders]

  const detail = result.dryRun
    ? tr(
        'CPMS_AUTOMATION_PREVIEW_RESULT',
        `Sẽ ảnh hưởng: ${contractReminders} HĐ được nhắc, ${confirmReminders} phiếu nhắc xác nhận, ` +
          `${autoApproved} phiếu tự duyệt, ${unpaidFeeReminders} công ty nhắc phí`,
        ...counts
      )
    : tr(
        'CPMS_AUTOMATION_RUN_RESULT',
        `Đã chạy: ${contractReminders} HĐ được nhắc, ${confirmReminders} phiếu nhắc xác nhận, ` +
          `${autoApproved} phiếu tự duyệt, ${unpaidFeeReminders} công ty nhắc phí`,
        ...counts
      )

  return (
    <Alert
      showIcon
      type={result.dryRun ? 'info' : 'success'}
      message={detail}
      description={
        result.dryRun
          ? tr(
              'CPMS_AUTOMATION_PREVIEW_NOTE',
              'Đây là kết quả xem trước theo dữ liệu hiện tại (tính cả các tác vụ đang tắt). ' +
                'Chưa gửi email và chưa duyệt phiếu nào.'
            )
          : undefined
      }
    />
  )
}

export default RunResultSummary
