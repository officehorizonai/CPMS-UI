import React, { useEffect, useState } from 'react'
import { Form, Modal, Select, Spin, } from 'antd'
import { L } from '@lib/abpUtility'
import companyService from '@services/project/companyService'
import companyFeeNoticeEmailService, {
  CompanyFeeNoticeEmailSettingListItem
} from '@services/project/companyFeeNoticeEmailService'

interface Props {
  visible: boolean
  onCancel: () => void
  onSuccess: () => void
  editingRecord?: CompanyFeeNoticeEmailSettingListItem | null
  configuredCompanyIds?: number[]
}

const CompanyFeeNoticeEmailModal: React.FC<Props> = ({
  visible,
  onCancel,
  onSuccess,
  editingRecord,
  configuredCompanyIds = []
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState<boolean>(false)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [companies, setCompanies] = useState<any[]>([])

  const isEdit = Boolean(editingRecord)

  useEffect(() => {
    if (visible) {
      loadCompanies()
      if (editingRecord) {
        loadDetail(editingRecord.companyId)
      } else {
        form.resetFields()
      }
    } else {
      form.resetFields()
    }
  }, [visible, editingRecord])

  const loadCompanies = async () => {
    try {
      setLoading(true)
      const res = await companyService.getListCompany()
      setCompanies(res || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const loadDetail = async (companyId: number) => {
    try {
      setLoading(true)
      const detail = await companyFeeNoticeEmailService.getFeeNoticeEmailSetting(companyId)
      form.setFieldsValue({
        companyId: detail.companyId,
        feeNoticeAdditionalEmails: detail.feeNoticeAdditionalEmails || []
      })
    } catch (err) {
      console.error(err)
      if (editingRecord) {
        form.setFieldsValue({
          companyId: editingRecord.companyId,
          feeNoticeAdditionalEmails: editingRecord.feeNoticeAdditionalEmails || []
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setSubmitting(true)
      await companyFeeNoticeEmailService.updateFeeNoticeEmailSetting({
        companyId: values.companyId,
        feeNoticeAdditionalEmails: values.feeNoticeAdditionalEmails || []
      })
      onSuccess()
    } catch (err: any) {
      if (err?.errorFields) {
        return
      }
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  const validateEmails = (_: any, values: string[]) => {
    if (!values || values.length === 0) {
      return Promise.reject(new Error(L('PLEASE_INPUT_AT_LEAST_ONE_EMAIL')))
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const invalidEmails = values.filter((e) => !emailRegex.test(e.trim()))
    if (invalidEmails.length > 0) {
      return Promise.reject(
        new Error(
          (L('INVALID_EMAIL_FORMAT')) + `: ${invalidEmails.join(', ')}`
        )
      )
    }
    return Promise.resolve()
  }

  return (
    <Modal
      title={
        isEdit
          ? L('EDIT_COMPANY_FEE_NOTICE_EMAIL')
          : L('ADD_COMPANY_FEE_NOTICE_EMAIL')
      }
      open={visible}
      onCancel={onCancel}
      onOk={handleSubmit}
      confirmLoading={submitting}
      destroyOnClose
      width={800}>
      <Spin spinning={loading}>
        <Form form={form} layout="vertical">
          <Form.Item
            name="companyId"
            label={L('COMPANY') || 'Công ty'}
            rules={[
              {
                required: true,
                message: L('PLEASE_SELECT_COMPANY') || 'Vui lòng chọn công ty'
              }
            ]}>
            <Select
              disabled={isEdit}
              placeholder={L('SELECT_COMPANY') || 'Chọn công ty'}
              showSearch
              filterOption={(input, option: any) =>
                (option?.children ?? '').toString().toLowerCase().includes(input.toLowerCase())
              }>
              {companies.map((c) => {
                const isAlreadyConfigured = !isEdit && configuredCompanyIds.includes(c.id)
                return (
                  <Select.Option key={c.id} value={c.id} disabled={isAlreadyConfigured}>
                    {c.companyCode ? `[${c.companyCode}] ` : ''}
                    {c.name || c.companyLegalName}
                    {isAlreadyConfigured ? ` (${L('ALREADY_CONFIGURED') || 'Đã cấu hình'})` : ''}
                  </Select.Option>
                )
              })}
            </Select>
          </Form.Item>

          <Form.Item
            name="feeNoticeAdditionalEmails"
            label={L('FEE_NOTICE_ADDITIONAL_EMAILS')}
            extra={L('EMAIL_INPUT_NOTE')}
            rules={[{ validator: validateEmails }]}>
            <Select
              mode="tags"
              style={{ width: '100%' }}
              placeholder={L('ENTER_EMAILS_PLACEHOLDER')}
              tokenSeparators={[',', ' ']}
              open={false}
            />
          </Form.Item>
        </Form>
      </Spin>
    </Modal>
  )
}

export default CompanyFeeNoticeEmailModal
