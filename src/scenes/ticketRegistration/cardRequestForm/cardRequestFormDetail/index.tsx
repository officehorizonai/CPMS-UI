import React from 'react'

import FileUploadWrapV2 from '@components/FileUploadV2'
import FormDatePicker from '@components/FormItem/FormDatePicker'
import FormInput from '@components/FormItem/FormInput'
import FormRadioButton from '@components/FormItem/FormRadioButton'
import FormSelect from '@components/FormItem/FormSelect'
import FormTextArea from '@components/FormItem/FormTextArea'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import SessionStore from '@stores/sessionStore'
import CardRequestFormStore from '@stores/ticketRequestStore/cardRequestFormStore'
import { Button, Card, Col, Form, Modal, Row } from 'antd'
import dayjs from 'dayjs'
import { inject, observer } from 'mobx-react'
import AppComponentBase from '../../../../components/AppComponentBase'
import WrapPageScroll from '../../../../components/WrapPageScroll'
import { isGranted, L, LNotification, LOrDefault } from '../../../../lib/abpUtility'
import { notifyError } from '@lib/helper'
import AppConsts, { appPermissions, fileTypeGroup, timeDateFormat } from '../../../../lib/appconst'
import { validateMessages } from '../../../../lib/validation'
import FileStore from '../../../../stores/common/fileStore'
import Stores from '../../../../stores/storeIdentifier'
import ApprovalOrRejectModal from './ApprovalOrRejectModal'
import rules from './validation'

const {
  typeAccount,
  ticketRequestTypeEnum,
  ticketRequestStatusEnum,
  cardKindEnum,
  listCardKind,
  listCardRequestActionType
} = AppConsts

const { confirm } = Modal

const statusApproval = {
  APPROVAL: 'APPROVAL',
  REJECT: 'REJECT'
}

const disabledDate = (current) => {
  if (!current) return false
  return current.isBefore(dayjs().subtract(1, 'day'), 'day')
}

export interface IProps {
  navigate: any
  params: any
  cardRequestFormStore: CardRequestFormStore
  fileStore: FileStore
  sessionStore: SessionStore
}

@inject(Stores.CardRequestFormStore, Stores.FileStore, Stores.SessionStore)
@observer
class CardRequestFormDetail extends AppComponentBase<IProps> {
  state = {
    files: [] as any,
    existingFileCount: 0,
    idDocument: undefined,
    cardKind: cardKindEnum.Elevator,
    isShowModalApprocal: false,
    typeModalAproval: statusApproval.APPROVAL,
    allowApprovalOrReject: false
  }
  formRef: any = React.createRef()
  formHistoryAppropval: any = React.createRef()

  isStaff =
    this.props.sessionStore.userAccountType === typeAccount.Develop ||
      this.props.sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  async componentDidMount() {
    await this.getDetail(this.props?.params?.id)
  }

  getDetail = async (id?) => {
    if (!id) {
      const cardKind =
        window.location.pathname === '/ticket-request-card-elevator-create'
          ? cardKindEnum.Elevator
          : cardKindEnum.Vehicle

      this.setState({ cardKind })

      this.props.fileStore.currentFiles = []

      this.props.cardRequestFormStore.initData(cardKind)

      this.formRef.current.setFieldsValue({
        ...this.props.cardRequestFormStore.editCardRequestForm
      })
    } else {
      switch (this.props.sessionStore.userAccountType) {
        case typeAccount.Resident:
          await this.props.cardRequestFormStore.get4Resident(id)

          if (this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft) {
            await this.props.cardRequestFormStore.getListRequestHistory({
              id: this.props.cardRequestFormStore.editCardRequestForm?.id,
              requestTypeId: ticketRequestTypeEnum.CARD_REQUEST
            })

            this.setState({
              allowApprovalOrReject: this.props.cardRequestFormStore.listRequestHistory.some(
                (item) => item?.canSendRequest === true
              )
            })

            this.formHistoryAppropval.current.setFieldsValue({
              histories: [...this.props.cardRequestFormStore.listRequestHistory].map((item) => ({
                ...item,
                lastModificationTime: item.lastModificationTime ? dayjs(item.lastModificationTime) : null
              }))
            })
          }

          break
        case typeAccount.Develop:
          await this.props.cardRequestFormStore.get4Resident(id)
          break

        default:
          await this.props.cardRequestFormStore.get4Staff(id)

          if (this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft) {
            await this.props.cardRequestFormStore.getListRequestHistory({
              id: this.props.cardRequestFormStore.editCardRequestForm?.id,
              requestTypeId: ticketRequestTypeEnum.CARD_REQUEST
            })

            this.setState({
              allowApprovalOrReject: this.props.cardRequestFormStore.listRequestHistory.some(
                (item) => item?.canSendRequest === true
              )
            })

            this.formHistoryAppropval.current.setFieldsValue({
              histories: [...this.props.cardRequestFormStore.listRequestHistory].map((item) => ({
                ...item,
                lastModificationTime: item.lastModificationTime ? dayjs(item.lastModificationTime) : null
              }))
            })
          }
      }

      this.formRef.current.setFieldsValue({
        ...this.props.cardRequestFormStore.editCardRequestForm
      })

      this.setState({
        cardKind: this.props.cardRequestFormStore.editCardRequestForm?.cardKind,
        idDocument: this.props.cardRequestFormStore.editCardRequestForm?.uniqueId
      })
    }
  }

  beforeUploadFile = (file) => {
    this.setState({ files: [...this.state.files, file] })
    return false
  }

  // R11/R13/R14: bắt buộc đính kèm ít nhất 1 file (BE chặn khi gửi duyệt nếu chưa có file)
  hasAttachment = () => (this.state.files?.length || 0) + (this.state.existingFileCount || 0) > 0

  ensureHasAttachment = () => {
    if (this.hasAttachment()) return true
    notifyError(L('ERROR'), LOrDefault('ATTACHMENT_REQUIRED', 'Vui lòng đính kèm file trước khi gửi yêu cầu.'))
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

  onCloseModal = () => {
    this.setState({ isShowModalApprocal: false })
  }

  goToList = () => {
    this.state.cardKind === cardKindEnum.Elevator
      ? this.props.navigate(portalLayouts.ticketRequestCardElevator.path)
      : this.props.navigate(portalLayouts.ticketRequestCardVehicle.path)
  }

  handleApprovalOrReject = async (message: string, typeModalAproval: string) => {
    const body = {
      id: this.props.cardRequestFormStore.editCardRequestForm?.id,
      requestTypeId: ticketRequestTypeEnum.CARD_REQUEST,
      statusId:
        typeModalAproval === statusApproval.APPROVAL ? ticketRequestStatusEnum.Approval : ticketRequestStatusEnum.Rejected,
      description: message
    }
    await this.props.cardRequestFormStore.sendApproval(body)
    this.goToList()
  }

  onSave = async (isSendApproval) => {
    if (!this.ensureHasAttachment()) return
    const form = this.formRef.current

    await form.validateFields().then(async (values: any) => {
      // startDate lấy đầu ngày (00:00:00), endDate lấy cuối ngày (23:59:59) — tránh trường hợp
      // startDate/endDate trùng 1 ngày nhưng khác giờ-phút-giây làm sai lệch validate/so sánh
      const normalizedValues = {
        ...values,
        startDate: values.startDate ? dayjs(values.startDate).startOf('day') : null,
        endDate: values.endDate ? dayjs(values.endDate).endOf('day') : null
      }

      if (this.props.cardRequestFormStore.editCardRequestForm?.id) {
        await this.props.cardRequestFormStore.update(
          {
            ...this.props.cardRequestFormStore.editCardRequestForm,
            ...normalizedValues
          },
          this.state.files
        )
      } else {
        await this.props.cardRequestFormStore.create(
          {
            ...normalizedValues,
            cardKind: this.state.cardKind
          },
          this.state.files
        )
      }

      if (isSendApproval) {
        const body = {
          id: this.props.cardRequestFormStore.editCardRequestForm?.id,
          requestTypeId: ticketRequestTypeEnum.CARD_REQUEST,
          statusId: ticketRequestStatusEnum.Watting,
          description: ''
        }

        await this.props.cardRequestFormStore.sendApproval(body)
      }
    })

    this.goToList()
  }

  onCancel = () => {
    confirm({
      title: LNotification('ARE_YOU_SURE'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: () => {
        this.goToList()
      }
    })
    return
  }

  renderActions = (isLoading?) => {
    return (
      <Row>
        <Col sm={{ span: 24, offset: 0 }}>
          {this.state.allowApprovalOrReject &&
            isGranted(appPermissions.cardRequestForm.update) &&
            this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft && (
              <Button
                className="button-approval mr-1"
                onClick={() => this.openModalApprovalOrReject(statusApproval.APPROVAL)}
                loading={isLoading}
                shape="round">
                {L('BTN_APPROVAL')}
              </Button>
            )}
          {this.state.allowApprovalOrReject &&
            isGranted(appPermissions.cardRequestForm.update) &&
            this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft && (
              <Button
                className="button-reject mr-1"
                onClick={() => this.openModalApprovalOrReject(statusApproval.REJECT)}
                loading={isLoading}
                shape="round">
                {L('BTN_REJECT')}
              </Button>
            )}

          {isGranted(
            this.props?.params?.id ? appPermissions.cardRequestForm.update : appPermissions.cardRequestForm.create
          ) &&
            !this.isStaff &&
            this.props.cardRequestFormStore.editCardRequestForm?.statusId === ticketRequestStatusEnum.Draft && (
              <Button
                type="primary"
                className="mr-1"
                onClick={() => this.onSave(true)}
                loading={isLoading}
                shape="round">
                {L('BTN_SEND_APPOVAL')}
              </Button>
            )}

          {isGranted(
            this.props?.params?.id ? appPermissions.cardRequestForm.update : appPermissions.cardRequestForm.create
          ) &&
            !this.isStaff &&
            this.props.cardRequestFormStore.editCardRequestForm?.statusId === ticketRequestStatusEnum.Draft && (
              <Button
                type="primary"
                className="mr-1"
                onClick={() => this.onSave(false)}
                loading={isLoading}
                shape="round">
                {L('BTN_SAVE')}
              </Button>
            )}

          <Button onClick={this.onCancel} shape="round">
            {L('BTN_CANCEL')}
          </Button>
        </Col>
      </Row>
    )
  }

  render() {
    const {
      cardRequestFormStore: { isLoading }
    } = this.props

    const actionTypeOptions = listCardRequestActionType.filter((item) => item.cardKinds.includes(this.state.cardKind))

    return (
      <WrapPageScroll renderActions={() => this.renderActions(isLoading)}>
        <Card bordered={false} style={{ minHeight: 750 }}>
          <Form
            ref={this.formRef}
            layout={'vertical'}
            onAbort={this.onCancel}
            onValuesChange={() => this.setState({ isDirty: true })}
            validateMessages={validateMessages}
            size="middle">
            <Row gutter={[8, 6]}>
              <Col sm={{ span: 24, offset: 0 }}>
                <label className="title-detail">{L('CARD_REQUEST_INFO')}</label>
              </Col>
              <Col sm={{ span: 24, offset: 0 }}>
                <FormRadioButton
                  disabled
                  name="cardKind"
                  label={L('CARD_REQUEST_KIND')}
                  rule={rules.cardKind}
                  options={listCardKind.map((item) => ({ value: item.value, label: L(item.label) }))}
                />
              </Col>
              <Col sm={{ span: 12, offset: 0 }}>
                <FormSelect
                  disabled={
                    this.isStaff ||
                    this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft
                  }
                  rule={rules.actionType}
                  name="actionType"
                  label={L('CARD_REQUEST_ACTION_TYPE')}
                  options={actionTypeOptions.map((item) => ({
                    id: item.value,
                    value: item.value,
                    label: L(item.label)
                  }))}
                />
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <FormDatePicker
                  disabled={
                    this.isStaff ||
                    this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft
                  }
                  disabledDate={disabledDate}
                  label={L('TIME_START_DATE')}
                  name="startDate"
                  rule={rules.date}
                />
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <FormDatePicker
                  disabled={
                    this.isStaff ||
                    this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft
                  }
                  disabledDate={(current) => {
                    if (!current) return false
                    const startDate = this.formRef.current?.getFieldValue('startDate')
                    return startDate ? current.isBefore(startDate, 'day') : disabledDate(current)
                  }}
                  label={L('TIME_END_DATE')}
                  name="endDate"
                />
              </Col>
              <Col sm={{ span: 24, offset: 0 }}>
                <FormTextArea
                  rows={3}
                  label={L('CARD_REQUEST_CONTENT')}
                  name="content"
                  rule={rules.content}
                  disabled={
                    this.isStaff ||
                    this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft
                  }
                />
              </Col>

              <Col sm={{ span: 24, offset: 0 }} className="mt-2">
                <label className="title-detail">
                  <span className="text-danger">* </span>
                  {L('TRANS_DOCUMENT')}
                </label>
              </Col>
              <Col sm={{ span: 24, offset: 0 }}>
                <FileUploadWrapV2
                  multiple
                  parentId={this.state.idDocument}
                  fileStore={this.props.fileStore}
                  onRemoveFile={this.onRemoveFile}
                  beforeUploadFile={this.beforeUploadFile}
                  getFileLength={(count) => this.setState({ existingFileCount: count || 0 })}
                  acceptedFileTypes={fileTypeGroup.documentAndImage}
                  totalSize={50}
                  maxSize={25}
                  disabled={
                    this.isStaff ||
                    this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft
                  }
                />
              </Col>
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
                {this.props.cardRequestFormStore.editCardRequestForm?.statusId !== ticketRequestStatusEnum.Draft && (
                  <label className="title-detail">{L('TRANS_APPROVAL')}</label>
                )}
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
                                  label={L('POSITION_APPROVAL')}
                                  name={[field.name, 'position', 'name']}
                                  disabled
                                />
                              </Col>
                              <Col sm={{ span: 4, offset: 0 }}>
                                <FormInput
                                  disabled
                                  label={L('USER_APPROVAL')}
                                  name={[field.name, 'approvedUser', 'displayName']}
                                />
                              </Col>
                              <Col sm={{ span: 4, offset: 0 }}>
                                <FormInput disabled label={L('STATUS_APPROVAL')} name={[field.name, 'status', 'name']} />
                              </Col>
                              <Col sm={{ span: 4, offset: 0 }}>
                                <FormDatePicker
                                  dateTimeFormat={timeDateFormat}
                                  disabled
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
        <ApprovalOrRejectModal
          visible={this.state.isShowModalApprocal}
          typeModalAproval={this.state.typeModalAproval}
          onCancel={this.onCloseModal}
          onOke={(message, typeModalAproval) => this.handleApprovalOrReject(message, typeModalAproval)}
        />
      </WrapPageScroll>
    )
  }
}

export default withRouter(CardRequestFormDetail)
