import http from '../httpService'

// Cấu hình tự động theo dự án (R16, R42). ProjectId lấy từ token.
// Tài liệu: docs/CPMS_DieuChinhTinhNang_2026-11-22_FE_API.md, mục 6.
export interface CpmsAutomationSettings {
  contractExpiryReminderEnabled: boolean
  contractExpiryReminderDays: number
  contractExpiryReminderEmails: string[]

  confirmReminderEnabled: boolean
  confirmReminderAfterDays: number
  autoApproveEnabled: boolean
  autoApproveAfterDays: number

  unpaidFeeReminderEnabled: boolean
  unpaidFeeReminderAfterDays: number
  unpaidFeeReminderRepeatDays: number
}

export interface CpmsAutomationRunResult {
  contractReminders: number
  confirmReminders: number
  autoApproved: number
  unpaidFeeReminders: number
  dryRun: boolean
}

// Giá trị mặc định khi API chưa trả cấu hình: mọi tác vụ đều tắt.
export const defaultCpmsAutomationSettings: CpmsAutomationSettings = {
  contractExpiryReminderEnabled: false,
  contractExpiryReminderDays: 60,
  contractExpiryReminderEmails: [],
  confirmReminderEnabled: false,
  confirmReminderAfterDays: 2,
  autoApproveEnabled: false,
  autoApproveAfterDays: 5,
  unpaidFeeReminderEnabled: false,
  unpaidFeeReminderAfterDays: 0,
  unpaidFeeReminderRepeatDays: 7
}

class CpmsAutomationService {
  public async getSettings(): Promise<CpmsAutomationSettings> {
    const res = await http.get('api/services/app/CpmsAutomation/GetSettings')
    const result = res.data?.result || {}
    return {
      ...defaultCpmsAutomationSettings,
      ...result,
      contractExpiryReminderEmails: result.contractExpiryReminderEmails || []
    }
  }

  public async updateSettings(body: CpmsAutomationSettings): Promise<any> {
    const res = await http.put('api/services/app/CpmsAutomation/UpdateSettings', body)
    return res.data?.result
  }

  // Xem trước: không gửi email, không duyệt phiếu.
  public async preview(): Promise<CpmsAutomationRunResult> {
    const res = await http.post('api/services/app/CpmsAutomation/Preview')
    return res.data?.result
  }

  // Chạy thật ngay cho dự án hiện tại.
  public async runNow(): Promise<CpmsAutomationRunResult> {
    const res = await http.post('api/services/app/CpmsAutomation/RunNow')
    return res.data?.result
  }
}

export default new CpmsAutomationService()
