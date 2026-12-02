import { HomeOutlined, UserOutlined } from '@ant-design/icons'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import dayjs from 'dayjs'
import { calculateDuration, formatCurrency, formatNumber, renderDateTime } from '@lib/helper'
import { Col, Row } from 'antd'

const { align } = AppConsts

// ── Shared column definitions ─────────────────────────────────────────────────

const colUnitPrice = {
  title: L('GEN_FEE_UNIT_PRICE'),
  dataIndex: 'unitPrice',
  key: 'unitPrice',
  width: 120,
  align: align.right,
  ellipsis: true,
  // Điện/nước: đơn giá tổng hợp là null khi các dòng đồng hồ có đơn giá khác nhau
  render: (unitPrice) => <>{unitPrice != null ? formatNumber(unitPrice) : '—'}</>
}
const colUnitCode = {
  title: L('GEN_FEE_UNIT'),
  dataIndex: 'fullUnitCode',
  key: 'fullUnitCode',
  width: 150,
  render: (fullUnitCode) => <>{fullUnitCode}</>
}

const colVat = {
  title: L('GEN_FEE_VAT'),
  dataIndex: 'vatPercentage',
  key: 'vatPercentage',
  width: 100,
  align: align.right,
  ellipsis: true,
  render: (vatPercentage) => <>{formatNumber(vatPercentage) + ' %'}</>
}
const colVatAmount = {
  title: L('GEN_FEE_VAT_AMOUNT'),
  dataIndex: 'vatAmount',
  key: 'vatAmount',
  width: 100,
  align: align.right,
  ellipsis: true,
  render: (vatAmount) => <>{formatNumber(vatAmount)}</>
}

const colTotalAmount = {
  title: L('GEN_FEE_TOTA_AMOUNT'),
  dataIndex: 'totalAmount',
  key: 'totalAmount',
  width: 150,
  align: align.right,
  ellipsis: true,
  render: (totalAmount) => <>{formatNumber(totalAmount)}</>
}

const colTotalAmountVat = {
  title: L('GEN_FEE_TOTAL_AMOUNT_VAT'),
  dataIndex: 'totalAmountIncludeVAT',
  key: 'totalAmountIncludeVAT',
  width: 150,
  align: align.right,
  ellipsis: true,
  render: (totalAmountIncludeVAT) => <>{formatCurrency(totalAmountIncludeVAT)}</>
}

// const colFromIndex = {
//   title: L('GEN_FEE_OLD_INDEX'),
//   dataIndex: 'fromIndex',
//   key: 'fromIndex',
//   width: 100,
//   ellipsis: true,
//   render: (fromIndex) => <>{fromIndex}</>
// }
// const colToIndex = {
//   title: L('GEN_FEE_NEW_INDEX'),
//   dataIndex: 'toIndex',
//   key: 'toIndex',
//   width: 100,
//   ellipsis: true,
//   render: (toIndex) => <>{formatNumber(toIndex)}</>
// }
const colTotalUsed = {
  title: L('GEN_FEE_TOTAL_USE'),
  dataIndex: 'totalUsed',
  key: 'totalUsed',
  width: 100,
  ellipsis: true,
  render: (totalUsed) => <>{formatNumber(totalUsed)}</>
}
/** vatPercentage, vatAmount, totalAmount, totalAmountIncludeVAT */
const commonAmountCols = [colUnitPrice, colVat, colTotalAmount, colVatAmount, colTotalAmountVat]

// ── Column builders ───────────────────────────────────────────────────────────

const colDuration = {
  title: L('GEN_FEE_DURATION'),
  key: 'duration',
  width: 130,
  ellipsis: true,
  render: (_: any, record: any) => {
    if (!record.fromDate || !record.toDate) return '--'
    const { months, days } = calculateDuration(record.fromDate, dayjs(record.toDate))
    return (
      <div className="ml-2">
        {formatNumber(months)} {L('MONTHS')}
        {days ? ` ${formatNumber(days)} ${L('DAYS')}` : ''}
      </div>
    )
  }
}

/** Management fee & Rent fee share identical columns */
export const columnsFeeManagement = (actionColumn?) => [
  actionColumn,
  {
    title: L('GEN_FEE_COMPANY'),
    dataIndex: 'company',
    key: 'company',
    width: 150,
    ellipsis: true,
    render: (company) => <>{company?.companyName}</>
  },
  colUnitCode,

  colDuration,
  ...commonAmountCols
]

/** Rent fee is identical to management fee */
export const columnsFeeRent = columnsFeeManagement

export const columnsFeeWaterElectric = (actionColumn?) => [
  actionColumn,
  colUnitCode,
  // colFromIndex,
  // colToIndex,
  colTotalUsed,
  ...commonAmountCols
]

export const columnParking = (actionColumn?) => [
  actionColumn,
  {
    title: L('GEN_FEE_NUMBER_VEHICLE'),
    dataIndex: 'totalVehicles',
    key: 'totalVehicles',
    width: 100,
    align: align.right,
    render: (totalVehicles) => <>{formatNumber(totalVehicles)}</>
  },
  ...commonAmountCols
]

export const columnsFeeImport = (actionColumn?) => [
  actionColumn,
  {
    title: L('FEE_BILL_NUMBER'),
    dataIndex: 'billNumber',
    key: 'billNumber',
    width: 130,
    ellipsis: true,
    render: (text, record) => (
      <>
        {record.id} - {record.billNumber}
      </>
    )
  },
  {
    title: L('FEE_CUSTOMER'),
    dataIndex: 'orderId',
    width: 150,
    ellipsis: true,
    render: (text, record) => (
      <>
        <Row className="small text-muted">
          <Col flex="auto">
            <HomeOutlined /> {record.fullUnitCode}
            <br />
            <UserOutlined /> {record.customerName}
          </Col>
        </Row>
      </>
    )
  },
  {
    title: () => (
      <>
        {L('FEE_FILTER_PACKAGE')} - {L('FEE_FILTER_TYPE')}
        <br />
        {L('FEE_DESCRIPTION')} <br />
      </>
    ),
    render: (_, record) => (
      <div>
        {record?.package?.name} - {record?.feeType?.name}
        <br />
        <div className="text-truncate-2 small text-muted">{record?.description}</div>
      </div>
    ),
    ellipsis: true,
    width: 250
  },
  {
    title: () => <>{L('FEE_TOTAL_AMOUNT')}</>,
    dataIndex: 'totalAmount',
    width: 100,
    render: (text) => (
      <div>
        {formatCurrency(text)} <br />
      </div>
    )
  },
  {
    title: () => (
      <>
        {L('FEE_PAID_AMOUNT')} <br />
        {L('FEE_DEBIT_AMOUNT')}
      </>
    ),
    dataIndex: 'totalAmount',
    render: (text, record) => {
      const paymentStatusColor = record.feePayStatus?.color
      return (
        <>
          <div style={{ color: '#6a6a6a' }}>{formatCurrency(record.totalAmount - record.debitAmount)}</div>
          <div style={{ color: paymentStatusColor }}>{formatCurrency(record.debitAmount)}</div>
        </>
      )
    }
  }
]

export const columnOverTimeElectric = (actionColumn?) => [
  actionColumn,
  colUnitCode,
  {
    title: L('GEN_FEE_START_DATE'),
    dataIndex: 'fromDate',
    key: 'fromDate',
    width: 130,
    align: align.center,
    ellipsis: true,
    render: renderDateTime
  },
  {
    title: L('GEN_FEE_END_DATE'),
    dataIndex: 'toDate',
    key: 'toDate',
    width: 130,
    align: align.center,
    ellipsis: true,
    render: renderDateTime
  },
  {
    title: L('GEN_FEE_HOURS_USE'),
    dataIndex: 'totalHoursUsed',
    key: 'totalHoursUsed',
    width: 100,
    align: align.right,
    ellipsis: true,
    render: (totalHoursUsed) => <>{totalHoursUsed}</>
  },

  ...commonAmountCols
]
