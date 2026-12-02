import React, { useState, useRef, useCallback } from 'react'
import {
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Tooltip,
  Typography
} from 'antd'
import { MinusCircleOutlined, PlusOutlined, CalendarOutlined } from '@ant-design/icons'
import { FormInstance } from 'antd/lib/form'
import dayjs from 'dayjs'

import { isGrantedAny, L, LError } from '@lib/abpUtility'
import { IPackageFee } from '@models/fee'
import { packageFeeRules } from '@scenes/feeStatement/fee-package/components/PackageFeeBulkModal/form-validation'
import { appPermissions, dateFormat } from '@lib/appconst'
import { validateMessages } from '@lib/validation'
import { notifyError } from '@lib/helper'
import styles from './styles'

const { RangePicker } = DatePicker
const { Option } = Select
const { Text } = Typography

// ─── helpers ────────────────────────────────────────────────────────────────

const getYears = (): number[] => {
  const current = new Date().getFullYear()
  const years: number[] = []
  for (let y = current - 10; y <= current + 10; y++) years.push(y)
  return years
}

const YEARS = getYears()

// ─── sub-components ─────────────────────────────────────────────────────────

interface PackageCardProps {
  field: { name: number; key: number }
  index: number
  onRemove: (index: number) => void
}

const PackageCard: React.FC<PackageCardProps> = ({ field, index, onRemove }) => (
  <div style={styles.card}>
    {/* card header */}
    <div style={styles.cardHeader}>
      <Text style={styles.cardTitle}>#{index + 1}</Text>
      <Tooltip title={L('BTN_REMOVE')}>
        <button
          type="button"
          style={styles.removeBtn}
          onClick={() => onRemove(index)}
          aria-label={`Remove package ${index + 1}`}>
          <MinusCircleOutlined />
        </button>
      </Tooltip>
    </div>

    {/* card body */}
    <Row gutter={[12, 0]}>
      <Col xs={24} sm={8}>
        <Form.Item
          name={[field.name, 'period']}
          label={<span style={styles.label}>{L('PERIOD')}</span>}
          rules={packageFeeRules.period}>
          <InputNumber min={1} max={12} style={{ width: '100%' }} />
        </Form.Item>
      </Col>

      <Col xs={24} sm={16}>
        <Form.Item
          name={[field.name, 'name']}
          label={<span style={styles.label}>{L('PACKAGE_FEE_NAME')}</span>}
          rules={packageFeeRules.name}>
          <Input placeholder="MM/YYYY" />
        </Form.Item>
      </Col>

      <Col xs={24}>
        <Form.Item
          name={[field.name, 'fromToDate']}
          label={<span style={styles.label}>{L('FROM_TO_DATE')}</span>}
          rules={packageFeeRules.fromToDate}>
          <RangePicker format={dateFormat} style={{ width: '100%' }} />
        </Form.Item>
      </Col>

      <Col xs={24}>
        <Form.Item
          name={[field.name, 'description']}
          label={<span style={styles.label}>{L('DESCRIPTION')}</span>}
          rules={packageFeeRules.description}>
          <Input.TextArea rows={2} placeholder={L('DESCRIPTION')} />
        </Form.Item>
      </Col>
    </Row>
  </div>
)

// ─── main component ──────────────────────────────────────────────────────────

interface PackageFeeProps {
  period?: any
  visible: boolean
  requiredCreate?: boolean
  callback: (pf: IPackageFee[]) => Promise<any>
  handleCancel: () => void
}

const PackageFeeBulkModal: React.FC<PackageFeeProps> = ({
  visible,
  requiredCreate,
  callback,
  handleCancel: onCancel
}) => {
  const [confirmLoading, setConfirmLoading] = useState(false)
  const formRef = useRef<FormInstance>(null)

  const initialValues = {
    period: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    feePackages: [{}]
  }

  // ── actions ────────────────────────────────────────────────────────────────

  const generateFeePackages = useCallback(() => {
    const data = formRef.current?.getFieldsValue()
    const { year } = data || {}
    const feePackages = Array.from({ length: 12 }, (_, month) => {
      const startDate = dayjs(new Date(year, month, 1))
      const endDate = dayjs(startDate).endOf('month')
      return {
        period: month + 1,
        name: `${String(month + 1).padStart(2, '0')}/${year}`,
        fromToDate: [startDate, endDate]
      }
    })
    formRef.current?.setFieldsValue({ feePackages })
  }, [])

  const validateBeforeSave = useCallback((): boolean => {
    const data = formRef.current?.getFieldsValue()
    const { feePackages } = data || {}
    if (!feePackages?.length) {
      notifyError(LError('ERROR'), LError('PLEASE_ADD_ONE_FEE_PACKAGE_AT_LEAST'))
      return false
    }
    return true
  }, [])

  const handleOk = useCallback(async () => {
    if (!validateBeforeSave()) return
    try {
      setConfirmLoading(true)
      await formRef.current?.validateFields()
      const data = formRef.current?.getFieldsValue()
      const { year } = data || {}
      const feePackages = (data?.feePackages || []).map((item: IPackageFee) => ({
        ...item,

        year
      }))
      await callback(feePackages as IPackageFee[])
    } finally {
      setConfirmLoading(false)
    }
  }, [callback, validateBeforeSave])

  const handleCancel = useCallback(() => {
    formRef.current?.resetFields()
    onCancel()
  }, [onCancel])

  // ── footer ─────────────────────────────────────────────────────────────────

  const canSave = isGrantedAny(appPermissions.feePackage.create, appPermissions.feePackage.update)

  const footer = (
    <div style={styles.footer}>


      <Button
        onClick={handleCancel}
        disabled={requiredCreate}
        style={styles.footerBtnSecondary}>
        {L('BTN_CANCEL')}
      </Button>
      <Button
        icon={<CalendarOutlined />}
        onClick={generateFeePackages}
        style={styles.footerBtnOutline}>
        {L('BTN_GENERATE_FEE_PACKAGE')}
      </Button>
      <Button
        type="primary"
        loading={confirmLoading}
        disabled={!canSave}
        onClick={handleOk}
        style={styles.footerBtnPrimary}>
        {L('BTN_OK')}
      </Button>
    </div>

  )

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <Modal
      title={
        <span style={styles.modalTitle}>{L('PACKAGE_FEE_MODAL')}</span>
      }
      open={visible}
      confirmLoading={confirmLoading}
      destroyOnClose
      maskClosable={false}
      width={860}
      closable={!requiredCreate}
      onCancel={handleCancel}
      keyboard={!requiredCreate}
      footer={footer}
      bodyStyle={styles.modalBody}>
      <Form
        layout="vertical"
        ref={formRef}
        initialValues={initialValues}
        validateMessages={validateMessages}
        size="middle">

        {/* ── year selector ── */}
        <div style={styles.sectionBox}>
          <Form.Item
            name="year"
            label={<span style={styles.label}>{L('YEAR')}</span>}
            rules={packageFeeRules.year}
            style={{ marginBottom: 0 }}>
            <Select style={{ width: 200 }} showSearch>
              {YEARS.map((y) => (
                <Option value={y} key={y}>
                  {L('YEAR')} {y}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </div>

        {/* ── package list ── */}
        <Form.List name="feePackages">
          {(fields, { add, remove }) => (
            <>
              <div style={styles.cardGrid}>
                {fields.map((field, index) => (
                  <PackageCard
                    key={field.key}
                    field={field}
                    index={index}
                    onRemove={remove}
                  />
                ))}
              </div>

              <Button
                type="dashed"
                onClick={() => add()}
                icon={<PlusOutlined />}
                style={styles.addBtn}>
                {L('BTN_ADD')}
              </Button>
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  )
}

export default PackageFeeBulkModal
