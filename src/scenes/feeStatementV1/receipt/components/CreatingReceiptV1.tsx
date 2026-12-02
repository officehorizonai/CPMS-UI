import { WalletOutlined } from '@ant-design/icons'
import { L, LError } from '@lib/abpUtility'
import AppConst, { appPermissions, dateFormat } from '@lib/appconst'
import { formatCurrency, notifyError } from '@lib/helper'
import { validateMessages } from '@lib/validation'
import receiptService from '@services/fee/receiptService'
import PackageFeeStore from '@stores/fee/packageFeeStore'
import ReceiptStore from '@stores/fee/receiptStore'
import Stores from '@stores/storeIdentifier'
import { Button, Col, DatePicker, Divider, Empty, Row, Select } from 'antd'
import Form from 'antd/lib/form'
import debounce from 'lodash/debounce'
import get from 'lodash/get'
import _ from 'lodash'
import { inject, observer } from 'mobx-react'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import './create-receipt.less'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import FormSelect from '@components/FormItem/FormSelect'
import feeService from '@services/fee/feeService'
import { PreviewReceiptBeforeCreate } from './PreviewReceiptBeforeCreate'
import SessionStore from '@stores/sessionStore'
import FormNumber from '@components/FormItem/FormNumber'
import FormInput from '@components/FormItem/FormInput'
import FormCheckbox from '@components/FormItem/FormCheckbox'
import { ConfirmCreateReceiptModal } from './ConfirmCreateReceiptModal'
import dayjs from 'dayjs'
import NoRole from '@components/ComponentNoRole'
import ResidentStore from '@stores/member/resident/residentStore'
import companyService from '@services/project/companyService'
import ipcService from '@services/project/ipcService'
import { IpcModel } from '@models/Project/IpcModel'

const { feeSourceGroup } = AppConst

const feeSourceGroups = [{ label: L('FEE_SOURCE_GROUP_FeeStatement'), value: feeSourceGroup.feeManagement }]

const PAYMENT_CHANNELS = { cashAdvance: 5 }
const DEP_FEE_TYPE_CODE = 'DEP'

const sessionStore = new SessionStore()

type FeeDetail = {
  id?: number
  fullUnitCode: string
  customerName: string
  debitAmount: number
  billNumber: string
  feePayStatusId: number
  description: string
  isSelected: boolean
  feeTypeId: number
  feeType: { name: string; code: string }
  package: { name: string; period: number; year: number }
  cashAdvanceWallet?: { balanceAmount: number }
}

interface Props {
  navigate: any
  packageFeeStore?: PackageFeeStore
  receiptStore?: ReceiptStore
  residentStore?: ResidentStore
}

const CreatingReceipt = observer(({ navigate, receiptStore, residentStore }: Props) => {
  const form = useRef<any>(null)
  const isGranted = (permission: string) => abp.auth.isGranted(permission)

  const [feeDetails, setFeeDetails] = useState<FeeDetail[]>([])
  const [feeGroups, setFeeGroups] = useState<any[]>([])
  const [totalDebit, setTotalDebit] = useState(0)
  const [listPayment, setListPayment] = useState<any[]>([])
  const [visiblePreview, setVisiblePreview] = useState(false)
  const [visibleConfirm, setVisibleConfirm] = useState(false)
  const [infoPayer, setInfoPayer] = useState<any>({})

  const [isLoadingConfirmSave, setIsLoadingConfirmSave] = useState(false)
  const [isReceipt, setIsReceipt] = useState(false)
  const [listCompany, setListCompany] = useState([])
  const [listIpc, setListIpc] = useState<IpcModel[]>([])
  const [totalDebitSelected, setTotalDebitSelected] = useState(0)

  useEffect(() => {
    form.current?.setFieldsValue({ groupName: feeSourceGroup.feeManagement, paymentChannelId: 1 })
    feeService.getListPaymentChannels({}).then(setListPayment)
    companyService.getListCompany().then(setListCompany)
    ipcService.getAll({}).then((res) => setListIpc(res.items))
  }, [])

  const getSelectedOutStanding = () => {
    const formFeeGroups = form.current?.getFieldValue('feeGroups') || []
    return formFeeGroups.reduce((data, group) => {
      group.feeDetails
        .filter((item) => item.isSelected)
        .forEach((item) => {
          const feeInfo = feeDetails.find((fd) => fd.id === item.feeDetailId)
          data.push({ ...feeInfo, ...item })
        })
      return data
    }, [])
  }

  const getTotalDebitSelected = () => {
    const formFeeGroups = form.current?.getFieldValue('feeGroups') || []
    return formFeeGroups.reduce((total, item) => {
      return (
        total +
        item.feeDetails
          .filter((feeItem) => feeItem.isSelected)
          .reduce((acc, feeItem) => acc + Number(feeItem.paidAmount), 0)
      )
    }, 0)
  }

  const refreshTotalDebitSelected = () => setTotalDebitSelected(getTotalDebitSelected())

  const computeAmounts = () => {
    let cashAdvanceAmount = 0
    let receiptFeeAmount = 0
    getSelectedOutStanding().forEach((item) => {
      const paid = Number(item.paidAmount)
      const diff = paid - item.debitAmount
      if (diff > 0) {
        cashAdvanceAmount += diff
        receiptFeeAmount += item.debitAmount
      } else {
        receiptFeeAmount += paid
      }
    })
    return { cashAdvanceAmount, receiptFeeAmount }
  }

  const getPayerInfo = () => {
    const formData = form.current?.getFieldsValue() || {}
    const { companyId } = formData
    if (!companyId) throw new Error(LError('RESIDENT_WAS_NOT_SELECTED'))
    const foundInfoCompany = residentStore?.residents?.items.find((company: any) => company.companyId === companyId)
    const paymentChannel = listPayment.find((payment: any) => payment.id === formData.paymentChannelId)
    const { cashAdvanceAmount, receiptFeeAmount } = computeAmounts()
    return {
      fullUnitCode: get(foundInfoCompany, 'fullUnitCode'),
      incomingDate: formData.incomingDate,
      paymentChanelId: paymentChannel.id,
      paymentName: paymentChannel?.name,
      paymentChannelExternalId: formData.paymentChannelExternalId,
      groupName: formData.groupName,
      companyId,
      companyName: foundInfoCompany?.company?.companyName,
      fullName: get(foundInfoCompany, 'displayName'),
      email: get(foundInfoCompany, 'emailAddress'),
      phoneNumber: foundInfoCompany?.phoneNumber,
      cashAdvanceAmount,
      receiptFeeAmount
    }
  }

  const validateDEPFee = (feeGroupsData) => {
    const count = feeGroupsData.reduce(
      (num, group) =>
        num +
        (group.feeDetails || []).filter((item) => item.isSelected && item.feeTypeCode === DEP_FEE_TYPE_CODE).length,
      0
    )
    if (count > 1) {
      notifyError('', L('ERROR_RECEIPT_ONLY_ALLOW_TO_SELLECT_1_DEP_TO_CREATE_RECEIPT'))
      return false
    }
    return true
  }

  const onPreview = (isReceiptFlag: boolean) => {
    setIsReceipt(isReceiptFlag)
    form.current?.validateFields().then(() => {
      const { feeGroups: formFeeGroups } = form.current?.getFieldsValue() || {}
      if (!validateDEPFee(formFeeGroups)) return
      setInfoPayer(getPayerInfo())
      setVisiblePreview(true)
    })
  }

  const hideShowConfirm = () => setVisibleConfirm((prev) => !prev)

  const onOk = async () => {
    form.current?.validateFields().then(async () => {
      const formData = form.current?.getFieldsValue() || {}
      const { incomingDate, paymentChannelId, feeGroups: formFeeGroups, ipcDocumentId } = formData
      if (!validateDEPFee(formFeeGroups)) return

      const feePayer = getPayerInfo()
      const feeDetailsBody = formFeeGroups.reduce((data, group: any) => {
        group.feeDetails
          .filter((item) => item.isSelected)
          .forEach((item) => data.push({ feeDetailId: item.feeDetailId, paidAmount: item.paidAmount }))
        return data
      }, [])

      setIsLoadingConfirmSave(true)
      console.log({
        feeDetails: feeDetailsBody,
        feePayer,
        incomingDate,
        paymentChannelId,
        ipcDocumentId,
        unitId: 1,
        cashAdvanceId: 1,
        isAgreedUseCashAdvance: true,
        companyId: feePayer?.companyId
      })
      await receiptStore
        ?.create({
          feeDetails: feeDetailsBody,
          feePayer,
          incomingDate,
          paymentChannelId,
          ipcDocumentId,
          unitId: 1,
          cashAdvanceId: 1,
          isAgreedUseCashAdvance: true,
          companyId: feePayer?.companyId
        })
        .then((res) => {
          hideShowConfirm()
          navigate(portalLayouts.feeReceiptDetailV1.path.replace(':id', res.id))
        })
        .finally(() => setIsLoadingConfirmSave(false))
    })
  }

  const handleSelectFee = (groupIndex, feeDetailIndex, debitAmount, cashAdvanceAmount) => {
    const { feeGroups: formFeeGroups, paymentChannelId } = form.current?.getFieldsValue() || {}
    if (!formFeeGroups?.[groupIndex]?.feeDetails?.[feeDetailIndex]) return

    const { isSelected } = formFeeGroups[groupIndex].feeDetails[feeDetailIndex]
    formFeeGroups[groupIndex].feeDetails[feeDetailIndex].paidAmount = isSelected
      ? paymentChannelId === PAYMENT_CHANNELS.cashAdvance
        ? cashAdvanceAmount || 0
        : debitAmount
      : 0
    const isSelectedAll = !formFeeGroups.some((group) => group.feeDetails.some((item) => !item.isSelected))
    form.current?.setFieldsValue({ isSelectedAll, feeGroups: formFeeGroups })
    refreshTotalDebitSelected()
  }

  const onChangePaymentChannel = (feeGroupsData) => {
    const { paymentChannelId, groupName } = form.current?.getFieldsValue() || {}
    const isCashAdvance = paymentChannelId === PAYMENT_CHANNELS.cashAdvance
    const isDEPFeeGroup = groupName === feeSourceGroup.feeReservationDeposit
    let isSelectedAll = !isDEPFeeGroup
    const formFeeGroups = feeGroupsData.map((item) => {
      const formFeeDetails = item.feeDetails.map((fd) => {
        const hasWallet = fd.cashAdvanceWallet?.balanceAmount > 0
        if (isSelectedAll && isCashAdvance) isSelectedAll = hasWallet
        return {
          isSelected: isDEPFeeGroup ? false : isCashAdvance ? hasWallet : true,
          feeDetailId: fd.id,
          feeTypeCode: fd.feeType?.code,
          feeTypeName: fd.feeType?.name,
          debitAmount: fd.debitAmount,
          paidAmount: isCashAdvance ? fd.cashAdvanceWallet?.balanceAmount || 0 : fd.debitAmount
        }
      })
      return { packageId: item.packageId, feeDetails: formFeeDetails }
    })
    form.current?.setFieldsValue({ feeGroups: formFeeGroups, isSelectedAll })
  }

  const selectOrDeselectAll = () => {
    const { isSelectedAll, feeGroups: formFeeGroups } = form.current?.getFieldsValue() || {}
    formFeeGroups.forEach((group) => {
      ;(group.feeDetails || []).forEach((fd) => (fd.isSelected = isSelectedAll))
    })
    form.current?.setFieldsValue({ feeGroups: formFeeGroups })
    refreshTotalDebitSelected()
  }

  const updatePaidAmount = useCallback(
    debounce((groupIndex, feeDetailIndex) => {
      const { feeGroups: formFeeGroups } = form.current?.getFieldsValue() || {}
      if (!formFeeGroups?.[groupIndex]?.feeDetails?.[feeDetailIndex]) return
      const isSelected = formFeeGroups[groupIndex].feeDetails[feeDetailIndex].paidAmount > 0
      form.current?.setFieldValue(['feeGroups', groupIndex, 'feeDetails', feeDetailIndex, 'isSelected'], isSelected)
      refreshTotalDebitSelected()
    }, 300),
    []
  )

  const prepareFeeGroups = (groups, selectedFeeId?, isDEPFeeGroup?) => {
    const { cashAdvanceWallets } = receiptStore!
    const remainingWallet = cashAdvanceWallets.reduce((data, item) => {
      data[item.feeType.id] = item.balanceAmount
      return data
    }, {})

    return Object.keys(groups).map((key) => {
      const feeDetails = groups[key].map((feeDetail) => {
        const remainingBalance =
          remainingWallet[feeDetail.feeTypeId] > feeDetail.debitAmount
            ? feeDetail.debitAmount
            : remainingWallet[feeDetail.feeTypeId]
        remainingWallet[feeDetail.feeTypeId] -= remainingBalance || 0
        return {
          ...feeDetail,
          isSelected: isDEPFeeGroup ? false : !selectedFeeId || selectedFeeId === feeDetail.id,
          cashAdvanceWallet: { balanceAmount: remainingBalance }
        }
      })
      return {
        packageId: key,
        package: feeDetails.length ? feeDetails[0].package || {} : {},
        feeDetails
      }
    })
  }

  const getOutStanding = async () => {
    try {
      const formData = form.current?.getFieldsValue() || {}
      const { companyId, groupName } = formData
      if (!companyId) {
        setFeeDetails([])
        return
      }

      const feeDetailsData = await receiptService.getOutStanding({ companyId })
      const sorted = [...feeDetailsData].sort((a, b) => {
        const diff = (new Date(a.package.startDate) as any) - (new Date(b.package.startDate) as any)
        return diff
      })
      const isDEPFeeGroup = groupName === feeSourceGroup.feeReservationDeposit
      const groups = _(sorted)
        .groupBy((item) => item.packageId)
        .sortBy((group) => sorted.indexOf(group[0]))
        .value()
      const preparedFeeGroups = prepareFeeGroups(groups, undefined, isDEPFeeGroup)
      const total = feeDetailsData.reduce((acc, item) => acc + item.debitAmount, 0)
      onChangePaymentChannel(preparedFeeGroups)
      setFeeDetails(feeDetailsData)
      setFeeGroups(preparedFeeGroups)
      setTotalDebit(total)
    } catch (e) {
      console.error(e)
    }
  }

  const canCreate = isGranted(appPermissions.feeReceipt.create)

  return canCreate ? (
    <>
      <Form layout={'vertical'} ref={form} validateMessages={validateMessages} size="middle">
        <Row gutter={[16, 8]} className="create-receipt-content">
          <Col md={{ span: 8 }} className="create-receipt-filter">
            <Row gutter={[16, 0]}>
              <Col md={{ span: 24 }}>
                <FormSelect
                  label="CONTRACT_COMPANY"
                  name="companyId"
                  rule={[{ required: true }]}
                  options={listCompany}
                  onChange={() => getOutStanding()}
                />
              </Col>
              <Col md={{ span: 24 }}>
                <Form.Item
                  name={'incomingDate'}
                  label={L('FEE_RECEIPT_INCOMING_DATE')}
                  rules={[{ required: true }]}
                  initialValue={dayjs()}>
                  <DatePicker
                    format={dateFormat}
                    style={{ width: '100%' }}
                    placeholder={L('SELECT_DATE')}
                    disabledDate={(current) => current > dayjs()}
                  />
                </Form.Item>
              </Col>
              <Col md={{ span: 24 }}>
                <FormSelect
                  selectProps={{ size: 'middle' }}
                  rule={[{ required: true }]}
                  options={listPayment}
                  label={L('PAYMENT_CHANEL')}
                  name={'paymentChannelId'}
                  onChange={() => {
                    onChangePaymentChannel(feeGroups)
                    form.current?.setFieldsValue({ paymentChannelExternalId: undefined })
                  }}
                />
              </Col>

              <Col md={{ span: 24 }}>
                <Form.Item name="ipcDocumentId" label={L('IPC_DOCUMENT')}>
                  <Select
                    allowClear
                    showSearch
                    style={{ width: '100%' }}
                    filterOption={(input, option) =>
                      (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                    options={listIpc.map((ipc) => ({ label: ipc.ipcNumber, value: ipc.id }))}
                  />
                </Form.Item>
              </Col>
              <Col md={{ span: 24 }}>
                <Form.Item name={'groupName'} label={L('FEE_SOURCE')} rules={[{ required: true }]} shouldUpdate>
                  <Select allowClear filterOption={false} className="full-width">
                    {feeSourceGroups.map((item, index) => (
                      <Select.Option key={index} value={item.value}>
                        {item.label}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>
          </Col>
          <Col md={{ span: 16 }} className="flex column receipt-fees">
            <div className="mb-0 mt-0 flex-auto">
              <FormCheckbox
                name="isSelectedAll"
                formItemClass="mb-0 form-item-small"
                label={L('RECEIPT_FEE_DETAILS')}
                onChange={() => selectOrDeselectAll()}
              />
            </div>
            <div className="flex column create-receipt flex-1">
              {feeGroups.map((feeGroup, feeGroupIndex) => (
                <React.Fragment key={feeGroupIndex}>
                  <Row gutter={[16, 8]} className="receipt-group-package">
                    <Col sm={{ span: 24 }}>
                      <Divider orientation="left" plain style={{ margin: 0 }}>
                        <h4 style={{ fontWeight: 600 }}>
                          {L('FEE_PACKAGE')}: {feeGroup.package?.name}
                        </h4>
                      </Divider>
                    </Col>
                  </Row>
                  {feeGroup.feeDetails.map((feeDetail: FeeDetail, feeDetailIndex) => {
                    const paidAmount =
                      form.current?.getFieldValue([
                        'feeGroups',
                        feeGroupIndex,
                        'feeDetails',
                        feeDetailIndex,
                        'paidAmount'
                      ]) || 0
                    return (
                      <Row gutter={[8, 16]} key={feeDetailIndex}>
                        <Col sm={{ span: 12 }}>
                          <FormCheckbox
                            name={['feeGroups', feeGroupIndex, 'feeDetails', feeDetailIndex, 'isSelected']}
                            formItemClass="mb-0 form-item-small"
                            label={`${feeDetail.billNumber || L('EMPTY')} - ${feeDetail.feeType?.name}`}
                            onChange={() =>
                              handleSelectFee(
                                feeGroupIndex,
                                feeDetailIndex,
                                feeDetail.debitAmount,
                                feeDetail.cashAdvanceWallet?.balanceAmount
                              )
                            }
                          />
                          <div className="text-truncate-2 text-muted small" style={{ paddingLeft: '25px' }}>
                            {feeDetail.description}
                            {form.current?.getFieldValue('paymentChannelId') === PAYMENT_CHANNELS.cashAdvance &&
                              feeDetail.cashAdvanceWallet && (
                                <b>
                                  <br />
                                  <WalletOutlined />
                                  {formatCurrency(feeDetail.cashAdvanceWallet?.balanceAmount || 0)}
                                </b>
                              )}
                          </div>
                        </Col>
                        <Col sm={{ span: 6 }} className="text-right">
                          <div className="small">
                            {L('TOTAL_DEBIT_AMOUNT')}: {formatCurrency(feeDetail.debitAmount)}
                            <br />
                            {paidAmount <= feeDetail.debitAmount ? (
                              <span>
                                {L('TOTAL_REMAINING_AMOUNT')}: {formatCurrency(feeDetail.debitAmount - paidAmount)}
                              </span>
                            ) : (
                              <span>
                                {L('AMOUNT_ADDED_TO_CASH_ADVANCE_WALLET')}:{' '}
                                {'+' + formatCurrency(paidAmount - feeDetail.debitAmount)}
                              </span>
                            )}
                          </div>
                        </Col>
                        <Col sm={{ span: 6 }}>
                          <FormNumber
                            max={11}
                            formItemClass="mb-0"
                            placeholder={L('PAID_AMOUNT')}
                            disabled={feeDetail.feeType.code === DEP_FEE_TYPE_CODE}
                            name={['feeGroups', feeGroupIndex, 'feeDetails', feeDetailIndex, 'paidAmount']}
                            onChange={() => updatePaidAmount(feeGroupIndex, feeDetailIndex)}
                          />
                          <FormInput
                            hidden
                            name={['feeGroups', feeGroupIndex, 'feeDetails', feeDetailIndex, 'feeDetailId']}
                          />
                          <FormInput
                            hidden
                            name={['feeGroups', feeGroupIndex, 'feeDetails', feeDetailIndex, 'feeTypeCode']}
                          />
                          <FormInput
                            hidden
                            name={['feeGroups', feeGroupIndex, 'feeDetails', feeDetailIndex, 'debitAmount']}
                          />
                          <FormInput
                            hidden
                            name={['feeGroups', feeGroupIndex, 'feeDetails', feeDetailIndex, 'feeTypeName']}
                          />
                        </Col>
                      </Row>
                    )
                  })}
                </React.Fragment>
              ))}
              {feeGroups.length === 0 && (
                <Empty
                  className={'fee-detail-empty'}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  style={{ backgroundColor: 'white', padding: '16px 0', margin: 0 }}
                />
              )}
            </div>
            <Row className="create-receipt-footer">
              <Col sm={{ span: 12 }}>
                <Row gutter={[0, 8]}>
                  <Button onClick={() => navigate(portalLayouts.ReceiptAndVoucher.path)} className={'mr-2'}>
                    {L('BTN_CANCEL')}
                  </Button>
                  <Button
                    className={'mr-2'}
                    type="primary"
                    onClick={() => onPreview(false)}
                    disabled={!totalDebitSelected}>
                    {L('BTN_PREVIEW_NOTICE')}
                  </Button>
                  <Button type="primary" onClick={() => onPreview(true)} disabled={!totalDebitSelected}>
                    {L('BTN_CONFIRM_PREVIEW')}
                  </Button>
                </Row>
              </Col>
              <Col md={{ span: 12 }} className="text-right">
                <div className="mb-0">
                  <span>{L('RECEIPT_TOTAL_DEBIT')}: </span>
                  <span className="price">{formatCurrency(totalDebit)}</span>
                </div>
                <h4 className="mb-0">
                  <span>{L('RECEIPT_NEED_TO_PAY')}: </span>
                  <span className="total price">{formatCurrency(totalDebitSelected)}</span>
                </h4>
              </Col>
            </Row>
          </Col>
        </Row>
      </Form>
      <PreviewReceiptBeforeCreate
        isReceipt={isReceipt}
        sessionStore={sessionStore}
        payerInfo={infoPayer}
        visible={visiblePreview}
        onCancel={() => setVisiblePreview(false)}
        dataSelect={getSelectedOutStanding()}
        onReceipt={hideShowConfirm}
      />
      <ConfirmCreateReceiptModal
        isLoadingConfirmSave={isLoadingConfirmSave}
        visible={visibleConfirm}
        onOk={onOk}
        feeGroups={form.current?.getFieldValue('feeGroups') || []}
        onCancel={hideShowConfirm}
      />
    </>
  ) : (
    <NoRole />
  )
})

const InjectedCreatingReceipt = inject(
  Stores.PackageFeeStore,
  Stores.ResidentStore,
  Stores.ReceiptStore
)(CreatingReceipt)
export default withRouter(InjectedCreatingReceipt)
