import React, { useEffect, useState } from 'react'
import { Modal, Form, InputNumber, Row, Col, Input, Button } from 'antd'
import { L } from '@lib/abpUtility'
import { formatNumber } from '@lib/helper'
import { validateMessages } from '@lib/validation'

export interface UpdateUtilityUnitPriceBody {
  id: number
  feeGenerateFeeDetailLogId: number
  unitPrice: number
}

interface EditUtilityUnitPriceModalProps {
  visible: boolean
  onCancel: () => void
  onSave: (values: UpdateUtilityUnitPriceBody) => Promise<void>
  item: any // FeeGenerateFeeDetail
  log: any // feeGenerateFeeDetailLogs[]
}

const MAX_DECIMALS = 3

// Chỉ nhóm hàng nghìn phần nguyên, không chèn dấu phẩy vào phần thập phân
const formatter = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return ''
  const [intPart, decPart] = `${value}`.split('.')
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return decPart !== undefined ? `${grouped}.${decPart}` : grouped
}
const parser = (value?: string) => (value ? value.replace(/,/g, '') : '') as any

const validateDecimals = (_: any, value: any) => {
  if (value === undefined || value === null || value === '') return Promise.resolve()
  const decPart = `${value}`.split('.')[1]
  if (decPart && decPart.length > MAX_DECIMALS) {
    return Promise.reject(new Error(L('GEN_FEE_UNIT_PRICE_MAX_3_DECIMALS') || 'Tối đa 3 chữ số thập phân'))
  }
  return Promise.resolve()
}

const EditUtilityUnitPriceModal: React.FC<EditUtilityUnitPriceModalProps> = ({
  visible,
  onCancel,
  onSave,
  item,
  log
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const unitPrice = Form.useWatch('unitPrice', form)
  const quantity = Number(log?.quantity) || 0
  const previewAmount = unitPrice != null ? quantity * Number(unitPrice) : undefined

  useEffect(() => {
    if (visible && log) {
      form.setFieldsValue({ unitPrice: log.unitPrice })
    }
  }, [visible, log, form])

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)
      await onSave({
        id: item.id,
        feeGenerateFeeDetailLogId: log.id,
        unitPrice: values.unitPrice
      })
      form.resetFields()
    } catch (error) {
      console.error('Update unit price failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    form.resetFields()
    onCancel()
  }

  return (
    <Modal
      title={L('EDIT_UTILITY_UNIT_PRICE') || 'Sửa đơn giá'}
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
      <Form form={form} layout="vertical" validateMessages={validateMessages}>
        <Row gutter={[16, 0]}>
          {item?.fullUnitCode && (
            <Col span={24}>
              <Form.Item label={L('GEN_FEE_UNIT')}>
                <Input value={item.fullUnitCode} disabled />
              </Form.Item>
            </Col>
          )}
          <Col span={24}>
            <Form.Item label={L('METER_CODE') || 'Mã đồng hồ'}>
              <Input value={[log?.meterCode || log?.meterName, log?.serialNumber].filter(Boolean).join(' - ')} disabled />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label={L('GEN_FEE_OLD_INDEX')}>
              <Input value={log?.fromIndex != null ? formatNumber(log.fromIndex) : '-'} disabled />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label={L('GEN_FEE_NEW_INDEX')}>
              <Input value={log?.toIndex != null ? formatNumber(log.toIndex) : '-'} disabled />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label={L('GEN_FEE_TOTAL_USE')}>
              <Input value={formatNumber(quantity)} disabled />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item
              name="unitPrice"
              label={L('GEN_FEE_UNIT_PRICE')}
              rules={[{ required: true }, { validator: validateDecimals }]}
            >
              <InputNumber style={{ width: '100%' }} formatter={formatter} parser={parser} min={0} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <div
              style={{
                padding: '12px',
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '6px'
              }}
            >
              <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>
                {L('GEN_FEE_TOTA_AMOUNT')}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#111827', marginTop: '4px' }}>
                {previewAmount != null ? formatNumber(previewAmount) : '-'}
              </div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>
                {L('GEN_FEE_UTILITY_RECALC_HINT') ||
                  'Sản lượng × đơn giá mới. VAT, phí môi trường và tổng tiền khoản phí sẽ được tính lại sau khi lưu.'}
              </div>
            </div>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}

export default EditUtilityUnitPriceModal
