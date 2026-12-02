import http from '../httpService'
import { LNotification } from '../../lib/abpUtility'
import { notifySuccess } from '../../lib/helper'

interface CompanyFeeNoticeEmailSetting {
  companyId: number
  projectId: number
  feeNoticeAdditionalEmails: string[]
}

export interface CompanyFeeNoticeEmailSettingListItem extends CompanyFeeNoticeEmailSetting {
  companyCode?: string
  companyName?: string
}

interface UpdateCompanyFeeNoticeEmailSettingInput {
  companyId: number
  feeNoticeAdditionalEmails: string[]
}

class CompanyFeeNoticeEmailService {
  public async getFeeNoticeEmailSettings(): Promise<CompanyFeeNoticeEmailSettingListItem[]> {
    const res = await http.get('/api/services/app/Company/GetFeeNoticeEmailSettings')
    return res.data.result || []
  }

  public async getFeeNoticeEmailSetting(companyId: number): Promise<CompanyFeeNoticeEmailSetting> {
    const res = await http.get('/api/services/app/Company/GetFeeNoticeEmailSetting', {
      params: { companyId }
    })
    return res.data.result
  }

  public async updateFeeNoticeEmailSetting(
    input: UpdateCompanyFeeNoticeEmailSettingInput,
    notify: boolean = true
  ): Promise<CompanyFeeNoticeEmailSetting> {
    const res = await http.post('/api/services/app/Company/UpdateFeeNoticeEmailSetting', input)
    if (notify) {
      notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    }
    return res.data.result
  }
}

export default new CompanyFeeNoticeEmailService()
