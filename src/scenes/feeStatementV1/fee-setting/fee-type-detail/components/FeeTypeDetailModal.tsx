import React, { useEffect, useState } from 'react'
import {
  Modal,
  Form,
  Input,
  Select,
  Switch,
  InputNumber,
  Row,
  Col,
  Spin
} from 'antd'
import { L } from '@lib/abpUtility'
import feeTypeService from '@services/fee/feeTypeService'
import MultiLanguageInput from '@components/Inputs/MultiLanguageInput'

import { initMultiLanguageField, mapMultiLanguageField } from '@lib/helper'

const { TextArea } = Input

interface Props {
  visible: boolean
  editingId: number | null
  onCancel: () => void
  onSuccess: () => void
  feeTypes: any[]
}

const FeeTypeDetailModal: React.FC<Props> = ({
  visible,
  editingId,
  onCancel,
  onSuccess,
  feeTypes
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState<boolean>(false)
  const [submitting, setSubmitting] = useState<boolean>(false)

  const isEdit = Boolean(editingId)

  useEffect(() => {
    if (visible) {
      if (editingId) {
        loadDetail(editingId)
      } else {
        form.resetFields()
        form.setFieldsValue({
          feeTypeId: undefined,
          parentId: null,
          code: '',
          names: initMultiLanguageField(),
          description: '',
          materialSAP: '',
          conditionType: '',
          billingPlanType: '',
          targetQuantityUom: '',
          sortOrder: 1,
          isStatic: false,
          isActive: true
        })
      }
    } else {
      form.resetFields()
    }
  }, [visible, editingId])

  const loadDetail = async (id: number) => {
    try {
      setLoading(true)
      const res = await feeTypeService.getFeeTypeDetailForEdit(id)
      if (res) {
        form.setFieldsValue({
          ...res,
          names: mapMultiLanguageField(res.names || []),
          sortOrder: res.sortOrder ?? 1,
          isStatic: res.isStatic ?? false,
          isActive: res.isActive ?? true
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setSubmitting(true)

      const payload: any = {
        ...values,
        code: values.code ? values.code.trim() : values.code
      }

      delete payload.feeGenerateConfiguration

      if (isEdit) {
        payload.id = editingId
        await feeTypeService.updateFeeTypeDetail(payload)
      } else {
        delete payload.id
        await feeTypeService.createFeeTypeDetail(payload)
      }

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

  return (
    <Modal
      title={
        isEdit
          ? L('EDIT_FEE_TYPE_DETAIL') || 'Chỉnh sửa chi tiết loại phí'
          : L('ADD_FEE_TYPE_DETAIL') || 'Thêm chi tiết loại phí'
      }
      open={visible}
      onCancel={onCancel}
      onOk={handleSubmit}
      confirmLoading={submitting}
      destroyOnClose
      width={720}>
      <Spin spinning={loading}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="feeTypeId"
                label={L('FEE_TYPE') || 'Loại phí cha'}
                rules={[
                  {
                    required: true,
                    message: L('PLEASE_SELECT_FEE_TYPE') || 'Vui lòng chọn loại phí cha'
                  }
                ]}>
                <Select
                  placeholder={L('SELECT_FEE_TYPE') || 'Chọn loại phí'}
                  showSearch
                  filterOption={(input, option: any) =>
                    (option?.children ?? '').toString().toLowerCase().includes(input.toLowerCase())
                  }>
                  {feeTypes.map((ft) => (
                    <Select.Option key={ft.id} value={ft.id}>
                      {ft.name || ft.code}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                name="code"
                label={L('FEE_TYPE_DETAIL_CODE') || 'Mã chi tiết'}
                rules={[
                  {
                    required: true,
                    message: L('PLEASE_INPUT_CODE') || 'Vui lòng nhập mã chi tiết'
                  },
                  {
                    max: 10,
                    message: L('CODE_MAX_10_CHARS') || 'Mã tối đa 10 ký tự'
                  }
                ]}>
                <Input placeholder={L('ENTER_CODE') || 'Nhập mã chi tiết'} maxLength={10} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="names"
            label={L('FEE_TYPE_DETAIL_NAME') || 'Tên chi tiết loại phí'}
            rules={[
              {
                required: true,
                message: L('PLEASE_INPUT_NAME') || 'Vui lòng nhập tên chi tiết loại phí'
              },
              {
                validator: (_, value) => {
                  if (
                    !value ||
                    !Array.isArray(value) ||
                    !value.some((item: any) => item.value && item.value.trim() !== '')
                  ) {
                    return Promise.reject(new Error(L('PLEASE_INPUT_NAME') || 'Vui lòng nhập tên chi tiết loại phí'))
                  }
                  return Promise.resolve()
                }
              }
            ]}>
            <MultiLanguageInput />
          </Form.Item>

          <Form.Item name="description" label={L('DESCRIPTION') || 'Mô tả'}>
            <TextArea rows={3} placeholder={L('ENTER_DESCRIPTION') || 'Nhập mô tả'} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="materialSAP" label={L('MATERIAL_SAP') || 'Mã vật tư SAP'}>
                <Input placeholder="Material SAP" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="conditionType" label={L('CONDITION_TYPE') || 'Condition Type'}>
                <Input placeholder="Condition Type" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="billingPlanType" label={L('BILLING_PLAN_TYPE') || 'Billing Plan Type'}>
                <Input placeholder="Billing Plan Type" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="targetQuantityUom" label={L('TARGET_QUANTITY_UOM') || 'Đơn vị tính'}>
                <Input placeholder="Đơn vị tính (UOM)" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="sortOrder" label={L('SORT_ORDER') || 'Thứ tự sắp xếp'}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="isActive"
                label={L('IS_ACTIVE') || 'Hoạt động'}
                valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Spin>
    </Modal>
  )
}

export default FeeTypeDetailModal
