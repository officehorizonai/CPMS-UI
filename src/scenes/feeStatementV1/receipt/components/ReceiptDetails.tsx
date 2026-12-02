import { L, isGranted } from '@lib/abpUtility'
import AppConsts, { appPermissions, dateFormat } from '@lib/appconst'
import { formatCurrency } from '@lib/helper'
import ReceiptStore from '@stores/fee/receiptStore'
import SessionStore from '@stores/sessionStore'
import Stores from '@stores/storeIdentifier'
import { Button, Col, Empty, Row, Spin } from 'antd'
import { inject, observer } from 'mobx-react'
import moment from 'moment'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ReactToPrint from 'react-to-print'
import NoRole from '@components/ComponentNoRole'
import WrapPageScroll from '@components/WrapPageScroll'
import { portalLayouts } from '@components/Layout/Router/router.config'
import './receipt.less'

const { authorization } = AppConsts

/**
 * CSS áp dụng khi in phiếu thu (khổ A5 nằm ngang).
 * Được truyền vào prop `pageStyle` của ReactToPrint.
 */
const PRINT_PAGE_STYLE_A5 = `
@page {
  size: a5 landscape;
  margin: 0 !important;
}
body {
  transform: scale(0.9);
  width: 110%;
  transform-origin: center;
  font-size: 12px !important;
  padding: 0mm !important;
}`

/** Một dòng chi tiết phí hiển thị trong bảng của phiếu thu. */
interface FeeIncomingDetail {
  feeDetail?: {
    feeType?: { name?: string }
    description?: string
    package?: { name?: string }
  }
  paidAmount?: number
}

/** Dữ liệu chi tiết phiếu thu lấy từ ReceiptStore. */
interface ReceiptDetailModel {
  receiptNumber?: string
  incomingDate?: string
  fullUnitCode?: string
  paidAmount?: number
  cashAdvanceAmount?: number
  actualPaidAmount?: number
  feePayer?: { fullName?: string; phoneNumber?: string }
  paymentChannel?: { name?: string }
  feeIncomingDetails?: FeeIncomingDetail[]
  ipcNumber?: any
}

interface Props {
  receiptStore?: ReceiptStore
  sessionStore?: SessionStore
}

const ReceiptDetails = observer(({ receiptStore, sessionStore }: Props) => {
  const params: any = useParams()
  const navigate = useNavigate()

  // Tham chiếu tới khối DOM cần in (ReactToPrint sẽ chụp đúng vùng này).
  const componentRef = useRef(null)
  const [loading, setLoading] = useState(false)

  // Kiểm tra quyền xem chi tiết phiếu thu (dùng lại nhiều nơi).
  const canViewDetail = isGranted(appPermissions.feeReceipt.detail)

  // Tải chi tiết phiếu thu theo id trên URL khi mở trang.
  useEffect(() => {
    if (!canViewDetail) return
    const id = params.id
    if (!id) return

    setLoading(true)
    receiptStore?.getDetail(id).finally(() => setLoading(false))
  }, [])

  // Cấu hình cho ReactToPrint: vùng nội dung in và nút bấm kích hoạt in.
  const reactToPrintContent = useCallback(() => componentRef.current, [componentRef.current])
  const reactToPrintTrigger = useCallback(() => <Button type="primary">{L('PRINT')}</Button>, [])

  // Logo dự án (nếu có) được lưu sẵn trong localStorage.
  const projectLogo = localStorage.getItem(authorization.projectPictureUrl)

  // Nút thao tác ở chân trang: quay lại danh sách phiếu thu/phiếu chi.
  const renderActions = () => (
    <Row>
      <Col sm={{ span: 24, offset: 0 }}>
        <Button
          className="mr-1"
          onClick={() => navigate({ pathname: portalLayouts.ReceiptAndVoucher.path, search: 'tabReceipt' })}
          shape="round">
          {L('BTN_CANCEL')}
        </Button>
      </Col>
    </Row>
  )

  // Phần đầu phiếu: logo dự án (trái) - tiêu đề + tên dự án (giữa) - logo hệ thống (phải).
  const renderHeader = () => (
    <div className="receipt-header">
      <div className="receipt-header__logo">{projectLogo && <img src={projectLogo} alt="project-logo" />}</div>
      <div className="receipt-header__title">
        <h1>{L('RECEIPT')}</h1>
        <div className="receipt-header__project">{sessionStore?.project?.name}</div>
      </div>
      <div className="receipt-header__brand">
        <img src="/assets/images/logo-horizontal.png" alt="logo" />
      </div>
    </div>
  )

  // Một dòng "nhãn : giá trị" bên trong khối thông tin.
  const renderInfoRow = (label: string, value?: string) => (
    <div className="receipt-info-block__row flex gap-2">
      <span className="receipt-info-block__label">{label}</span>
      <span className="receipt-info-block__value">{value || '-'}</span>
    </div>
  )

  // Thông tin chung của phiếu thu, chia 2 khối: người nộp (trái) - thông tin phiếu (phải).
  const renderReceiptInfo = (receipt: ReceiptDetailModel) => (
    <div className="receipt-parties">
      <div className="receipt-info-block">
        {renderInfoRow(L('RECEIPT_IPC_FROM'), receipt.ipcNumber)}
        {renderInfoRow(L('RECEIPT_CONTRACT_CODE'), receipt.feePayer?.phoneNumber)}
        {renderInfoRow(L('RECEIPT_UNIT_CODE'), receipt.fullUnitCode)}
      </div>
      <div className="receipt-info-block">
        {renderInfoRow(L('RECEIPT_RECEIVED_DATE'), moment(receipt.incomingDate).format(dateFormat))}
        {renderInfoRow(L('RECEIPT_NUMBER'), receipt.receiptNumber)}
        {/* {renderInfoRow(L('RECEIPT_PAYMENT_METHOD'), receipt.paymentChannel?.name)} */}
      </div>
    </div>
  )

  // Bảng liệt kê các khoản phí đã thu.
  const renderFeeTable = (fees: FeeIncomingDetail[]) => {
    if (!fees.length)
      return (
        <div className="receipt-empty">
          <Empty imageStyle={{ height: 60 }} />
        </div>
      )

    return (
      <table className="receipt-table">
        <thead>
          <tr>
            <th style={{ width: '25%' }}>{L('RECEIPT_FEE_TYPE_NAME')}</th>
            <th style={{ width: '30%' }}>{L('RECEIPT_DESCRIPTION')}</th>
            <th style={{ width: '20%' }}>{L('RECEIPT_PERIOD')}</th>
            <th style={{ width: '25%' }}>{L('RECEIPT_AMOUNT')}</th>
          </tr>
        </thead>
        <tbody>
          {fees.map((fee, index) => (
            <tr key={index}>
              <td>{fee.feeDetail?.feeType?.name}</td>
              <td>{fee.feeDetail?.description}</td>
              <td>{fee.feeDetail?.package?.name}</td>
              <td className="cell-amount">{formatCurrency(fee.paidAmount ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  // Phần tổng tiền. Chỉ hiển thị "tạm ứng" và "tổng cộng" khi có dùng tiền tạm ứng.
  const renderSummary = (receipt: ReceiptDetailModel) => {
    const hasCashAdvance = (receipt.cashAdvanceAmount ?? 0) > 0
    return (
      <div className="receipt-summary">
        <div className="receipt-summary__box">
          <div className="receipt-summary__row">
            <span className="receipt-summary__label">{L('RECEIPT_FEE_RECEIPT_AMOUNT')}</span>
            <span className="receipt-summary__value">{formatCurrency(receipt.paidAmount ?? 0)}</span>
          </div>
          {hasCashAdvance && (
            <div className="receipt-summary__row">
              <span className="receipt-summary__label">{L('RECEIPT_CASH_ADVANCE_AMOUNT')}</span>
              <span className="receipt-summary__value">{formatCurrency(receipt.cashAdvanceAmount ?? 0)}</span>
            </div>
          )}
          {hasCashAdvance && (
            <div className="receipt-summary__row receipt-summary__total">
              <span className="receipt-summary__label">{L('RECEIPT_TOTAL_PAID_AMOUNT')}</span>
              <span className="receipt-summary__value">{formatCurrency(receipt.actualPaidAmount ?? 0)}</span>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Ba ô chữ ký ở cuối phiếu thu.
  const renderSignatures = () => (
    <div className="receipt-signatures">
      {[L('RECEIPT_SIGN_1'), L('RECEIPT_SIGN_2'), L('RECEIPT_SIGN_3')].map((role, index) => (
        <div className="receipt-signatures__item" key={index}>
          <div className="receipt-signatures__role">{role}</div>
          <div className="receipt-signatures__line" />
        </div>
      ))}
    </div>
  )

  // Không có quyền xem -> hiển thị màn hình báo thiếu quyền.
  if (!canViewDetail) return <NoRole />

  // Đang tải dữ liệu -> hiển thị spinner.
  if (loading)
    return (
      <div className="w-100 text-center">
        <Spin />
      </div>
    )

  const receiptDetail: ReceiptDetailModel | undefined = receiptStore!.receiptDetail

  return (
    <WrapPageScroll renderActions={renderActions}>
      {/* Nút in nằm góc phải phía trên nội dung phiếu */}
      <div className="w-100 d-flex justify-content-end mb-1">
        <ReactToPrint
          content={reactToPrintContent}
          removeAfterPrint
          documentTitle={`${L('RECEIPT')}_${receiptDetail?.receiptNumber}`}
          pageStyle={PRINT_PAGE_STYLE_A5}
          trigger={reactToPrintTrigger}
        />
      </div>

      <div className='w-100 '>
        {receiptDetail && (
          // Toàn bộ nội dung phiếu thu, đây cũng là vùng được in.
          <div className='mx-auto' ref={componentRef} id="receipt-detail">
            {renderHeader()}
            {renderReceiptInfo(receiptDetail)}
            {renderFeeTable(receiptDetail.feeIncomingDetails || [])}
            {renderSummary(receiptDetail)}
            {renderSignatures()}
          </div>
        )}
      </div>
    </WrapPageScroll>
  )
})

export default inject(Stores.ReceiptStore, Stores.SessionStore)(ReceiptDetails)
