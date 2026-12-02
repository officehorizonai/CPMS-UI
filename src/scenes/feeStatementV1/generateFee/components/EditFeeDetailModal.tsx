import React, { useEffect, useState } from 'react'
import { Modal, Form, InputNumber, Row, Col, Input, Button } from 'antd'
import { L } from '@lib/abpUtility'
import { formatNumber } from '@lib/helper'
import { validateMessages } from '@lib/validation'

interface EditFeeDetailModalProps {
  visible: boolean
  onCancel: () => void
  onSave: (values: { id: number; totalAmount: number; vatAmount: number }) => Promise<void>
  item: any
}

const EditFeeDetailModal: React.FC<EditFeeDetailModalProps> = ({
  visible,
  onCancel,
  onSave,
  item
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  // Watch values to compute total including VAT dynamically
  const totalAmount = Form.useWatch('totalAmount', form) || 0
  const vatAmount = Form.useWatch('vatAmount', form) || 0
  const totalIncludeVat = Number(totalAmount) + Number(vatAmount)

  useEffect(() => {
    if (visible && item) {
      form.setFieldsValue({
        id: item.id,
        totalAmount: item.totalAmount || 0,
        vatAmount: item.vatAmount || 0
      })
    }
  }, [visible, item, form])

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)
      await onSave({
        id: item.id,
        totalAmount: values.totalAmount,
        vatAmount: values.vatAmount
      })
      setLoading(false)
      form.resetFields()
    } catch (error) {
      setLoading(false)
      console.error('Validation failed:', error)
    }
  }

  const handleClose = () => {
    form.resetFields()
    onCancel()
  }

  return (
    <Modal
      title={L('EDIT_FEE_DETAIL')}
      open={visible}
      onCancel={handleClose}
      footer={[
        <Button key="cancel" onClick={handleClose}>
          {L('BTN_CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit}>
          {L('BTN_SAVE')}
        </Button>
      ]}
      destroyOnClose
      maskClosable={false}
      width={480}
    >
      <Form
        form={form}
        layout="vertical"
        validateMessages={validateMessages}
        initialValues={{
          totalAmount: 0,
          vatAmount: 0
        }}
      >
        <Row gutter={[16, 0]}>
          {item?.referenceNumber && (
            <Col span={24}>
              <Form.Item label={L('GEN_FEE_CODE_CONTRACT')}>
                <Input value={item.referenceNumber} disabled />
              </Form.Item>
            </Col>
          )}
          {item?.fullUnitCode && (
            <Col span={24}>
              <Form.Item label={L('GEN_FEE_UNIT')}>
                <Input value={item.fullUnitCode} disabled />
              </Form.Item>
            </Col>
          )}

          <Col span={24}>
            <Form.Item
              name="totalAmount"
              label={L('GEN_FEE_TOTA_AMOUNT')}
              rules={[{ required: true }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => parseFloat(value!.replace(/\$\s?|(,*)/g, '')) as any}
                min={0}
              />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item
              name="vatAmount"
              label={L('GEN_FEE_VAT_AMOUNT') || 'VAT Amount'}
              rules={[{ required: true }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => parseFloat(value!.replace(/\$\s?|(,*)/g, '')) as any}
                min={0}
              />
            </Form.Item>
          </Col>
          <Col span={24}>
            <div
              style={{
                padding: '12px',
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                marginTop: '8px'
              }}
            >
              <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>
                {L('GEN_FEE_TOTAL_AMOUNT_VAT') || 'Total Amount Include VAT'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#111827', marginTop: '4px' }}>
                {formatNumber(totalIncludeVat)}
              </div>
            </div>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}

export default EditFeeDetailModal
