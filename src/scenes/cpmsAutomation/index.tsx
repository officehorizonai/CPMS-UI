import React from 'react'
import { Alert, Button, Card, Col, Form, InputNumber, Modal, Row, Select, Space, Spin, Switch } from 'antd'
import { PlayCircleOutlined } from '@ant-design/icons'
import WrapPageScroll from '@components/WrapPageScroll'
import { isGranted, L, LOrDefault } from '@lib/abpUtility'
import { appPermissions } from '@lib/appconst'
import { notifySuccess } from '@lib/helper'
import { validateMessages } from '@lib/validation'
import cpmsAutomationService, {
  CpmsAutomationRunResult,
  CpmsAutomationSettings,
  defaultCpmsAutomationSettings
} from '@services/cpmsAutomation/cpmsAutomationService'
import RunResultSummary from './components/RunResultSummary'

const tr = LOrDefault
const MAX_DAYS = 3650
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const validateEmails = (_: any, values: string[]) => {
  const invalidEmails = (values || []).filter((email) => !EMAIL_REGEX.test((email || '').trim()))
  if (invalidEmails.length > 0) {
    return Promise.reject(
      new Error(`${tr('CPMS_AUTOMATION_INVALID_EMAIL', 'Email không hợp lệ')}: ${invalidEmails.join(', ')}`)
    )
  }
  return Promise.resolve()
}

const dayRules = (min: number) => [
  { required: true },
  {
    type: 'integer' as const,
    min,
    max: MAX_DAYS,
    message: tr('CPMS_AUTOMATION_DAYS_RANGE', `Số ngày từ ${min} đến ${MAX_DAYS}`)
  }
]

interface GroupProps {
  title: string
  description: string
  enabledName: keyof CpmsAutomationSettings
  children: (enabled: boolean) => React.ReactNode
}

// Một nhóm cấu hình: công tắc bật/tắt + các ô số ngày (chỉ sửa được khi đang bật).
const SettingGroup = ({ title, description, enabledName, children }: GroupProps) => {
  const form = Form.useFormInstance()
  const enabled = !!Form.useWatch(enabledName, form)
  return (
    <Card size="small" className="mb-3" title={title}>
      <Row gutter={[16, 0]}>
        <Col span={24}>
          <Space align="start">
            <Form.Item name={enabledName} valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
            <span className="text-muted">{description}</span>
          </Space>
        </Col>
        <Col span={24} className="mt-3">
          <Row gutter={[16, 0]}>{children(enabled)}</Row>
        </Col>
      </Row>
    </Card>
  )
}

const CpmsAutomation = () => {
  const [form] = Form.useForm<CpmsAutomationSettings>()
  const [loading, setLoading] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [running, setRunning] = React.useState(false)
  const [isDirty, setIsDirty] = React.useState(false)
  const [runResult, setRunResult] = React.useState<CpmsAutomationRunResult | undefined>()
  const canUpdate = isGranted(appPermissions.requestConfig.update)

  const loadSettings = async () => {
    setLoading(true)
    try {
      const settings = await cpmsAutomationService.getSettings()
      form.setFieldsValue(settings)
      setIsDirty(false)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    form.setFieldsValue(defaultCpmsAutomationSettings)
    loadSettings()
  }, [])

  const handleSave = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      await cpmsAutomationService.updateSettings({
        ...values,
        contractExpiryReminderEmails: (values.contractExpiryReminderEmails || []).map((email) => email.trim())
      })
      notifySuccess(L('SUCCESS'), tr('CPMS_AUTOMATION_SAVED', 'Đã lưu cấu hình tự động'))
      setIsDirty(false)
      // Sau khi lưu, xem trước số lượng sẽ bị ảnh hưởng (không gửi email, không duyệt phiếu).
      setRunResult(await cpmsAutomationService.preview())
    } finally {
      setSaving(false)
    }
  }

  const runNow = async () => {
    setRunning(true)
    try {
      setRunResult(await cpmsAutomationService.runNow())
    } finally {
      setRunning(false)
    }
  }

  const confirmRunNow = () => {
    Modal.confirm({
      title: tr('CPMS_AUTOMATION_RUN_NOW_CONFIRM_TITLE', 'Chạy ngay các tác vụ tự động?'),
      content: (
        <>
          <div>
            {tr(
              'CPMS_AUTOMATION_RUN_NOW_CONFIRM_CONTENT',
              'Hệ thống sẽ gửi email nhắc và tự duyệt phiếu ngay cho dự án hiện tại theo cấu hình đã lưu. Thao tác này không thể hoàn tác.'
            )}
          </div>
          {isDirty && (
            <div className="text-danger mt-2">
              {tr('CPMS_AUTOMATION_UNSAVED_WARNING', 'Các thay đổi chưa lưu sẽ không được áp dụng.')}
            </div>
          )}
        </>
      ),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: runNow
    })
  }

  const renderActions = () =>
    canUpdate ? (
      <Space>
        <Button shape="round" icon={<PlayCircleOutlined />} loading={running} disabled={saving} onClick={confirmRunNow}>
          {tr('CPMS_AUTOMATION_RUN_NOW', 'Chạy ngay')}
        </Button>
        <Button type="primary" shape="round" loading={saving} disabled={running} onClick={handleSave}>
          {L('BTN_SAVE')}
        </Button>
      </Space>
    ) : null

  const dayInput = (
    name: keyof CpmsAutomationSettings,
    label: string,
    min: number,
    enabled: boolean,
    extra?: string
  ) => (
    <Col xs={24} sm={12} md={8}>
      <Form.Item name={name} label={label} extra={extra} rules={enabled ? dayRules(min) : []}>
        <InputNumber
          className="w-100"
          min={min}
          max={MAX_DAYS}
          precision={0}
          disabled={!enabled}
          addonAfter={tr('CPMS_AUTOMATION_DAYS_UNIT', 'ngày')}
        />
      </Form.Item>
    </Col>
  )

  return (
    <WrapPageScroll renderActions={renderActions}>
      <Spin spinning={loading}>
        <Alert
          className="mb-3"
          showIcon
          type="warning"
          message={tr(
            'CPMS_AUTOMATION_NOTE',
            'Mặc định tất cả tác vụ đều tắt. Dự án phải bật trong màn này thì hệ thống mới gửi email hoặc tự duyệt. ' +
              'Tác vụ chạy hằng ngày lúc 08:00 (giờ Việt Nam).'
          )}
        />
        {runResult && (
          <div className="mb-3">
            <RunResultSummary result={runResult} />
          </div>
        )}
        <Form
          form={form}
          layout="vertical"
          validateMessages={validateMessages}
          disabled={!canUpdate}
          onValuesChange={() => setIsDirty(true)}>
          <SettingGroup
            enabledName="contractExpiryReminderEnabled"
            title={tr('CPMS_AUTOMATION_CONTRACT_EXPIRY', 'Nhắc hợp đồng sắp hết hạn')}
            description={tr(
              'CPMS_AUTOMATION_CONTRACT_EXPIRY_DESC',
              'Gửi email nhắc hợp đồng (Công ty - BQL) sắp hết hạn. Hợp đồng có cấu hình nhắc riêng sẽ dùng cấu hình đó.'
            )}>
            {(enabled) => (
              <>
                {dayInput(
                  'contractExpiryReminderDays',
                  tr('CPMS_AUTOMATION_CONTRACT_EXPIRY_DAYS', 'Nhắc trước ngày hết hạn'),
                  1,
                  enabled
                )}
                <Col xs={24} md={16}>
                  <Form.Item
                    name="contractExpiryReminderEmails"
                    label={tr('CPMS_AUTOMATION_CONTRACT_EXPIRY_EMAILS', 'Email nhận thêm')}
                    extra={tr(
                      'CPMS_AUTOMATION_CONTRACT_EXPIRY_EMAILS_HINT',
                      'Ngoài người/email đã cấu hình trên từng hợp đồng. Nhập email rồi nhấn Enter.'
                    )}
                    rules={[{ validator: validateEmails }]}>
                    <Select mode="tags" open={false} tokenSeparators={[',', ' ', ';']} disabled={!enabled} />
                  </Form.Item>
                </Col>
              </>
            )}
          </SettingGroup>

          <SettingGroup
            enabledName="confirmReminderEnabled"
            title={tr('CPMS_AUTOMATION_CONFIRM_REMINDER', 'Nhắc khách thuê xác nhận')}
            description={tr(
              'CPMS_AUTOMATION_CONFIRM_REMINDER_DESC',
              'Nhắc khách thuê chưa xác nhận phiếu chỉ số điện, nước, số lượng xe. Mỗi ngày nhắc tối đa 1 lần.'
            )}>
            {(enabled) =>
              dayInput(
                'confirmReminderAfterDays',
                tr('CPMS_AUTOMATION_CONFIRM_REMINDER_DAYS', 'Nhắc sau (kể từ khi gửi phiếu)'),
                0,
                enabled
              )
            }
          </SettingGroup>

          <SettingGroup
            enabledName="autoApproveEnabled"
            title={tr('CPMS_AUTOMATION_AUTO_APPROVE', 'Tự duyệt khi khách thuê không xác nhận')}
            description={tr(
              'CPMS_AUTOMATION_AUTO_APPROVE_DESC',
              'Tự duyệt các cấp duyệt của khách thuê trên phiếu chỉ số điện, nước, số lượng xe. Nếu cấp tiếp theo là BQL thì phiếu chuyển sang chờ BQL duyệt.'
            )}>
            {(enabled) =>
              dayInput(
                'autoApproveAfterDays',
                tr('CPMS_AUTOMATION_AUTO_APPROVE_DAYS', 'Tự duyệt sau (kể từ khi gửi phiếu)'),
                1,
                enabled
              )
            }
          </SettingGroup>

          <SettingGroup
            enabledName="unpaidFeeReminderEnabled"
            title={tr('CPMS_AUTOMATION_UNPAID_FEE', 'Nhắc khách thuê chưa thanh toán phí')}
            description={tr(
              'CPMS_AUTOMATION_UNPAID_FEE_DESC',
              'Gửi email kèm bảng các khoản phí quá hạn về email chính, email phụ và email liên hệ của công ty.'
            )}>
            {(enabled) => (
              <>
                {dayInput(
                  'unpaidFeeReminderAfterDays',
                  tr('CPMS_AUTOMATION_UNPAID_FEE_AFTER_DAYS', 'Nhắc khi quá hạn thanh toán'),
                  0,
                  enabled
                )}
                {dayInput(
                  'unpaidFeeReminderRepeatDays',
                  tr('CPMS_AUTOMATION_UNPAID_FEE_REPEAT_DAYS', 'Lặp lại mỗi'),
                  1,
                  enabled,
                  tr('CPMS_AUTOMATION_UNPAID_FEE_REPEAT_HINT', 'Nhắc lại nếu vẫn chưa thanh toán')
                )}
              </>
            )}
          </SettingGroup>
        </Form>
      </Spin>
    </WrapPageScroll>
  )
}

export default CpmsAutomation
