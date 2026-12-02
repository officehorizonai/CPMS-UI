import { EditableCell } from '@components/DataTableV2/EditableCell'
import FormDatePicker from '@components/FormItem/FormDatePicker'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { FeeTypeEnum, paymentScheduleStatusEnum } from '@lib/enum'
import { formatNumber, inputNumberFormatter, inputNumberParse, renderDate, calculateDurationToText } from '@lib/helper'
import { generateSchedule } from '@lib/leaseCalculator'
import { validateMessages } from '@lib/validation'
import rules from '../validation'
import { Button, Card, Col, Form, FormInstance, Input, InputNumber, Modal, Row, Table, Typography } from 'antd'
import { FileTextOutlined, CalendarOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useMemo, useEffect } from 'react'
import FormNumber from '@components/FormItem/FormNumber'
import FormInput from '@components/FormItem/FormInput'
import FormSelect from '@components/FormItem/FormSelect'
import FormTextArea from '@components/FormItem/FormTextArea'

const { Text } = Typography

// ─── Preview Table ────────────────────────────────────────────────────────────

const previewColumns = [
  {
    title: L('PAYMENT_SCHEDULE_PERIOD_NAME'),
    dataIndex: 'name',
    key: 'name',
    width: 120,
    render: (name: any) => {
      const parts = (name ?? '').split('_')
      return (
        <Text strong style={{ fontSize: 12 }}>
          {parts[1] && L('PERIOD_{0}', parts[1])} {parts[3] && L('PATH_{0}', parts[3])}
        </Text>
      )
    }
  },
  { title: L('START_DATE'), dataIndex: 'startDate', key: 'startDate', width: 95, render: renderDate },
  { title: L('END_DATE'), dataIndex: 'endDate', key: 'endDate', width: 95, render: renderDate },
  {
    title: L('RENT_LA_AMOUNT'),
    dataIndex: 'amount',
    key: 'amount',
    width: 110,
    align: 'right' as const,
    render: (v: any) => (
      <Text strong style={{ color: '#1d6fa4' }}>
        {formatNumber(v)}
      </Text>
    )
  }
]

const previewSummary = (data: readonly any[]) => {
  const total = data.reduce((sum, r) => sum + (r.amount ?? 0), 0)
  return (
    <Table.Summary.Row className="row-total">
      <Table.Summary.Cell index={0} colSpan={3}>
        <Text strong>{L('TOTAL')}</Text>
      </Table.Summary.Cell>
      <Table.Summary.Cell index={1} align="right">
        <Text strong style={{ color: '#1d6fa4' }}>
          {formatNumber(Math.round(total))}
        </Text>
      </Table.Summary.Cell>
    </Table.Summary.Row>
  )
}

// ─── Info Field (read-only) ───────────────────────────────────────────────────

interface IInfoFieldProps {
  label: string
  value: string
}
const InfoField = ({ label, value }: IInfoFieldProps) => (
  <Form.Item label={label} style={{ marginBottom: 8 }}>
    <Input
      disabled
      value={value}
      style={{ background: '#f4f6f8', color: '#374151', fontWeight: 500, border: '1px solid #dde3e8', borderRadius: 6 }}
    />
  </Form.Item>
)

// ─── Preview Side Header ──────────────────────────────────────────────────────

interface IPreviewSideHeaderProps {
  label: string
  isNew?: boolean
}
const PreviewSideHeader = ({ label, isNew }: IPreviewSideHeaderProps) => (
  <div className={`addendum-preview-side-header${isNew ? ' addendum-preview-side-header--new' : ''}`}>
    <Text strong style={{ fontSize: 12 }}>
      {label}
    </Text>
  </div>
)

// ─── Props ────────────────────────────────────────────────────────────────────

interface IAddendumModalProps {
  visible: boolean
  isLoading: boolean
  onOk: (generatedByUnit: Map<number, { rent: any[]; management: any[] }>) => void
  onCancel: () => void
  formRef: FormInstance
  formAddendum: FormInstance
  selectedUnitIds: number[]
  listUnit: any[]
  addendumRents: any[]
  columnsAddendumRent: any[]
  formAddendumRent: FormInstance
  visibleActionAddendumRent: boolean
  onAddAddendumRentRow: (unitId: number) => void

  addendumManagements: any[]
  columnsAddendumMgmt: any[]
  formAddendumMgmt: FormInstance
  visibleActionAddendumMgmt: boolean
  onAddAddendumMgmtRow: (unitId: number) => void

  existingPayments: any[]
  onPaymentTermChange: (newTerm: any) => void
  addendumPaymentTerm: number
}

// ─── Main Component ───────────────────────────────────────────────────────────

const AddendumModal = ({
  visible,
  isLoading,
  onOk,
  onCancel,
  formRef,
  formAddendum,
  selectedUnitIds,
  listUnit,
  addendumRents,
  columnsAddendumRent,
  formAddendumRent,
  visibleActionAddendumRent,
  onAddAddendumRentRow,
  addendumManagements,
  columnsAddendumMgmt,
  formAddendumMgmt,
  visibleActionAddendumMgmt,
  onAddAddendumMgmtRow,
  existingPayments,
  onPaymentTermChange,
  addendumPaymentTerm
}: IAddendumModalProps) => {
  const watchedExpiryDate = Form.useWatch('expiryDate', formAddendum)

  // [PHÍ QUẢN LÝ THEO NĂM] Kỳ thanh toán = NĂM => ẩn toàn bộ bảng phí quản lý.
  const hideManagementFee = addendumPaymentTerm === AppConsts.contractOfficeTimeEnum.YEAR

  const generatedByUnit = useMemo(() => {
    const commencementDate = formRef.getFieldValue('commencementDate')
    const expiryDate = watchedExpiryDate
    const paymentTerm = addendumPaymentTerm ?? formRef.getFieldValue('paymentTerm')
    const paymentDate = formRef.getFieldValue('paymentDate')
    const isYearlyTerm = paymentTerm === AppConsts.contractOfficeTimeEnum.YEAR

    if (!commencementDate || !expiryDate || paymentTerm == null)
      return new Map<number, { rent: any[]; management: any[] }>()

    const getPaidItems = (unitId: number, feeTypeId: number) =>
      existingPayments.filter(
        (p) => p.unitId === unitId && p.feeTypeId === feeTypeId && p.statusId === paymentScheduleStatusEnum.paid
      )

    const getMaxPaidEndDate = (paidItems: any[]): dayjs.Dayjs | null => {
      if (!paidItems.length) return null
      return paidItems.reduce((max, p) => {
        const d = dayjs(p.endDate)
        return d.isAfter(max) ? d : max
      }, dayjs(paidItems[0].endDate))
    }

    const map = new Map<number, { rent: any[]; management: any[] }>()
    selectedUnitIds.forEach((unitId) => {
      const paidRent = getPaidItems(unitId, FeeTypeEnum.rentFee)
      const paidMgmt = getPaidItems(unitId, FeeTypeEnum.managerFee)
      const maxPaidRent = getMaxPaidEndDate(paidRent)
      const maxPaidMgmt = getMaxPaidEndDate(paidMgmt)

      const rentDetails = addendumRents.filter(
        (r) => r.unitId === unitId && !r._isNew && r.startDate && r.endDate && r.amount
      )
      const mgmtDetails = addendumManagements.filter(
        (r) => r.unitId === unitId && !r._isNew && r.startDate && r.endDate && r.amount
      )

      const rentStart = maxPaidRent ? maxPaidRent.add(1, 'day').toISOString() : commencementDate
      const mgmtStart = maxPaidMgmt ? maxPaidMgmt.add(1, 'day').toISOString() : commencementDate
      const rentStartIndex = paidRent.length + 1
      const mgmtStartIndex = paidMgmt.length + 1

      const newRent = dayjs(rentStart).isBefore(dayjs(expiryDate))
        ? generateSchedule(rentDetails, rentStart, expiryDate, paymentTerm, paymentDate, unitId, rentStartIndex)
        : []
      const newMgmt =
        !isYearlyTerm && dayjs(mgmtStart).isBefore(dayjs(expiryDate))
          ? generateSchedule(mgmtDetails, mgmtStart, expiryDate, paymentTerm, paymentDate, unitId, mgmtStartIndex)
          : []

      map.set(unitId, {
        rent: [...paidRent.map((p) => ({ ...p, isPast: true })), ...newRent],
        management: isYearlyTerm ? [] : [...paidMgmt.map((p) => ({ ...p, isPast: true })), ...newMgmt]
      })
    })

    return map
  }, [addendumRents, addendumManagements, watchedExpiryDate, addendumPaymentTerm, selectedUnitIds, existingPayments])

  const contractTotals = useMemo(() => {
    const validRents = addendumRents.filter((r) => !r._isNew && r.startDate && r.endDate && r.amount)
    const validMgmts = addendumManagements.filter((r) => !r._isNew && r.startDate && r.endDate && r.amount)
    const totalAmount = [...validRents, ...validMgmts].reduce((sum, r) => sum + (r.totalAmount ?? r.amount ?? 0), 0)
    const totalAmountIncludeVat = [...validRents, ...validMgmts].reduce(
      (sum, r) => sum + (r.totalAmountIncludeVat ?? Math.round((r.amount ?? 0) * (1 + (r.vatPercent ?? 0) / 100))),
      0
    )
    return { totalAmount: Math.round(totalAmount), totalAmountIncludeVat: Math.round(totalAmountIncludeVat) }
  }, [addendumRents, addendumManagements])

  useEffect(() => {
    formAddendum.setFieldsValue({
      contractAmount: contractTotals.totalAmount,
      contractAmountIncludeVat: contractTotals.totalAmountIncludeVat
    })
  }, [contractTotals])

  useEffect(() => {
    const commencementDate = formRef.getFieldValue('commencementDate')
    if (commencementDate && watchedExpiryDate) {
      const leaseTerm = calculateDurationToText(commencementDate, watchedExpiryDate)
      formAddendum.setFieldValue('leaseTerm', leaseTerm)
    } else {
      formAddendum.setFieldValue('leaseTerm', null)
    }
  }, [watchedExpiryDate])

  return (
    <Modal
      title={
        <div className="addendum-modal-title">
          <FileTextOutlined className="addendum-modal-title__icon" />
          <span>{L('BTN_CREATE_ADDENDUM')}</span>
        </div>
      }
      open={visible}
      onOk={() => onOk(generatedByUnit)}
      onCancel={onCancel}
      width="99%"
      style={{ top: 16 }}
      okText={L('BTN_CREATE_AMENDMENT')}
      cancelText={L('BTN_CANCEL')}
      confirmLoading={isLoading}
      okButtonProps={{ size: 'middle' }}
      cancelButtonProps={{ size: 'middle' }}
      bodyStyle={{ background: '#f0f4f8', padding: '16px 20px', maxHeight: '80vh', overflowY: 'auto' }}>

      {/* ── Section A: Contract Info ──────────────────────────────── */}
      <Row gutter={[16, 16]}>

        {/* ── LEFT: HĐ Gốc (read-only) ─────────────────────────── */}
        <Col xs={24} lg={12}>
          <Card
            size="small"
            className="addendum-card addendum-card--readonly"
            title={
              <div className="addendum-card__title">
                <CalendarOutlined />
                <span>{L('CONTRACT_ORIGINAL_INFO')}</span>
                <span className="addendum-card__status-badge addendum-card__status-badge--readonly">
                  {L('ADDENDUM_BADGE_READONLY')}
                </span>
              </div>
            }>
            <Form layout="vertical" size="middle">
              <Row gutter={[12, 0]}>
                <Col span={12}>
                  <InfoField label={L('CONTRACT_REFERENCE_NUMBER')} value={formRef.getFieldValue('referenceNumber') ?? ''} />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_SIGN_DATE')}
                    value={formRef.getFieldValue('signContractDate') ? dayjs(formRef.getFieldValue('signContractDate')).format('DD/MM/YYYY') : ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_START_DATE')}
                    value={formRef.getFieldValue('commencementDate') ? dayjs(formRef.getFieldValue('commencementDate')).format('DD/MM/YYYY') : ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_EXPIRED_DATE')}
                    value={formRef.getFieldValue('expiryDate') ? dayjs(formRef.getFieldValue('expiryDate')).format('DD/MM/YYYY') : ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_WATER_FEE_AMOUNT')}
                    value={formRef.getFieldValue('waterFeeAmount') ? inputNumberFormatter(formRef.getFieldValue('waterFeeAmount')) : ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_ELECTRIC_FEE_AMOUNT')}
                    value={formRef.getFieldValue('electricFeeAmount') ? inputNumberFormatter(formRef.getFieldValue('electricFeeAmount')) : ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_PAYMENT_TERM')}
                    value={AppConsts.contractOfficeTime.find((t) => t.value === formRef.getFieldValue('paymentTerm'))?.label ?? ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField label={L('CONTRACT_LEASETIME')} value={formRef.getFieldValue('leaseTerm') ?? ''} />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_AMOUNT')}
                    value={formRef.getFieldValue('contractAmount') ? inputNumberFormatter(formRef.getFieldValue('contractAmount')) : ''}
                  />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_AMOUNT_INCLUDE_VAT')}
                    value={formRef.getFieldValue('contractAmountIncludeVat') ? inputNumberFormatter(formRef.getFieldValue('contractAmountIncludeVat')) : ''}
                  />
                </Col>
              </Row>
            </Form>
          </Card>
        </Col>

        {/* ── RIGHT: PLHĐ (editable) ────────────────────────────── */}
        <Col xs={24} lg={12}>
          <Card
            size="small"
            className="addendum-card addendum-card--editable"
            title={
              <div className="addendum-card__title">
                <FileTextOutlined />
                <span>{L('ADDENDUM_INFO')}</span>
                <span className="addendum-card__status-badge addendum-card__status-badge--editable">
                  {L('ADDENDUM_BADGE_EDITABLE')}
                </span>
              </div>
            }>
            <Form form={formAddendum} layout="vertical" size="middle" validateMessages={validateMessages}>
              <Row gutter={[12, 0]}>
                <Col span={12}>
                  <FormInput
                    rule={[...rules.maxText, ...rules.required]}
                    label="CONTRACT_REFERENCE_NUMBER"
                    name="referenceNumber"
                  />
                </Col>
                <Col span={12}>
                  <FormDatePicker label="ADDENDUM_SIGN_DATE" name="signContractDate" rule={rules.required} />
                </Col>
                <Col span={12}>
                  <InfoField
                    label={L('CONTRACT_START_DATE')}
                    value={formRef.getFieldValue('commencementDate') ? dayjs(formRef.getFieldValue('commencementDate')).format('DD/MM/YYYY') : ''}
                  />
                </Col>
                <Col span={12}>
                  <FormDatePicker
                    label="CONTRACT_EXPIRED_DATE"
                    name="expiryDate"
                    rule={rules.required}
                    disabledDate={(current: dayjs.Dayjs) => {
                      const commencementDate = formRef.getFieldValue('commencementDate')
                      return current && current < dayjs(commencementDate)?.endOf('day')
                    }}
                  />
                </Col>
                <Col span={12}>
                  <Form.Item rules={[...rules.required, ...rules.maxNumber]} label={L('CONTRACT_WATER_FEE_AMOUNT')} name="waterFeeAmount">
                    <InputNumber className="w-100" formatter={(value) => inputNumberFormatter(value)} parser={(value) => inputNumberParse(value)} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item rules={[...rules.required, ...rules.maxNumber]} label={L('CONTRACT_ELECTRIC_FEE_AMOUNT')} name="electricFeeAmount">
                    <InputNumber className="w-100" formatter={(value) => inputNumberFormatter(value)} parser={(value) => inputNumberParse(value)} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <FormSelect
                    label="CONTRACT_PAYMENT_TERM"
                    name="paymentTerm"
                    rule={rules.required}
                    options={AppConsts.contractOfficeTime}
                    selectProps={{ onChange: onPaymentTermChange }}
                  />
                </Col>
                <Col span={12}>
                  <FormInput label="CONTRACT_LEASETIME" name="leaseTerm" disabled />
                </Col>
                <Col span={12}>
                  <FormNumber label={L('CONTRACT_AMOUNT')} name="contractAmount" disabled />
                </Col>
                <Col span={12}>
                  <FormNumber label={L('CONTRACT_AMOUNT_INCLUDE_VAT')} name="contractAmountIncludeVat" disabled />
                </Col>
                <Col span={24}>
                  <FormTextArea rule={rules.maxTextArea} label="CONTRACT_NOTE" name="note" />
                </Col>
              </Row>
            </Form>
          </Card>
        </Col>
      </Row>

      {/* ── Section B: Fee Tables per Unit (original layout) ─────── */}
      <div className="mt-3">
        {selectedUnitIds.map((unitId) => {
          const unit = listUnit.find((u) => u.id === unitId)

          return (
            <Card key={unitId} className="mt-2">
              <div className="unit-text-hightlight mt-1">{unit?.name ?? unitId}</div>

              <div className="title-detail">{L('RENT_FEE')}</div>
              <Form form={formAddendumRent} layout="vertical" size="middle" validateMessages={validateMessages}>
                <Table
                  pagination={false}
                  size="small"
                  components={{ body: { cell: EditableCell } }}
                  bordered
                  dataSource={addendumRents.filter((r) => r.unitId === unitId)}
                  columns={columnsAddendumRent}
                  rowKey={(record) => record.id}
                  rowClassName={(record) =>
                    record._isNew || record._savedAsNew
                      ? 'row-addendum-new'
                      : record._priceChanged
                        ? 'row-addendum-changed'
                        : ''
                  }
                  scroll={{ x: 1000 }}
                />
              </Form>
              <Button
                className="mt-1"
                onClick={() => onAddAddendumRentRow(unitId)}
                disabled={visibleActionAddendumRent}>
                {L('ADD_NEW_ROW')}
              </Button>

              {/* [PHÍ QUẢN LÝ THEO NĂM] Ẩn bảng phí quản lý khi kỳ = NĂM */}
              {!hideManagementFee && (
                <>
                  <div className="title-detail">{L('FEE_TYPE_CONFIG_MANAGEMENT')}</div>
                  <Form form={formAddendumMgmt} layout="vertical" size="middle" validateMessages={validateMessages}>
                    <Table
                      pagination={false}
                      size="small"
                      components={{ body: { cell: EditableCell } }}
                      bordered
                      dataSource={addendumManagements.filter((r) => r.unitId === unitId)}
                      columns={columnsAddendumMgmt}
                      rowKey={(record) => record.id}
                      rowClassName={(record) =>
                        record._isNew || record._savedAsNew
                          ? 'row-addendum-new'
                          : record._priceChanged
                            ? 'row-addendum-changed'
                            : ''
                      }
                      scroll={{ x: 1000 }}
                    />
                  </Form>
                  <Button
                    className="mt-1 mb-2"
                    onClick={() => onAddAddendumMgmtRow(unitId)}
                    disabled={visibleActionAddendumMgmt}>
                    {L('ADD_NEW_ROW')}
                  </Button>
                </>
              )}
            </Card>
          )
        })}
      </div>

      {/* ── Section C: Payment Schedule Preview ──────────────────── */}
      <div className="addendum-section-block">
        <div className="addendum-section-heading">
          <CalendarOutlined />
          <Text strong style={{ fontSize: 14 }}>{L('PAYMENT_SCHEDULE_PREVIEW')}</Text>
        </div>

        {selectedUnitIds.map((unitId) => {
          const unit = listUnit.find((u) => u.id === unitId)

          return (
            <Card key={unitId} size="small" className="addendum-card addendum-unit-card">
              <div className="unit-text-hightlight mt-1">{unit?.name ?? unitId}</div>

              <Row gutter={[8, 0]} className="mt-2">
                <Col span={12}>
                  <PreviewSideHeader label={`${L('PAYMENT_SCHEDULE_EXISTING')} — ${L('RENT_FEE')}`} />
                </Col>
                <Col span={12}>
                  <PreviewSideHeader label={`${L('PAYMENT_SCHEDULE_NEW')} — ${L('RENT_FEE')}`} isNew />
                </Col>
              </Row>
              <Row gutter={[8, 0]}>
                <Col span={12}>
                  <Table
                    size="small"
                    bordered
                    pagination={false}
                    rowKey={(_, i) => `exist-rent-${unitId}-${i}`}
                    columns={previewColumns}
                    summary={previewSummary}
                    dataSource={existingPayments.filter(
                      (p) => p.unitId === unitId && p.feeTypeId === FeeTypeEnum.rentFee
                    )}
                    rowClassName={(r) =>
                      r.id && r.statusId === paymentScheduleStatusEnum.paid ? 'row-paid' : 'row-remove'
                    }
                    scroll={{ x: 'max-content' }}
                  />
                </Col>
                <Col span={12}>
                  <Table
                    size="small"
                    bordered
                    pagination={false}
                    rowKey={(_, i) => `gen-rent-${unitId}-${i}`}
                    columns={previewColumns}
                    summary={previewSummary}
                    dataSource={generatedByUnit.get(unitId)?.rent ?? []}
                    rowClassName={(r) => (r.id && r.statusId === paymentScheduleStatusEnum.paid ? 'row-paid' : 'row-new')}
                    scroll={{ x: 'max-content' }}
                  />
                </Col>
              </Row>

              {/* [PHÍ QUẢN LÝ THEO NĂM] Ẩn preview phí quản lý khi kỳ = NĂM */}
              {!hideManagementFee && (
                <>
                  <Row gutter={[8, 0]} className="mt-2">
                    <Col span={12}>
                      <PreviewSideHeader label={`${L('PAYMENT_SCHEDULE_EXISTING')} — ${L('MANAGER_FEE')}`} />
                    </Col>
                    <Col span={12}>
                      <PreviewSideHeader label={`${L('PAYMENT_SCHEDULE_NEW')} — ${L('MANAGER_FEE')}`} isNew />
                    </Col>
                  </Row>
                  <Row gutter={[8, 0]}>
                    <Col span={12}>
                      <Table
                        size="small"
                        bordered
                        pagination={false}
                        rowKey={(_, i) => `exist-mgmt-${unitId}-${i}`}
                        columns={previewColumns}
                        summary={previewSummary}
                        dataSource={existingPayments.filter(
                          (p) => p.unitId === unitId && p.feeTypeId === FeeTypeEnum.managerFee
                        )}
                        rowClassName={(r) => (r.statusId === paymentScheduleStatusEnum.paid ? 'row-paid' : 'row-remove')}
                        scroll={{ x: 'max-content' }}
                      />
                    </Col>
                    <Col span={12}>
                      <Table
                        size="small"
                        bordered
                        pagination={false}
                        rowKey={(_, i) => `gen-mgmt-${unitId}-${i}`}
                        columns={previewColumns}
                        summary={previewSummary}
                        dataSource={generatedByUnit.get(unitId)?.management ?? []}
                        rowClassName={(r) => (r.statusId === paymentScheduleStatusEnum.paid ? 'row-paid' : 'row-new')}
                        scroll={{ x: 'max-content' }}
                      />
                    </Col>
                  </Row>
                </>
              )}
            </Card>
          )
        })}
      </div>
    </Modal>
  )
}

export default AddendumModal
