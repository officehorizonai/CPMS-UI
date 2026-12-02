import { useRef, useState, useEffect } from 'react'
import { Col, Form, Row, Card, Button, Modal, Table, Divider } from 'antd'
import { validateMessages } from '@lib/validation'
import { inject, observer } from 'mobx-react'
import { L, LNotification } from '@lib/abpUtility'
import WrapPageScroll from '@components/WrapPageScroll'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import Stores from '@stores/storeIdentifier'
import WaterFormStore from '@stores/meterReading/waterFormStore'
import FileStore from '@stores/common/fileStore'
import AppConsts, { timeDateFormat } from '@lib/appconst'
import FormInput from '@components/FormItem/FormInput'
import SessionStore from '@stores/sessionStore'
import columnsWaterReading from './columnWaterReading'
import FormTextArea from '@components/FormItem/FormTextArea'
import FormDatePicker from '@components/FormItem/FormDatePicker'
import { getPendingHistoryId, mapApprovalHistoriesForForm } from '@lib/approvalHistory'
import ApprovalOrRejectModal from './ApprovalOrRejectModal'
import { formatNumber } from '@lib/helper'
import ReactToPrint from 'react-to-print'
import React from 'react'
import FileUploadWrapV2 from '@components/FileUploadV2'

const { typeAccount, ticketRequestStatusEnum, ticketRequestTypeEnum } = AppConsts
const confirm = Modal.confirm
const statusApproval = {
  APPROVAL: 'APPROVAL',
  REJECT: 'REJECT'
}

export interface IWaterFormProps {
  navigate: any
  params: any
  waterFormStore: WaterFormStore
  sessionStore: SessionStore
  fileStore: FileStore
}

// ─── Design tokens ────────────────────────────────────────────────────────────
const t = {
  primary: '#AC1916',
  success: '#059669',   // WCAG AA on white (4.56:1)
  danger: '#DC2626',    // WCAG AA on white (5.48:1)
  textMuted: '#6B7280',
  border: '#E5E7EB',
  bgSection: '#F9FAFB',
  radiusSm: 6,
  radiusMd: 8,
}

// ─── Shared style objects ─────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  card: {
    borderRadius: t.radiusMd,
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  sectionLabel: {
    display: 'inline-block',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: t.textMuted,
    marginBottom: 12,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  divider: {
    margin: '20px 0 16px',
    borderColor: t.border,
  },
  totalRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  totalLabel: { fontSize: 13, color: t.textMuted },
  totalValue: { fontSize: 15, fontWeight: 700, color: t.danger },

  // approval history
  historyWrap: { display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 },
  historyRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 16px',
    background: t.bgSection,
    borderRadius: t.radiusSm,
    border: `1px solid ${t.border}`,
  },
  levelBadge: {
    flexShrink: 0,
    marginTop: 28,
    padding: '2px 8px',
    fontSize: 11,
    fontWeight: 700,
    color: t.primary,
    background: '#FEE2E2',
    borderRadius: 4,
    whiteSpace: 'nowrap' as const,
  },
}

const pageStyle = `
  @page { size: A4 portrait; margin: 2mm !important; }
  body { font-size: 12px; padding: 0 !important; margin: 0 !important; }
  .print-container { padding: 3px !important; }
`

// ─── Reusable section block ───────────────────────────────────────────────────
interface SectionBlockProps {
  title: string
  extra?: React.ReactNode
  children: React.ReactNode
  noDivider?: boolean
}
const SectionBlock: React.FC<SectionBlockProps> = ({ title, extra, children, noDivider }) => (
  <>
    {!noDivider && <Divider style={s.divider} />}
    <div style={s.sectionHeader}>
      <span style={s.sectionLabel}>{title}</span>
      {extra}
    </div>
    {children}
  </>
)

// ─── Component ────────────────────────────────────────────────────────────────
const ConfirmWaterFormDetail = inject(
  Stores.WaterFormStore,
  Stores.FileStore,
  Stores.SessionStore
)(
  observer((props: IWaterFormProps) => {
    const { navigate, params, waterFormStore, sessionStore, fileStore } = props

    const [formRef] = Form.useForm()
    const [formHistoryAppropval] = Form.useForm()
    const [formItemWaterReading] = Form.useForm()
    const printRef = useRef<HTMLDivElement>(null)

    const [itemWaterReading, setItemWaterReading] = useState<any[]>([])
    const [totalAmount, setTotalAmount] = useState<number>(0)
    const [typeModalAproval, setTypeModalAproval] = useState<string>(statusApproval.APPROVAL)
    const [allowApprovalOrReject, setAllowApprovalOrReject] = useState<boolean>(false)
    const [isShowModalApprocal, setIsShowModalApprocal] = useState<boolean>(false)

    const { userAccountType } = sessionStore

    useEffect(() => {
      getDetail(params?.id)
    }, [])

    const sumTotalAmount = (arrayWaterReading: any[]) => {
      const totalAmountSum = arrayWaterReading.reduce((sum, item) => sum + item.totalAmount, 0)
      setTotalAmount(totalAmountSum ?? 0)
    }

    const getDetail = async (id?: any) => {
      if (id) {
        switch (userAccountType) {
          case typeAccount.Resident:
            await waterFormStore.getConfirmWaterForm4Tenant(id)
            sumTotalAmount(waterFormStore.confirmMeterDetail?.waterDetails ?? [])
            if (waterFormStore.confirmMeterDetail?.statusId !== ticketRequestStatusEnum.Draft) {
              await waterFormStore.getListRequestHistory({
                id: waterFormStore.confirmMeterDetail?.id,
                requestTypeId: ticketRequestTypeEnum.WATER
              })
              setAllowApprovalOrReject(
                waterFormStore.listRequestHistory.some((item) => item?.canSendRequest === true)
              )
              formHistoryAppropval.setFieldsValue({
                histories: mapApprovalHistoriesForForm(waterFormStore.listRequestHistory)
              })
            }
            break
          case typeAccount.Develop:
            break
          default:
            await waterFormStore.getConfirmWaterForm(id)
            sumTotalAmount(waterFormStore.confirmMeterDetail?.waterDetails ?? [])
            if (waterFormStore.confirmMeterDetail?.statusId !== ticketRequestStatusEnum.Draft) {
              await waterFormStore.getListRequestHistory({
                id: waterFormStore.confirmMeterDetail?.id,
                requestTypeId: ticketRequestTypeEnum.WATER
              })
              setAllowApprovalOrReject(
                waterFormStore.listRequestHistory.some((item) => item?.canSendRequest === true)
              )
              formHistoryAppropval.setFieldsValue({
                histories: mapApprovalHistoriesForForm(waterFormStore.listRequestHistory)
              })
            }
        }

        formRef.setFieldsValue({ ...waterFormStore.confirmMeterDetail })
        setItemWaterReading(waterFormStore.confirmMeterDetail?.waterDetails ?? [])
      }
    }

    const onCloseModal = () => setIsShowModalApprocal(false)

    const onCancel = () => {
      confirm({
        title: LNotification('ARE_YOU_SURE'),
        okText: L('BTN_YES'),
        cancelText: L('BTN_NO'),
        onOk: () => navigate(portalLayouts.confirmMeterWaterOffice.path)
      })
    }

    const openModalApprovalOrReject = (status: string) => {
      setTypeModalAproval(status === statusApproval.APPROVAL ? statusApproval.APPROVAL : statusApproval.REJECT)
      setIsShowModalApprocal(true)
    }

    const handleApprovalOrReject = async (message: string, type: string) => {
      const body = {
        id: waterFormStore.confirmMeterDetail?.id,
        requestTypeId: ticketRequestTypeEnum.WATER,
        statusId:
          type === statusApproval.APPROVAL ? ticketRequestStatusEnum.Approval : ticketRequestStatusEnum.Rejected,
        description: message,
        expectedHistoryId: getPendingHistoryId(waterFormStore.listRequestHistory)
      }
      try {
        await waterFormStore.sendApproval(body)
      } catch (e) {
        // Cấp duyệt có thể vừa được hệ thống tự duyệt: tải lại để người dùng kiểm tra, không tự gửi lại.
        await getDetail(params?.id)
        return
      }
      navigate(portalLayouts.confirmMeterWaterOffice.path)
    }

    const renderActions = (isLoading?: boolean) => (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {allowApprovalOrReject && (
          <Button
            style={{ background: t.success, borderColor: t.success, color: '#fff' }}
            onClick={() => openModalApprovalOrReject(statusApproval.APPROVAL)}
            loading={isLoading}>
            {L('BTN_APPROVAL')}
          </Button>
        )}
        {allowApprovalOrReject && (
          <Button
            danger
            onClick={() => openModalApprovalOrReject(statusApproval.REJECT)}
            loading={isLoading}>
            {L('BTN_REJECT')}
          </Button>
        )}
        <ReactToPrint
          trigger={() => (
            <Button type="primary">{L('BTN_PRINT_PDF')}</Button>
          )}
          content={() => printRef.current}
          documentTitle="confirm-water-meter"
          pageStyle={pageStyle}
          removeAfterPrint
          onBeforeGetContent={() => new Promise<void>((resolve) => resolve())}
        />
        <Button onClick={onCancel}>{L('BTN_CLOSE')}</Button>
      </div>
    )

    const { isLoading } = waterFormStore
    const columns = columnsWaterReading()

    return (
      <WrapPageScroll renderActions={() => renderActions(isLoading)}>
        {/* ─── Main info card ─────────────────────────────────────────── */}
        <Card bordered={false} style={s.card} ref={printRef}>
          <Form
            form={formRef}
            layout="vertical"
            onAbort={onCancel}
            validateMessages={validateMessages}
            size="middle">

            {/* ── Contract info ── */}
            <SectionBlock title={L('TAB_INFORMATION')} noDivider>
              <Row gutter={[16, 0]}>
                <Col xs={24} sm={8}>
                  <FormInput name={['company', 'companyName']} label={L('TRANSPORT_COMPANY_NAME')} disabled />
                </Col>
                <Col xs={24} sm={8}>
                  <FormInput name={['referenceNumber']} label={L('CONTRACT_REFERENCE_NUMBER')} disabled />
                </Col>
                <Col xs={24} sm={8}>
                  <FormInput name={['feePackage', 'name']} label={L('FILTER_PERIOD')} disabled />
                </Col>
              </Row>
            </SectionBlock>

            {/* ── Management office contact ── */}
            <SectionBlock title={L('CONFIRM_MANAGEMENT_OFFICE')}>
              <Row gutter={[16, 0]}>
                <Col xs={24} sm={6}>
                  <FormInput
                    name={['creatorUser', 'displayName']}
                    label={L('CONFIRM_MENTER_MO_RESPRESENTATIVE')}
                    disabled
                  />
                </Col>
                <Col xs={24} sm={6}>
                  <FormInput name={['creatorUser', 'displayName']} label={L('CONFIRM_MENTER_POSITION')} disabled />
                </Col>
                <Col xs={24} sm={6}>
                  <FormInput name={['creatorUser', 'phoneNumber']} label={L('CONFIRM_MENTER_PHONE')} disabled />
                </Col>
                <Col xs={24} sm={6}>
                  <FormInput name={['creatorUser', 'emailAddress']} label={L('CONFIRM_MENTER_EMAIL')} disabled />
                </Col>
              </Row>
            </SectionBlock>

            {/* ── Water reading table ── */}
            <SectionBlock
              title={L('METER_WATER_READING')}
              extra={
                <div style={s.totalRow}>
                  <span style={s.totalLabel}>{L('METER_TOTAL_AMOUNT')}:</span>
                  <span style={s.totalValue}>{formatNumber(totalAmount)}</span>
                </div>
              }>
              <Form
                form={formItemWaterReading}
                layout="vertical"
                size="middle"
                validateMessages={validateMessages}>
                <Table
                  pagination={false}
                  size="small"
                  bordered
                  dataSource={itemWaterReading}
                  columns={columns}
                  rowKey={(record) => record?.id}
                />
              </Form>
            </SectionBlock>
          </Form>
        </Card>

        {/* ─── Documents (read-only) ───────────────────────────────────── */}
        <Card bordered={false} style={{ ...s.card, marginTop: 12 }}>
          <span style={s.sectionLabel}>{L('TRANS_DOCUMENT')}</span>
          <FileUploadWrapV2 readOnly parentId={waterFormStore.confirmMeterDetail?.uniqueId} fileStore={fileStore} />
        </Card>

        {/* ─── Approval history card ───────────────────────────────────── */}
        <Form form={formHistoryAppropval} layout="vertical" validateMessages={validateMessages} size="middle">
          {waterFormStore.confirmMeterDetail?.statusId !== ticketRequestStatusEnum.Draft && (
            <Card bordered={false} style={{ ...s.card, marginTop: 12 }}>
              <span style={s.sectionLabel}>{L('TRANS_APPROVAL')}</span>
              <Form.List name="histories">
                {(fields) => (
                  <div style={s.historyWrap}>
                    {fields.map((field, index) => (
                      <div key={field.key} style={s.historyRow}>
                        <span style={s.levelBadge}>
                          {L('LEVER_APPROVAL')} {index + 1}
                        </span>
                        <Row gutter={[16, 0]} style={{ flex: 1 }}>
                          <Col xs={24} sm={4}>
                            <FormInput
                              disabled
                              label={L('POSITION_APPROVAL')}
                              name={[field.name, 'position', 'name']}
                            />
                          </Col>
                          <Col xs={24} sm={4}>
                            <FormInput
                              disabled
                              label={L('USER_APPROVAL')}
                              name={[field.name, 'approverName']}
                            />
                          </Col>
                          <Col xs={24} sm={4}>
                            <FormInput
                              disabled
                              label={L('STATUS_APPROVAL')}
                              name={[field.name, 'status', 'name']}
                              style={{ fontWeight: '600' }}
                            />
                          </Col>
                          <Col xs={24} sm={4}>
                            <FormDatePicker
                              disabled
                              dateTimeFormat={timeDateFormat}
                              label={L('DATE_APPROVAL')}
                              name={[field.name, 'lastModificationTime']}
                            />
                          </Col>
                          <Col xs={24} sm={8}>
                            <FormTextArea
                              disabled
                              rows={3}
                              label={L('DESCRIPTION_APPROVAL')}
                              name={[field.name, 'description']}
                            />
                          </Col>
                        </Row>
                      </div>
                    ))}
                  </div>
                )}
              </Form.List>
            </Card>
          )}
        </Form>

        <ApprovalOrRejectModal
          visible={isShowModalApprocal}
          typeModalAproval={typeModalAproval}
          onCancel={onCloseModal}
          onOke={(message, type) => handleApprovalOrReject(message, type)}
        />
      </WrapPageScroll>
    )
  })
)

export default withRouter(ConfirmWaterFormDetail)
