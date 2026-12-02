import React from 'react'
import { Col, Form, Row, Card, Button, Modal, Table, Tabs, Input, DatePicker, InputNumber, Select } from 'antd'
import { validateMessages } from '@lib/validation'
import { inject, observer } from 'mobx-react'
import { L, LNotification } from '@lib/abpUtility'
import WrapPageScroll from '@components/WrapPageScroll'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import Stores from '@stores/storeIdentifier'
import AppComponentBase from '@components/AppComponentBase'
import AppConsts, { timeDateFormat } from '@lib/appconst'
import FormInput from '@components/FormItem/FormInput'
import SessionStore from '@stores/sessionStore'
import FormTextArea from '@components/FormItem/FormTextArea'
import FormDatePicker from '@components/FormItem/FormDatePicker'
import dayjs from 'dayjs'
import { getPendingHistoryId, mapApprovalHistoriesForForm } from '@lib/approvalHistory'
import ApprovalOrRejectModal from './ApprovalOrRejectModal'
import { formatInteger, formatNumber, inputNumberFormatter, inputNumberParse } from '@lib/helper'
import VehicleRegistrationFormStore from '@stores/parking/VehicleRegistrationFormStore'
import column from './column'
import getColumn from './columnVehicle'
import ReactToPrint from 'react-to-print'

const { typeAccount, ticketRequestStatusEnum, ticketRequestTypeEnum, pageSize } = AppConsts
const confirm = Modal.confirm
const statusApproval = {
  APPROVAL: 'APPROVAL',
  REJECT: 'REJECT'
}

const tabKeys = {
  tabInfo: 'TAB_INFO',
  tabDetailVehicel: 'TAB_DETAI_VEHICLE'
}
export interface IDeliveryFormProps {
  navigate: any
  params: any
  vehicleRegistrationFormStore: VehicleRegistrationFormStore
  sessionStore: SessionStore
}

@inject(Stores.VehicleRegistrationFormStore, Stores.SessionStore)
@observer
class ConfirmElectricFormDetail extends AppComponentBase<IDeliveryFormProps> {
  formRef: any = React.createRef()
  formHistoryAppropval: any = React.createRef()
  printRef = React.createRef<HTMLDivElement>()
  printListDetailVehicelRef = React.createRef<HTMLDivElement>()
  editFormRef = React.createRef<any>()

  pageStyle = `
  @page {
    size: A4 portrait;
    margin: 2mm !important;
  }
  body {
    padding: 0 !important;
    margin: 0 !important;
  }
  .print-container {
    padding: 3px !important;
  }
`

  state = {
    tabActiveKey: tabKeys.tabInfo,
    listQualityVehicle: [] as any,
    idDocument: '',
    files: [] as any,
    totalAmount: 0,
    totalVehicle: 0,
    typeModalAproval: statusApproval.APPROVAL,
    allowApprovalOrReject: false,
    isShowModalApprocal: false,
    listVehicleDetail: [] as any,
    filters: {},
    hiddenWhenPrint: false,
    isShowEditModal: false,
    editingRecord: null as any,
    isAddMode: false,
    skipCount: 0,
    maxResultCount: pageSize?.pageSize_10 
  }

  isStaff =
    this.props.sessionStore.userAccountType === typeAccount.Develop ||
      this.props.sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  async componentDidMount() {
    await Promise.all([this.getDetail(this.props.params?.id)])
  }

  getDetail = async (id?) => {
    if (id) {
      switch (this.props.sessionStore.userAccountType) {
        case typeAccount.Resident:
          await this.props.vehicleRegistrationFormStore.GetByResident(id)

          this.sumTotalAmount(this.props.vehicleRegistrationFormStore.confirmDetail?.vehicleRegistrationFee)
          this.sumTotalVehicle(this.props.vehicleRegistrationFormStore.confirmDetail?.vehicleRegistrationFee)
          if (this.props.vehicleRegistrationFormStore.confirmDetail?.statusId !== ticketRequestStatusEnum.Draft) {
            await this.props.vehicleRegistrationFormStore.getListRequestHistory({
              id: this.props.vehicleRegistrationFormStore.confirmDetail?.id,
              requestTypeId: ticketRequestTypeEnum.VEHICLE_REGISTRATION
            })

            this.setState({
              allowApprovalOrReject: this.props.vehicleRegistrationFormStore.listRequestHistory.some(
                (item) => item?.canSendRequest === true
              )
            })

            this.formHistoryAppropval.current.setFieldsValue({
              histories: mapApprovalHistoriesForForm(this.props.vehicleRegistrationFormStore.listRequestHistory)
            })
          }
          break
        case typeAccount.Develop:
          break
        default:
          await this.props.vehicleRegistrationFormStore.get(id)
          this.sumTotalAmount(this.props.vehicleRegistrationFormStore.confirmDetail?.vehicleRegistrationFee)
          this.sumTotalVehicle(this.props.vehicleRegistrationFormStore.confirmDetail?.vehicleRegistrationFee)
          if (this.props.vehicleRegistrationFormStore.confirmDetail?.statusId !== ticketRequestStatusEnum.Draft) {
            await this.props.vehicleRegistrationFormStore.getListRequestHistory({
              id: this.props.vehicleRegistrationFormStore?.confirmDetail?.id,
              requestTypeId: ticketRequestTypeEnum.VEHICLE_REGISTRATION
            })

            this.setState({
              allowApprovalOrReject: this.props.vehicleRegistrationFormStore.listRequestHistory.some(
                (item) => item?.canSendRequest === true
              )
            })

            this.formHistoryAppropval.current.setFieldsValue({
              histories: mapApprovalHistoriesForForm(this.props.vehicleRegistrationFormStore.listRequestHistory)
            })
          }
      }

      this.formRef.current.setFieldsValue({ ...this.props.vehicleRegistrationFormStore.confirmDetail })

      this.setState({
        idDocument: this.props.vehicleRegistrationFormStore.confirmDetail?.uniqueId,
        listQualityVehicle: this.props.vehicleRegistrationFormStore.confirmDetail?.vehicleRegistrationFee
      })
    }
  }
  changeTab = (tabKey) => {
    if (tabKey === tabKeys.tabDetailVehicel) {
      this.setState({ skipCount: 0 }, () => {
        this.getListVehicleDetail(this.props.params?.id)
      })
      console.log(this.props.vehicleRegistrationFormStore.listVehicleDetail.items)
    }
    this.setState({ tabActiveKey: tabKey })
  }

  handleSearch = (name, value) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value }, skipCount: 0 }, async () => {
      await this.getListVehicleDetail(this.props.params?.id)
    })
  }

  handleTableChange = (pagination: any) => {
    const size = pagination.pageSize || this.state.maxResultCount || 10
    const current = pagination.current || 1
    this.setState(
      {
        skipCount: (current - 1) * size,
        maxResultCount: size
      },
      async () => {
        await this.getListVehicleDetail(this.props.params?.id)
      }
    )
  }

  getListVehicleDetail = async (formId: any) => {
    const skipCount = typeof this.state.skipCount === 'number' && !isNaN(this.state.skipCount) ? this.state.skipCount : 0
    const maxResultCount = typeof this.state.maxResultCount === 'number' && !isNaN(this.state.maxResultCount) ? this.state.maxResultCount : 10
    await this.props.vehicleRegistrationFormStore.getVehicleRegistrationById({
      formId: Number(formId),
      skipCount,
      maxResultCount,
      ...this.state.filters
    })
  }

  sumTotalAmount = (arrayReading) => {
    const totalAmountSum = arrayReading.reduce((sum, item) => sum + (item.totalPrice || 0), 0)

    this.setState({ totalAmount: totalAmountSum ?? 0 })
  }

  sumTotalVehicle = (arrayReading) => {
    const totalAmountVehicle = arrayReading.reduce((sum, item) => sum + item.totalVehicle, 0)

    this.setState({ totalVehicle: totalAmountVehicle ?? 0 })
  }

  onCloseModal = () => {
    this.setState({ isShowModalApprocal: false })
  }

  disabledBillingFromDate = (current: any) => {
    if (!current) return false

    const confirmDetail = this.props.vehicleRegistrationFormStore.confirmDetail
    const startDate = confirmDetail?.feePackage?.startDate ? dayjs(confirmDetail.feePackage.startDate).startOf('day') : null
    const endDate = confirmDetail?.feePackage?.endDate ? dayjs(confirmDetail.feePackage.endDate).endOf('day') : null

    if (startDate && current.isBefore(startDate, 'day')) {
      return true
    }
    if (endDate && current.isAfter(endDate, 'day')) {
      return true
    }

    const billingToDate = this.editFormRef.current?.getFieldValue('billingToDate')
    if (billingToDate && current.isAfter(dayjs(billingToDate).endOf('day'), 'day')) {
      return true
    }

    return false
  }

  disabledBillingToDate = (current: any) => {
    if (!current) return false

    const confirmDetail = this.props.vehicleRegistrationFormStore.confirmDetail
    const startDate = confirmDetail?.feePackage?.startDate ? dayjs(confirmDetail.feePackage.startDate).startOf('day') : null
    const endDate = confirmDetail?.feePackage?.endDate ? dayjs(confirmDetail.feePackage.endDate).endOf('day') : null

    if (startDate && current.isBefore(startDate, 'day')) {
      return true
    }
    if (endDate && current.isAfter(endDate, 'day')) {
      return true
    }

    const billingFromDate = this.editFormRef.current?.getFieldValue('billingFromDate')
    if (billingFromDate && current.isBefore(dayjs(billingFromDate).startOf('day'), 'day')) {
      return true
    }

    return false
  }

  onEditDetail = (record: any) => {
    this.setState({
      isShowEditModal: true,
      editingRecord: record,
      isAddMode: false
    }, () => {
      this.editFormRef.current?.setFieldsValue({
        billingFromDate: record.billingFromDate ? dayjs(record.billingFromDate) : null,
        billingToDate: record.billingToDate ? dayjs(record.billingToDate) : null,
        unitPrice: record.unitPrice || 0
      })
    })
  }

  onOpenAddVehicleModal = async () => {
    this.setState({
      isShowEditModal: true,
      editingRecord: null,
      isAddMode: true
    }, () => {
      this.editFormRef.current?.resetFields()
      const confirmDetail = this.props.vehicleRegistrationFormStore.confirmDetail || {}
      this.editFormRef.current?.setFieldsValue({
        billingFromDate: confirmDetail.feePackage?.startDate ? dayjs(confirmDetail.feePackage.startDate) : null,
        billingToDate: confirmDetail.feePackage?.endDate ? dayjs(confirmDetail.feePackage.endDate) : null,
        unitPrice: 0
      })
    })
    await this.props.vehicleRegistrationFormStore.getAvailableVehicles({
      formId: Number(this.props.params?.id),
      keyword: ''
    })
  }

  onSubmitModal = () => {
    this.editFormRef.current?.validateFields().then(async (values: any) => {
      const { editingRecord, isAddMode } = this.state
      if (isAddMode) {
        const body = {
          formId: Number(this.props.params?.id),
          vehicleId: values.vehicleId,
          billingFromDate: values.billingFromDate ? values.billingFromDate.toISOString() : null,
          billingToDate: values.billingToDate ? values.billingToDate.toISOString() : null,
          unitPrice: Number(values.unitPrice || 0),
          vatPercent: 10
        }
        await this.props.vehicleRegistrationFormStore.addDetail(body)
      } else {
        const body = {
          formId: Number(this.props.params?.id),
          id: editingRecord?.id,
          billingFromDate: values.billingFromDate ? values.billingFromDate.toISOString() : null,
          billingToDate: values.billingToDate ? values.billingToDate.toISOString() : null,
          unitPrice: Number(values.unitPrice || 0),
          vatPercent: editingRecord?.vatPercent !== undefined ? Number(editingRecord.vatPercent) : 10
        }
        await this.props.vehicleRegistrationFormStore.updateDetail(body)
      }

      this.setState({ isShowEditModal: false, editingRecord: null, isAddMode: false })

      await Promise.all([
        this.getDetail(this.props.params?.id),
        this.getListVehicleDetail(Number(this.props.params?.id))
      ])
    })
  }

  onDeleteDetail = (record: any) => {
    confirm({
      title: LNotification('ARE_YOU_SURE'),
      content: L('CONFIRM_DELETE_VEHICLE_DETAIL') || 'Bạn có chắc chắn muốn xóa xe này khỏi danh sách đăng ký?',
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        const params = {
          id: record.id,
          FormId: Number(this.props.params?.id)
        }
        await this.props.vehicleRegistrationFormStore.deleteDetail(params)

        await Promise.all([
          this.getDetail(this.props.params?.id),
          this.getListVehicleDetail(Number(this.props.params?.id))
        ])
      }
    })
  }



  onCancel = () => {
    const { navigate } = this.props

    confirm({
      title: LNotification('ARE_YOU_SURE'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: () => {
        navigate(portalLayouts.confirmQualityVehicle.path)
      }
    })
    return
  }

  beforeUploadFile = (file) => {
    this.setState({ files: [...this.state.files, file] })
    return false
  }

  onRemoveFile = (file) => {
    const index = this.state.files.indexOf(file)
    const newFileList = [...this.state.files]
    newFileList.splice(index, 1)
    this.setState({ files: newFileList })
  }

  openModalApprovalOrReject = (status) => {
    if (status === statusApproval.APPROVAL) {
      this.setState({ typeModalAproval: statusApproval.APPROVAL, isShowModalApprocal: true })
    } else {
      this.setState({ typeModalAproval: statusApproval.REJECT, isShowModalApprocal: true })
    }
  }

  updateStatus = async () => {
    const body = {
      id: this.props.vehicleRegistrationFormStore.confirmDetail?.id,
      requestTypeId: ticketRequestTypeEnum.VEHICLE_REGISTRATION,
      statusId: ticketRequestStatusEnum.Watting,
      description: ''
    }

    await this.props.vehicleRegistrationFormStore.sendApproval(body)
    await this.getDetail(this.props.params?.id)
  }
  handleApprovalOrReject = async (message: string, typeModalAproval: string) => {
    const store = this.props.vehicleRegistrationFormStore
    const body = {
      id: store.confirmDetail?.id,
      requestTypeId: ticketRequestTypeEnum.VEHICLE_REGISTRATION,
      statusId:
        typeModalAproval === statusApproval.APPROVAL ? ticketRequestStatusEnum.Approval : ticketRequestStatusEnum.Rejected,
      description: message,
      expectedHistoryId: getPendingHistoryId(store.listRequestHistory)
    }
    try {
      await store.sendApproval(body)
    } catch (e) {
      // Cấp duyệt có thể vừa được hệ thống tự duyệt: tải lại để người dùng kiểm tra, không tự gửi lại.
      await this.getDetail(this.props.params?.id)
      return
    }
    this.props.navigate(portalLayouts.confirmQualityVehicle.path)
  }

  renderActions = (isLoading?) => {
    return (
      <Row>
        <Col sm={{ span: 24, offset: 0 }}>
          {this.state.allowApprovalOrReject && (
            <Button
              className="button-approval mr-1"
              onClick={() => this.openModalApprovalOrReject(statusApproval.APPROVAL)}
              loading={isLoading}
              shape="round">
              {L('BTN_APPROVAL')}
            </Button>
          )}
          {this.state.allowApprovalOrReject && (
            <Button
              className="button-reject mr-1"
              onClick={() => this.openModalApprovalOrReject(statusApproval.REJECT)}
              loading={isLoading}
              shape="round">
              {L('BTN_REJECT')}
            </Button>
          )}
          {/* Gửi duyệt khi đang ở nháp-> dành cho BQL */}
          {this.props.vehicleRegistrationFormStore?.confirmDetail?.statusId === ticketRequestStatusEnum.Draft &&
            this.isStaff && (
              <Button
                type="primary"
                className=" mr-1"
                onClick={() => this.updateStatus()}
                loading={isLoading}
                shape="round">
                {L('BTN_SEND')}
              </Button>
            )}

          {this.state.tabActiveKey === tabKeys.tabInfo && (
            <ReactToPrint
              trigger={() => (
                <Button type="primary" className=" mr-1" shape="round">
                  {L('BTN_PRINT_PDF')}
                </Button>
              )}
              content={() => this.printRef.current}
              documentTitle="confirm-quality-vehicle-10083"
              pageStyle={this.pageStyle}
              removeAfterPrint
            />
          )}
          <Button onClick={this.onCancel} shape="round">
            {L('BTN_CANCEL')}
          </Button>
        </Col>
      </Row>
    )
  }

  public render() {
    const {
      vehicleRegistrationFormStore: { isLoading }
    } = this.props

    const columns = column()

    const isDraft = this.props.vehicleRegistrationFormStore?.confirmDetail?.statusId === ticketRequestStatusEnum.Draft
    const columnsVehicle = getColumn(isDraft ? this.onEditDetail : undefined, isDraft ? this.onDeleteDetail : undefined, true)
    const columnsVehicleShowFull = getColumn(undefined, undefined, false)

    return (
      <WrapPageScroll renderActions={() => this.renderActions(isLoading)}>
        <Tabs activeKey={this.state.tabActiveKey} onTabClick={this.changeTab} type="card">
          <Tabs.TabPane tab={L(tabKeys.tabInfo)} key={tabKeys.tabInfo}>
            <Card bordered={false} style={{ minHeight: 750 }} ref={this.printRef}>
              <Form
                ref={this.formRef}
                layout={'vertical'}
                onAbort={this.onCancel}
                validateMessages={validateMessages}
                size="middle">
                <Row gutter={[16, 0]}>
                  <Col sm={{ span: 24, offset: 0 }}>
                    <label className="title-detail">{L('COMPANY_INFO')}</label>
                  </Col>
                  <Col sm={{ span: 12, offset: 0 }}>
                    <FormInput name={['company', 'companyName']} label={L('TRANSPORT_COMPANY_NAME')} disabled />
                  </Col>
                  <Col sm={{ span: 12, offset: 0 }}>
                    <FormInput name={['feePackage', 'name']} label={L('PERIOD')} disabled />
                  </Col>
                  <Col sm={{ span: 12, offset: 0 }}>
                    <FormInput name={['leaseAgreement', 'referenceNumber']} label={L('CONTRACT_REFERENCE_NUMBER')} disabled />
                  </Col>

                  <Col sm={{ span: 24, offset: 0 }} className="mt-2">
                    <label className="title-detail">{L('CONFIRM_MANAGEMENT_OFFICE')}</label>
                  </Col>
                  <Col sm={{ span: 6, offset: 0 }} className="mt-2">
                    <FormInput
                      name={['creatorUser', 'displayName']}
                      label={L('CONFIRM_MENTER_MO_RESPRESENTATIVE')}
                      disabled
                    />
                  </Col>
                  <Col sm={{ span: 6, offset: 0 }} className="mt-2">
                    <FormInput name={['creatorUser', 'displayName']} label={L('CONFIRM_MENTER_POSITION')} disabled />
                  </Col>
                  <Col sm={{ span: 6, offset: 0 }} className="mt-2">
                    <FormInput name={['creatorUser', 'phoneNumber']} label={L('CONFIRM_MENTER_PHONE')} disabled />
                  </Col>
                  <Col sm={{ span: 6, offset: 0 }} className="mt-2">
                    <FormInput name={['creatorUser', 'emailAddress']} label={L('CONFIRM_MENTER_EMAIL')} disabled />
                  </Col>

                  <>
                    <Col sm={{ span: 24, offset: 0 }} className="mt-2 d-flex justify-content-between">
                      <label className="title-detail">{L('QUALITY_VIHLCLE_MANAGEMENT')}</label>
                      <div className="d-flex">
                        <div className="d-flex pr-2">
                          <label>{L('VEHICLE_TOTAL_AMOUNT')}:</label>
                          <label className="text-danger pl-2">{formatNumber(this.state.totalVehicle)}</label>
                        </div>
                        <div className="d-flex">
                          <label>{L('METER_TOTAL_AMOUNT')}:</label>
                          <label className="text-danger pl-2">
                            <strong>{formatInteger(this.state.totalAmount)}</strong>
                          </label>
                        </div>
                      </div>
                    </Col>
                    <Col sm={{ span: 24, offset: 0 }} className="mt-2">
                      <Table
                        pagination={false}
                        size="small"
                        bordered
                        dataSource={this.state.listQualityVehicle}
                        columns={columns}
                        rowKey={(record) => record?.id}
                        scroll={{ x: 1000, scrollToFirstRowOnChange: true }}
                      />
                    </Col>
                  </>
                </Row>
              </Form>

              <Form
                ref={this.formHistoryAppropval}
                layout={'vertical'}
                onValuesChange={() => this.setState({ isDirty: true })}
                validateMessages={validateMessages}
                size="middle">
                <Row gutter={[6, 6]}>
                  <Col sm={{ span: 24, offset: 0 }} className="mt-2">
                    {this.props.vehicleRegistrationFormStore.confirmDetail?.statusId !==
                      ticketRequestStatusEnum.Draft && <label className="title-detail">{L('TRANS_APPROVAL')}</label>}
                    <Form.List name="histories">
                      {(fields) => {
                        return (
                          <Row gutter={[4, 4]}>
                            {fields.map((field, index) => (
                              <Col sm={{ span: 24, offset: 0 }} key={field.key}>
                                <Row gutter={[16, 0]} className="pt-3 d-flex align-items-center">
                                  <Col sm={{ span: 24, offset: 0 }} style={{ display: 'none' }}></Col>
                                  <Col sm={{ span: 4, offset: 0 }}>
                                    <label className="text-level-approval">
                                      {L('LEVER_APPROVAL')} {index + 1}
                                    </label>
                                  </Col>
                                  <Col sm={{ span: 4, offset: 0 }}>
                                    <FormInput
                                      disabled
                                      label={L('POSITION_APPROVAL')}
                                      name={[field.name, 'position', 'name']}
                                    />
                                  </Col>
                                  <Col sm={{ span: 4, offset: 0 }}>
                                    <FormInput
                                      disabled
                                      label={L('USER_APPROVAL')}
                                      name={[field.name, 'approverName']}
                                    />
                                  </Col>
                                  <Col sm={{ span: 4, offset: 0 }}>
                                    <FormInput
                                      disabled
                                      label={L('STATUS_APPROVAL')}
                                      name={[field.name, 'status', 'name']}
                                      style={{ fontWeight: '600' }}
                                    />
                                  </Col>
                                  <Col sm={{ span: 4, offset: 0 }}>
                                    <FormDatePicker
                                      disabled
                                      dateTimeFormat={timeDateFormat}
                                      label={L('DATE_APPROVAL')}
                                      name={[field.name, 'lastModificationTime']}
                                    />
                                  </Col>

                                  <Col sm={{ span: 4, offset: 0 }}>
                                    <FormTextArea
                                      disabled
                                      rows={3}
                                      label={L('DESCRIPTION_APPROVAL')}
                                      name={[field.name, 'description']}
                                    />
                                  </Col>
                                </Row>
                              </Col>
                            ))}
                          </Row>
                        )
                      }}
                    </Form.List>
                  </Col>
                </Row>
              </Form>
            </Card>
          </Tabs.TabPane>
          <Tabs.TabPane tab={L(tabKeys.tabDetailVehicel)} key={tabKeys.tabDetailVehicel}>
            <Row gutter={[4, 4]}>
              <Col md={{ span: 6 }} sm={{ span: 24 }}>
                <Input.Search
                  maxLength={200}
                  onSearch={(value) => this.handleSearch('keyword', value)}
                  placeholder={`${this.L('KEYWORD_FILTER_CONFIRM_VEHICLE')}`}
                />
              </Col>
              <Col md={{ span: 18 }} sm={{ span: 24 }} className="d-flex justify-content-end">
                {this.props.vehicleRegistrationFormStore.confirmDetail?.statusId === ticketRequestStatusEnum.Draft && (
                  <Button type="primary" className="mr-1" shape="round" onClick={this.onOpenAddVehicleModal}>
                    {L('ADD_VEHICLE')}
                  </Button>
                )}
                <ReactToPrint
                  trigger={() => (
                    <Button type="primary" className=" mr-1" shape="round">
                      {L('BTN_PRINT_PDF')}
                    </Button>
                  )}
                  content={() => this.printListDetailVehicelRef.current}
                  documentTitle="confirm-quality-vehicle-10083"
                  pageStyle={this.pageStyle}
                  removeAfterPrint
                  onBeforeGetContent={() => {
                    return new Promise<void>((resolve) => {
                      this.setState({ hiddenWhenPrint: true }, () => resolve())
                    })
                  }}
                  onAfterPrint={() => this.setState({ hiddenWhenPrint: false })}
                />
              </Col>
              <Col sm={{ span: 24, offset: 0 }} className="mt-2" ref={this.printListDetailVehicelRef}>
                <Table
                  pagination={
                    this.state.hiddenWhenPrint
                      ? false
                      : {
                          pageSize: this.state.maxResultCount || 10,
                          current: Math.floor((this.state.skipCount || 0) / (this.state.maxResultCount || 10)) + 1,
                          total: this.props.vehicleRegistrationFormStore.listVehicleDetail?.totalCount || 0,
                          showSizeChanger: true,
                          pageSizeOptions: ['10', '20', '30', '50']
                        }
                  }
                  onChange={this.handleTableChange}
                  loading={isLoading}
                  size="small"
                  bordered
                  dataSource={this.props.vehicleRegistrationFormStore.listVehicleDetail.items}
                  columns={this.state.hiddenWhenPrint ? columnsVehicleShowFull : columnsVehicle}
                  rowKey={(record) => record?.id}
                  scroll={{ x: 1000, scrollToFirstRowOnChange: true }}
                />
              </Col>
            </Row>
          </Tabs.TabPane>
        </Tabs>

        <ApprovalOrRejectModal
          visible={this.state.isShowModalApprocal}
          typeModalAproval={this.state.typeModalAproval}
          onCancel={this.onCloseModal}
          onOke={(message, typeModalAproval) => this.handleApprovalOrReject(message, typeModalAproval)}
        />

        <Modal
          title={this.state.isAddMode ? L('ADD_VEHICLE') : L('EDIT_BILLING_DETAILS')}
          open={this.state.isShowEditModal}
          onCancel={() => this.setState({ isShowEditModal: false, editingRecord: null, isAddMode: false })}
          onOk={this.onSubmitModal}
          destroyOnClose
          confirmLoading={this.props.vehicleRegistrationFormStore.isLoading}
        >
          <Form
            ref={this.editFormRef}
            layout="vertical"
            validateMessages={validateMessages}
            onValuesChange={() => this.forceUpdate()}
            initialValues={this.state.isAddMode ? (this.props.vehicleRegistrationFormStore.confirmDetail?.feePackage ? {
              billingFromDate: this.props.vehicleRegistrationFormStore.confirmDetail.feePackage.startDate ? dayjs(this.props.vehicleRegistrationFormStore.confirmDetail.feePackage.startDate) : null,
              billingToDate: this.props.vehicleRegistrationFormStore.confirmDetail.feePackage.endDate ? dayjs(this.props.vehicleRegistrationFormStore.confirmDetail.feePackage.endDate) : null,
              unitPrice: 0
            } : undefined) : (this.state.editingRecord ? {
              billingFromDate: this.state.editingRecord.billingFromDate ? dayjs(this.state.editingRecord.billingFromDate) : null,
              billingToDate: this.state.editingRecord.billingToDate ? dayjs(this.state.editingRecord.billingToDate) : null,
              unitPrice: this.state.editingRecord.unitPrice || 0
            } : undefined)}
          >
            {this.state.isAddMode && (
              <Form.Item
                name="vehicleId"
                label={L('VEHICLE') || 'Chọn xe'}
                rules={[{ required: true }]}
              >
                <Select
                  showSearch
                  placeholder={L('SELECT_VEHICLE') || 'Chọn xe'}
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                  options={(this.props.vehicleRegistrationFormStore.listVehicleAvailable?.items || []).map((v: any) => ({
                    value: v.vehicleId || v.id,
                    label: `${v.serialNumber || v.card?.serialNumber} - ${v.numberPlate || v.card?.numberPlate} (${v.tenantName || v.card?.tenantName})`
                  }))}
                />
              </Form.Item>
            )}
            <Form.Item
              name="billingFromDate"
              label={L('BILLING_FROM_DATE')}
              rules={[{ required: true }]}
            >
              <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={this.disabledBillingFromDate} />
            </Form.Item>
            <Form.Item
              name="billingToDate"
              label={L('BILLING_TO_DATE')}
              rules={[{ required: true }]}
            >
              <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={this.disabledBillingToDate} />
            </Form.Item>
            <Form.Item
              name="unitPrice"
              label={L('UNIT_PRICE')}
              rules={[{ required: true }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                formatter={(value) => inputNumberFormatter(value)}
                parser={(value) => inputNumberParse(value) as any}
                min={0}
              />
            </Form.Item>
          </Form>
        </Modal>
      </WrapPageScroll>
    )
  }
}

export default withRouter(ConfirmElectricFormDetail)
