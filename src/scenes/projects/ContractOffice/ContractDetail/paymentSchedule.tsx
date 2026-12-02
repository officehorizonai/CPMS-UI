import withRouter from '@components/Layout/Router/withRouter'
import { L } from '@lib/abpUtility'
import AppConsts, { dateFormat } from '@lib/appconst'
import { FeeTypeEnum, paymentScheduleStatusEnum } from '@lib/enum'
import { calculateDuration, formatNumber, renderDate } from '@lib/helper'
import { generateSchedule } from '@lib/leaseCalculator'
import ContractOfficeStore from '@stores/project/contractOfficeStore'
import Stores from '@stores/storeIdentifier'
import { Button, Card, Col, Dropdown, Form, message, Modal, Row, Table, Tag } from 'antd'
import dayjs from 'dayjs'
import './style.less'

import { inject, observer } from 'mobx-react'
import { useEffect, useState } from 'react'
import React from 'react'

const { align } = AppConsts

interface IProps {
  detailData?: any
  contractOfficeStore: ContractOfficeStore
  tabActive?: any
  tabKey?: any
  isSync?: boolean
}

// ─── Design tokens ─────────────────────────────────────────────────────────────
const t = {
  border: '#E5E7EB',
  bgCard: '#FAFAFA',
  textMuted: '#6B7280',
  textBase: '#111827',
  primary: '#1d6fa4',
  success: '#059669',
  danger: '#DC2626',
  warning: '#D97706',
  radiusMd: 8,
  radiusSm: 4,
}

// ─── Stat card — reusable summary metric ──────────────────────────────────────
interface StatCardProps {
  label: string
  value: string | number
  accent?: string
}
const StatCard: React.FC<StatCardProps> = ({ label, value, accent = t.textBase }) => (
  <div
    style={{
      padding: '12px 16px',
      background: '#fff',
      border: `1px solid ${t.border}`,
      borderRadius: t.radiusMd,
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
    }}>
    <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: t.textMuted }}>
      {label}
    </span>
    <span style={{ fontSize: 15, fontWeight: 700, color: accent }}>{value}</span>
  </div>
)

// ─── Fee sub-table heading ─────────────────────────────────────────────────────
interface FeeHeaderProps {
  label: string
}
const FeeHeader: React.FC<FeeHeaderProps> = ({ label }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '3px 10px',
      marginBottom: 8,
      fontSize: 12,
      fontWeight: 600,
      color: t.primary,
      background: '#EFF6FF',
      border: `1px solid #BFDBFE`,
      borderRadius: t.radiusSm,
    }}>
    {label}
  </div>
)

// ─── Component ────────────────────────────────────────────────────────────────
const PaymentSchedule = ({ detailData, contractOfficeStore, tabActive, tabKey, isSync }: IProps) => {
  const [form] = Form.useForm()
  const [modalVisible, setModalVisible] = useState(false)

  // [PHÍ QUẢN LÝ THEO NĂM] Kỳ thanh toán = NĂM => ẩn các bảng phí quản lý.
  const hideManagementFee = detailData?.paymentTerm === AppConsts.contractOfficeTimeEnum.YEAR

  const [dataByUnit, setDataByUnit] = useState<Map<number, { rent: any[]; management: any[] }>>(new Map())
  const [dataGeneratedByUnit, setDataGeneratedByUnit] = useState<Map<number, { rent: any[]; management: any[] }>>(
    new Map()
  )
  const [overviewData, setOverviewData] = useState<any>({ totalAmount: 0, paid: 0, unpaid: 0 })

  const getUnitIds = (): number[] => {
    const ids = (detailData?.leaseAgreementUnit ?? []).map((u: any) => u.unitId)
    return [...new Set<number>(ids)]
  }

  useEffect(() => {
    if (tabActive === tabKey && detailData?.id) getData()
  }, [tabActive, tabKey])

  const getData = async () => {
    await contractOfficeStore.getPaymentSchedule({ leaseAgreementId: detailData.id }).then((res) => {
      const unitIds = getUnitIds()
      const map = new Map<number, { rent: any[]; management: any[] }>()

      unitIds.forEach((unitId) => {
        map.set(unitId, {
          rent: res.filter((d: any) => d.feeTypeId === FeeTypeEnum.rentFee && d.unitId === unitId),
          management: res.filter((d: any) => d.feeTypeId === FeeTypeEnum.managerFee && d.unitId === unitId)
        })
      })

      setDataByUnit(map)

      let totalAmount = 0
      let paid = 0
      let unpaid = 0
      for (const payment of res) {
        if (payment.statusId !== res.cancel) {
          totalAmount += payment.amount
          if (payment.statusId === 2) paid += payment.amount
          else unpaid += payment.amount
        }
      }
      setOverviewData({ totalAmount, paid, unpaid })
    })
  }

  const getLastPaidEndDate = (unitId: number, feeTypeId: FeeTypeEnum): string | undefined => {
    const list = feeTypeId === FeeTypeEnum.rentFee ? dataByUnit.get(unitId)?.rent : dataByUnit.get(unitId)?.management
    if (!list?.length) return undefined
    const paid = list
      .filter((d: any) => d.statusId === 2)
      .sort((a: any, b: any) => dayjs(b.endDate).diff(dayjs(a.endDate)))
    return paid[0]?.endDate
  }

  const getPeriodCount = (items: any[]): number => {
    const periodNums = new Set<string>()
    items.forEach((d) => {
      const parts = (d.name ?? '').split('_')
      if (parts[1]) periodNums.add(parts[1])
    })
    return periodNums.size
  }

  const renamePeriods = (items: any[], offset: number): any[] =>
    items.map((d) => {
      const parts = (d.name ?? '').split('_')
      if (!parts[1]) return d
      const newNum = parseInt(parts[1]) + offset
      const newName = parts[3] ? `PERIOD_${newNum}_PATH_${parts[3]}` : `PERIOD_${newNum}`
      return { ...d, name: newName }
    })

  const generateScheduleByFeeTypeAndUnit = (
    feeTypeId: FeeTypeEnum,
    unitId: number,
    overrideStartDate?: string,
    periodOffset = 0
  ) => {
    const details = (detailData.leaseAgreementDetails ?? []).filter(
      (d: any) => d.feeTypeId === feeTypeId && d.unitId === unitId
    )
    const paymentDateValue = detailData.paymentDate
    const startDate = overrideStartDate ?? detailData.commencementDate

    if (overrideStartDate && !dayjs(overrideStartDate).isBefore(dayjs(detailData.expiryDate))) return []

    const result = generateSchedule(
      details,
      startDate,
      detailData.expiryDate,
      detailData.paymentTerm,
      paymentDateValue,
      unitId
    )
    return periodOffset > 0 ? renamePeriods(result, periodOffset) : result
  }

  const initDataGenerate = async () => {
    if (isSync) {
      message.warning(L('CONTRACT_IS_SYNC_TO_SAP'))
      return
    }

    // [PHÍ QUẢN LÝ THEO NĂM] Kỳ = NĂM => không gen phí quản lý.
    const isYearlyTerm = detailData?.paymentTerm === AppConsts.contractOfficeTimeEnum.YEAR

    const unitIds = getUnitIds()
    const newMap = new Map<number, { rent: any[]; management: any[] }>()

    try {
      await Promise.all(
        unitIds.map(async (unitId) => {
          const lastPaidRent = getLastPaidEndDate(unitId, FeeTypeEnum.rentFee)
          const lastPaidMgmt = getLastPaidEndDate(unitId, FeeTypeEnum.managerFee)
          const pastRent = lastPaidRent
            ? (dataByUnit.get(unitId)?.rent ?? [])
              .filter((d: any) => d.statusId === 2)
              .map((d: any) => ({ ...d, isPast: true }))
            : []
          const pastMgmt = lastPaidMgmt
            ? (dataByUnit.get(unitId)?.management ?? [])
              .filter((d: any) => d.statusId === 2)
              .map((d: any) => ({ ...d, isPast: true }))
            : []
          const [rentData, managementData] = await Promise.all([
            generateScheduleByFeeTypeAndUnit(
              FeeTypeEnum.rentFee,
              unitId,
              lastPaidRent ? dayjs(lastPaidRent).add(1, 'day').toISOString() : undefined,
              getPeriodCount(pastRent)
            ),
            // [PHÍ QUẢN LÝ THEO NĂM] Kỳ = NĂM => không gen phí quản lý (trả về []).
            isYearlyTerm
              ? Promise.resolve([])
              : generateScheduleByFeeTypeAndUnit(
                FeeTypeEnum.managerFee,
                unitId,
                lastPaidMgmt ? dayjs(lastPaidMgmt).add(1, 'day').toISOString() : undefined,
                getPeriodCount(pastMgmt)
              )
          ])
          newMap.set(unitId, {
            rent: [...pastRent, ...rentData],
            // [PHÍ QUẢN LÝ THEO NĂM] Kỳ = NĂM => bỏ phần phí quản lý đã thanh toán.
            management: isYearlyTerm ? [] : [...pastMgmt, ...managementData]
          })
        })
      )
    } catch (e: any) {
      Modal.error({ title: e.message })
      return
    }

    setDataGeneratedByUnit(newMap)
    setModalVisible(true)
  }
  const renderMenuStatus = (statusId) => {
    if (statusId === paymentScheduleStatusEnum.unpaid) {
      return [
        {
          key: paymentScheduleStatusEnum.onHold,
          label: L('STATUS_OnHold')
        }, {
          key: paymentScheduleStatusEnum.cancel,
          label: L('CANCEL')
        },
      ]
    } else if (statusId === paymentScheduleStatusEnum.cancel) {
      return [{
        key: paymentScheduleStatusEnum.unpaid,
        label: L('STATUS_UnBill')
      }, {
        key: paymentScheduleStatusEnum.onHold,
        label: L('STATUS_OnHold')
      },]
    } else if (statusId === paymentScheduleStatusEnum.onHold) {
      return [{
        key: paymentScheduleStatusEnum.unpaid,
        label: L('STATUS_UnBill')
      },
      {
        key: paymentScheduleStatusEnum.cancel,
        label: L('CANCEL')
      }]
    } else {
      return []
    }
  }
  const onGenerate = () => {
    const allData: any[] = []

    dataGeneratedByUnit.forEach((unitData) => {
      ;[...unitData.rent, ...unitData.management].forEach((d) => {
        allData.push({
          leaseAgreementId: detailData.id,
          leaseAgreementDetailId: d.leaseAgreementDetailId,
          feeTypeId: d.feeTypeId,
          feeTypeDetailId: d.feeTypeDetailId,
          unitId: d.unitId,
          startDate: dayjs(d.startDate).endOf('day').toISOString(),
          endDate: dayjs(d.endDate).endOf('day').toISOString(),
          amount: d.amount,
          name: d.name,
          statusId: d.statusId ?? paymentScheduleStatusEnum.unpaid
        })
      })
    })

    contractOfficeStore.createPaymentSchedule(allData).finally(() => getData())
    setModalVisible(false)
  }

  // ─── Table columns (preview — no status) ────────────────────────────────────
  const columnsPreview = [
    {
      title: L('PAYMENT_SCHEDULE_PERIOD_NAME'),
      dataIndex: 'name',
      key: 'name',
      width: 100,
      render: (name: any) => {
        const parts = (name ?? '').split('_')
        return (
          <strong>
            {parts[1] && L('PERIOD_{0}', parts[1])} {parts[3] && L('PATH_{0}', parts[3])}
          </strong>
        )
      }
    },
    {
      title: L('START_DATE'),
      dataIndex: 'startDate',
      key: 'startDate',
      align: align.center,
      width: 100,
      render: renderDate
    },
    {
      title: L('END_DATE'),
      dataIndex: 'endDate',
      key: 'endDate',
      width: 100,
      align: align.center,
      render: renderDate
    },
    {
      title: L('RENT_MONTHS'),
      dataIndex: 'month',
      align: align.center,
      width: 40,
      key: 'month',
      render: (_: any, record: any) => {
        if (!record.startDate || !record.endDate) return ''
        const { months } = calculateDuration(record.startDate, dayjs(record.endDate))
        return <div className="pl-2">{formatNumber(months)}</div>
      }
    },
    {
      title: L('RENT_DAYS'),
      dataIndex: 'day',
      align: align.center,
      width: 40,
      key: 'day',
      render: (_: any, record: any) => {
        if (!record.startDate || !record.endDate) return ''
        const { days } = calculateDuration(record.startDate, dayjs(record.endDate))
        return <div className="pl-2">{formatNumber(days)}</div>
      }
    },
    {
      title: L('RENT_LA_AMOUNT'),
      dataIndex: 'totalAmount',
      align: align.right,
      // width: 150,
      key: 'totalAmount',
      render: (_: any, row: any) => <div>
        {formatNumber(row?.amount)}
        {row?.actAmount > 0 &&  <div style={{ color: 'red' }}>{L("ACT_RENT_AMOUNT")}: {formatNumber(row?.actAmount??0)}</div>}
      </div>
    }
  ]

  // ─── Table columns (live — with status dropdown) ─────────────────────────────
  const columnsLive = [
    ...columnsPreview,
     
    {
      title: L('STATUS'),
      dataIndex: 'statusId',
      align: align.center,
      key: 'statusId',
      width: 80,
      render: (_: any, row: any) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: renderMenuStatus(row.statusId),
            onClick: async (e) => {
              await contractOfficeStore
                .updateStatusPaymentSchedule({ id: row.id, statusId: e.key })
                .finally(() => getData())
            }
          }}
          placement="bottomLeft">
          <a>
            <Tag color={row?.status?.color}>{L("STATUS_" + row?.status?.name)}</Tag>
          </a>
        </Dropdown>
      )
    }
  ]

  const { isLoading } = contractOfficeStore

  return (
    <>
      {/* ─── Overview bar ─────────────────────────────────────────────────────── */}
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={6}>
          <StatCard label={L('PAYMENT_SCHEDULE_TOTAL_AMOUNT')} value={formatNumber(overviewData?.totalAmount)} />
        </Col>
        <Col xs={24} sm={6}>
          <StatCard label={L('PAYMENT_SCHEDULE_TOTAL_PAID')} value={formatNumber(overviewData?.paid)} accent={t.success} />
        </Col>
        <Col xs={24} sm={6}>
          <StatCard label={L('PAYMENT_SCHEDULE_TOTAL_UNPAID')} value={formatNumber(overviewData?.unpaid)} accent={t.danger} />
        </Col>
        <Col xs={24} sm={6} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Button type="primary" onClick={() => initDataGenerate()}>
            {L('GENERATE_PAYMENT')}
          </Button>
        </Col>
      </Row>

      {/* ─── Per-unit cards ───────────────────────────────────────────────────── */}
      <Row gutter={[12, 12]}>
        {getUnitIds().map((unitId) => {
          const unitInfo = detailData?.leaseAgreementUnit?.find((u: any) => u.unitId === unitId)
          const unitName = unitInfo?.unit?.name ?? unitInfo?.unitName ?? unitId
          const unitData = dataByUnit.get(unitId)

          return (
            <Col key={unitId} span={24}>
              <Card
                bordered={false}
                style={{
                  borderRadius: t.radiusMd,
                  border: `1px solid ${t.border}`,
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                }}>
                {/* Unit name badge */}
                <div className="unit-text-hightlight">{unitName}</div>

                <Row gutter={[12, 12]}>
                  <Col xs={24} sm={hideManagementFee ? 24 : 12}>
                    <FeeHeader label={L('RENT_FEE')} />
                    <Table
                      size="small"
                      rowKey={(_: any, index: any) => `rent-${unitId}-${index}`}
                      columns={columnsLive}
                      bordered
                      loading={isLoading}
                      pagination={false}
                      dataSource={unitData?.rent ?? []}
                      scroll={{ x: 'max-content' }}
                    />
                  </Col>
                  {/* [PHÍ QUẢN LÝ THEO NĂM] Ẩn cột phí quản lý khi kỳ = NĂM. */}
                  {!hideManagementFee && (
                    <Col xs={24} sm={12}>
                      <FeeHeader label={L('MANAGER_FEE')} />
                      <Table
                        size="small"
                        rowKey={(_: any, index: any) => `mgmt-${unitId}-${index}`}
                        columns={columnsLive}
                        bordered
                        loading={isLoading}
                        pagination={false}
                        dataSource={unitData?.management ?? []}
                        scroll={{ x: 'max-content' }}
                      />
                    </Col>
                  )}
                </Row>
              </Card>
            </Col>
          )
        })}
      </Row>

      {/* ─── Generate preview modal ───────────────────────────────────────────── */}
      <Modal
        style={{ top: 20 }}
        title={<strong>{L('GENERATE_PAYMENT')}</strong>}
        open={modalVisible}
        width="90%"
        onOk={() => onGenerate()}
        onCancel={() => setModalVisible(false)}
        okText={L('BTN_CREATE')}
        cancelText={L('BTN_CLOSE')}
        closable={false}>
        <Form form={form} layout="vertical" size="middle">
          {/* ── Contract meta ── */}
          <Row
            gutter={[16, 0]}
            style={{
              padding: '12px 16px',
              background: t.bgCard,
              borderBottom: `1px solid ${t.border}`,
              marginBottom: 16,
            }}>
            <Col xs={24} sm={8}>
              <span style={{ fontSize: 12, color: t.textMuted }}>{L('PAYMENT_TERM')}: </span>
              <strong style={{ fontSize: 12 }}>
                {AppConsts.contractOfficeTime.find((ct) => ct.value === detailData?.paymentTerm)?.label}
              </strong>
            </Col>
            <Col xs={24} sm={8}>
              <span style={{ fontSize: 12, color: t.textMuted }}>{L('COMMENCEMENT_DATE')}: </span>
              <strong style={{ fontSize: 12 }}>
                {detailData?.commencementDate ? dayjs(detailData.commencementDate).format(dateFormat) : '—'}
              </strong>
            </Col>
            <Col xs={24} sm={8}>
              <span style={{ fontSize: 12, color: t.textMuted }}>{L('EXPIRY_DATE')}: </span>
              <strong style={{ fontSize: 12 }}>
                {detailData?.expiryDate ? dayjs(detailData.expiryDate).format(dateFormat) : '—'}
              </strong>
            </Col>
          </Row>

          {/* ── Per-unit preview tables ── */}
          {Array.from(dataGeneratedByUnit.entries()).map(([unitId, unitData]) => {
            const unitInfo = detailData?.leaseAgreementUnit?.find((u: any) => u.unitId === unitId)
            const unitName = unitInfo?.unit?.name ?? unitInfo?.unitName ?? unitId

            return (
              <div key={unitId} style={{ padding: '0 16px 16px' }}>
                <div className="unit-text-hightlight">{unitName}</div>
                <Row gutter={[12, 12]}>
                  <Col xs={24} sm={hideManagementFee ? 24 : 12}>
                    <FeeHeader label={L('RENT_FEE')} />
                    <Table
                      size="small"
                      rowKey={(_: any, index: any) => `gen-rent-${unitId}-${index}`}
                      columns={columnsPreview}
                      bordered
                      pagination={false}
                      dataSource={unitData.rent}
                      rowClassName={(record: any) => (record.isPast ? 'row-past-paid' : '')}
                    />
                  </Col>
                  {/* [PHÍ QUẢN LÝ THEO NĂM] Ẩn preview phí quản lý khi kỳ = NĂM. */}
                  {!hideManagementFee && (
                    <Col xs={24} sm={12}>
                      <FeeHeader label={L('MANAGER_FEE')} />
                      <Table
                        size="small"
                        rowKey={(_: any, index: any) => `gen-mgmt-${unitId}-${index}`}
                        columns={columnsPreview}
                        bordered
                        pagination={false}
                        dataSource={unitData.management}
                        rowClassName={(record: any) => (record.isPast ? 'row-past-paid' : '')}
                      />
                    </Col>
                  )}
                </Row>
              </div>
            )
          })}
        </Form>
      </Modal>
    </>
  )
}

export default withRouter(inject(Stores.ContractOfficeStore)(observer(PaymentSchedule)))
