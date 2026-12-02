import { L } from '@lib/abpUtility'
import { leaseAgreementStageEnum } from '@lib/enum'
import { validateMessages } from '@lib/validation'
import { DatePicker, Form, Input, Modal } from 'antd'
import dayjs from 'dayjs'
import React, { useEffect, useMemo } from 'react'

interface ITerminateContractModalProps {
  visible: boolean
  onCancel: () => void
  onOk: (values: any) => void
  detail: any
  isLoading?: boolean
}

const TerminateContractModal: React.FC<ITerminateContractModalProps> = ({
  visible,
  onCancel,
  onOk,
  detail,
  isLoading
}) => {
  const [form] = Form.useForm()

  const isEarlyTerminate = useMemo(() => {
    if (!detail?.expiryDate) return false
    return dayjs().isBefore(dayjs(detail.expiryDate), 'day')
  }, [detail])

  useEffect(() => {
    if (visible && detail) {
      if (isEarlyTerminate) {
        form.setFieldsValue({
          terminationDate: dayjs(),
          reasonDrop: ''
        })
      } else {
        form.setFieldsValue({
          terminationDate: dayjs(detail.expiryDate),
          reasonDrop: ''
        })
      }
    } else {
      form.resetFields()
    }
  }, [visible, detail, isEarlyTerminate, form])

  const handleOk = () => {
    form.validateFields().then((values) => {
      const payload = {
        id: detail?.id,
        stageId: isEarlyTerminate ? leaseAgreementStageEnum.EarlyTerminate : leaseAgreementStageEnum.Terminate,
        terminationDate: values.terminationDate ? values.terminationDate.toISOString() : null,
        reasonDrop: values.reasonDrop
      }
      onOk(payload)
    })
  }

  return (
    <Modal
      title={isEarlyTerminate ? L('EARLY_TERMINATE_CONTRACT') : L('TERMINATE_CONTRACT')}
      open={visible}
      onCancel={onCancel}
      onOk={handleOk}
      confirmLoading={isLoading}
      destroyOnClose
      okText={L('BTN_CONFIRM')}
      cancelText={L('BTN_CANCEL')}
    >
      <Form form={form} layout="vertical" validateMessages={validateMessages}>
        <Form.Item
          name="terminationDate"
          label={L('TERMINATION_DATE')}
          rules={[{ required: true }]}
        >
          <DatePicker
            style={{ width: '100%' }}
            disabled={!isEarlyTerminate}
            disabledDate={(current) => current > dayjs(detail?.expiryDate) || current <dayjs(detail?.commencementDate)}
            format="DD/MM/YYYY"
          />
        </Form.Item>
        <Form.Item
          name="reasonDrop"
          label={L('REASON_DROP')}
          rules={[
            { required: true },
            { max: 2000 }
          ]}
        >
          <Input.TextArea rows={4}    />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default TerminateContractModal
