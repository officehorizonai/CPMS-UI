import React from 'react'

import { Col, Form, Row, Select, Card, Tabs, Modal, Button, Switch } from 'antd'
import { isGranted, isGrantedAny, L, LNotification } from '../../../../lib/abpUtility'
import { validateMessages } from '../../../../lib/validation'
import rules from './validation'
import AppConsts, { appPermissions, moduleIds, fileTypeGroup, workflowEvent } from '../../../../lib/appconst'
import { inject, observer } from 'mobx-react'
import Stores from '../../../../stores/storeIdentifier'
import FeedbackStore from '../../../../stores/communication/feedbackStore'
import WrapPageScroll from '../../../../components/WrapPageScroll'
import AppComponentBase from '../../../../components/AppComponentBase'
import ProjectStore from '../../../../stores/project/projectStore'
import WorkflowFormBuilder from '../../../workflow/formBuilder'
import WorkflowStore from '../../../../stores/workflow/workflowStore'
import { portalLayouts } from '../../../../components/Layout/Router/router.config'
import FileStore from '../../../../stores/common/fileStore'
import AuditLog from '../../../../components/AuditLog'
import AuditLogStore from '../../../../stores/common/auditLogStore'
import CommentStore from '../../../../stores/common/commentStore'
import SessionStore from '../../../../stores/sessionStore'
import CommentList, { ASCENDING_COMMENT_PAGE_SIZE } from '../../../../components/CommentList'
import withRouter from '@components/Layout/Router/withRouter'
import FileUploadWrapV2 from '@components/FileUploadV2'
import TextArea from 'antd/es/input/TextArea'
import NoRole from '@components/ComponentNoRole'
import dayjs from 'dayjs'
import companyService from '@services/project/companyService'
import { filterOptions } from '@lib/helper'
import FeedbackCommentModal from './FeedbackCommentModal'
// import { toJS } from 'mobx'

const { formVerticalLayout, typeAccount } = AppConsts
const { confirm } = Modal
const { Option } = Select
const { TabPane } = Tabs
const tabKeys = {
  tabInfo: 'FEEDBACK_TAB_INFO',
  tabComment: 'FEEDBACK_TAB_COMMENTS',
  tabCommentPrivate: 'FEEDBACK_TAB_COMMENTS_PRIVATE',
  tabAuditLog: 'FEEDBACK_TAB_AUDIT_LOG'
}

const feedbackCommentAction = {
  cancel: 'cancel',
  complete: 'complete'
}

export interface IFeedbackFormProps {
  navigate: any
  params: any
  feedbackStore: FeedbackStore
  workflowStore: WorkflowStore
  projectStore: ProjectStore
  fileStore: FileStore
  auditLogStore: AuditLogStore
  commentStore: CommentStore
  sessionStore: SessionStore
}

@inject(
  Stores.FeedbackStore,
  Stores.WorkflowStore,
  Stores.UserStore,
  Stores.ProjectStore,
  Stores.UnitStore,
  Stores.FileStore,
  Stores.AuditLogStore,
  Stores.CommentStore,
  Stores.SessionStore
)
@observer
class FeedbackDetail extends AppComponentBase<IFeedbackFormProps> {
  state = {
    isDirty: false,
    tabActiveKey: tabKeys.tabInfo,
    files: [] as any,
    filesAfter: [] as any,
    idDocument: undefined,
    listCompany: [] as any,
    commentModalVisible: false,
    commentModalAction: undefined as string | undefined
  }
  formRef: any = React.createRef()

  isStaff =
    this.props.sessionStore.userAccountType === typeAccount.Develop ||
    this.props.sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  async componentDidMount() {
    isGranted(appPermissions.feedback.detail) &&
      (await Promise.all([
        // this.findUnitResidents(''),
        this.getDetail(this.props.params?.id)
      ]))
    isGranted(appPermissions.feedback.detail) && this.initDefault()
  }

  initDefault = async () => {
    // const { editFeedback } = this.props.feedbackStore

    this.getListCompanies()
  }
  getListCompanies = async () => {
    // R44: BQL tạo góp ý cho khách thuê → chỉ công ty có HĐ thuê đang hiệu lực trong dự án.
    const list = await companyService.getListCompany({ onlyHasLeaseAgreementInProject: true })
    // Góp ý cũ có thể thuộc công ty đã hết HĐ: giữ công ty đó trong danh sách để ô chọn (đang khóa) hiện đúng tên.
    const editFeedback: any = this.props.feedbackStore.editFeedback
    if (editFeedback?.companyId && !list.some((item) => item.id === editFeedback.companyId)) {
      list.push({
        id: editFeedback.companyId,
        companyName: editFeedback.companyName ?? editFeedback.company?.companyName ?? editFeedback.companyId
      })
    }
    this.setState({ listCompany: list })
  }

  getDetail = async (id?) => {
    if (this.isStaff) {
      // Init properties & custom field for workflow first
      const initWorkflow = await this.props.workflowStore.getWorkflowFields(moduleIds.feedback)
      if (!id) {
        await this.props.feedbackStore.createFeedback(initWorkflow.customFields)
      } else {
        await this.props.feedbackStore.get(id)
        this.setState({
          idDocument: this.props.feedbackStore.editFeedback?.workflow?.uniqueId
        })
      }

      this.initWorkflow(null, null, () => {
        this.formRef.current?.setFieldsValue({
          ...this.props.feedbackStore.editFeedback,
          solution: this.props.feedbackStore.editFeedback.workflow.solution
        })
      })
    }
    //flow khach thue
    else {
      if (!id) {
        this.formRef.current?.resetFields()
      } else {
        await this.props.feedbackStore.GetResident(id)
        this.setState({
          idDocument: this.props.feedbackStore.editFeedback?.workflow?.uniqueId
        })
        this.formRef.current?.setFieldsValue({
          ...this.props.feedbackStore.editFeedback,
          description: this.props.feedbackStore.editFeedback?.workflow?.description
        })
      }
    }
  }

  initWorkflow = (event, value, cb?) => {
    if (this.props.params?.id || this.props.feedbackStore.editFeedback?.workflow?.id) {
      if (cb) {
        return cb()
      }
      return
    }

    if (event === workflowEvent.init) {
      console.log(this.props.workflowStore.wfStatus)
      const defaultStatus = (this.props.workflowStore.wfStatus || []).find((item) => item.isDefault)
      const defaultRole = (this.props.workflowStore.wfRoles || []).find((item) => item.isDefault)
      const defaultPriority = (this.props.workflowStore.wfPriorities || []).find((item) => item.isDefault)

      if (this.props.feedbackStore.editFeedback?.workflow) {
        this.props.feedbackStore.editFeedback.workflow.statusId = defaultStatus?.id
        this.props.feedbackStore.editFeedback.workflow.roleId = defaultRole?.id
        this.props.feedbackStore.editFeedback.workflow.priorityId = defaultPriority?.id
        this.props.feedbackStore.editFeedback.workflow.startDate = dayjs()
      }

      if (cb) {
        return cb()
      }
      this.formRef.current.setFieldsValue({
        ...this.props.feedbackStore.editFeedback
      })
    }
  }

  findProjects = async (keyword) => {
    await this.props.projectStore.filterOptions({ keyword })
  }

  // findUnitResidents = async (keyword) => {
  //   await this.props.projectStore.filterUnitUserOptions({ keyword })
  // }

  // updateUnitResident = async (value) => {
  //   const { unitUserOptions } = this.props.projectStore
  //   const form = this.formRef.current

  //   if (!unitUserOptions || !unitUserOptions.length) {
  //     return
  //   }
  //   const resident = unitUserOptions.find((item) => item.optionValue === value)
  //   form.setFieldsValue({
  //     unitId: resident?.unitId,
  //     userId: resident?.userId,
  //     fullUnitCode: resident?.fullUnitCode
  //   })
  // }

  onRemoveFile = (file) => {
    const index = this.state.files.indexOf(file)
    const newFileList = [...this.state.files]
    newFileList.splice(index, 1)
    this.setState({ files: newFileList })
  }

  beforeUploadFile = (file) => {
    this.setState({ files: [...this.state.files, file] })
    return false
  }
  onRemoveFileAfter = (file) => {
    const index = this.state.filesAfter.indexOf(file)
    const newFileList = [...this.state.filesAfter]
    newFileList.splice(index, 1)
    this.setState({ filesAfter: newFileList })
  }

  beforeUploadFileAfter = (file) => {
    this.setState({ filesAfter: [...this.state.filesAfter, file] })
    return false
  }
  onSave = () => {
    const form = this.formRef.current

    form.validateFields().then(async (values: any) => {
      if (this.isStaff) {
        values.workflow.solution = values.solution
        if (this.props.feedbackStore.editFeedback?.id) {
          if (values.workflow.estimatedHours === null) values.workflow.estimatedHours = 0

          await this.props.feedbackStore.update(
            {
              ...this.props.feedbackStore.editFeedback,
              ...values
            },
            this.state.files,
            this.state.filesAfter
          )
        } else {
          if (values.workflow.estimatedHours === null) values.workflow.estimatedHours = 0
          await this.props.feedbackStore.create(values, this.state.files)
        }
      }
      // flow cho khách thuê
      else {
        await this.props.feedbackStore.createResident(values, this.state.files)
      }

      this.props.navigate({
        pathname: portalLayouts.communicationFeedback.path
      })
    })
  }

  onCancelFeedback = () => {
    this.setState({ commentModalVisible: true, commentModalAction: feedbackCommentAction.cancel })
  }

  onCompleteFeedback = () => {
    this.setState({ commentModalVisible: true, commentModalAction: feedbackCommentAction.complete })
  }

  closeCommentModal = () => {
    this.setState({ commentModalVisible: false, commentModalAction: undefined })
  }

  onSubmitFeedbackComment = async (comment: string) => {
    const body = {
      id: this.props.feedbackStore.editFeedback?.id,
      comment,
      creationTime: dayjs().toJSON()
    }

    if (this.state.commentModalAction === feedbackCommentAction.cancel) {
      await this.props.feedbackStore.CancelResident(body)
    } else {
      await this.props.feedbackStore.CompletedResident(body)
    }

    this.closeCommentModal()
    await this.getDetail(this.props.params?.id)
  }

  onCancel = () => {
    if (this.state.isDirty) {
      confirm({
        title: LNotification('ARE_YOU_SURE'),
        okText: L('BTN_YES'),
        cancelText: L('BTN_NO'),
        onOk: () => {
          this.props.navigate({
            pathname: portalLayouts.communicationFeedback.path,
            search: 'keep-filter'
          })
        }
      })
      return
    }
    this.props.navigate({
      pathname: portalLayouts.communicationFeedback.path,
      search: 'keep-filter'
    })
  }

  changeTab = (tabKey) => {
    this.setState({ tabActiveKey: tabKey })
    if (tabKey === tabKeys.tabComment || tabKey === tabKeys.tabCommentPrivate) {
      const params = {
        conversationUniqueId: this.props.feedbackStore.editFeedback?.workflow?.uniqueId,
        moduleId: moduleIds.feedback,
        maxResultCount: ASCENDING_COMMENT_PAGE_SIZE,
        skipCount: 0,
        isIncludeFile: true,
        isPrivate: tabKey === tabKeys.tabCommentPrivate,
        // R20: lịch sử chat từ trên xuống (cũ -> mới), trang 1 = tin cũ nhất
        IsAscending: true
      }
      this.props.commentStore.getAll(params)
    }
  }

  renderFeedbackId = () => {
    if (!this.props.feedbackStore.editFeedback?.id) {
      return ''
    }
    return (
      <b>
        {this.L('FEEDBACK_ID')}: {this.props.feedbackStore.editFeedback.id}
      </b>
    )
  }

  renderActions = (isLoading?) => {
    const { tabActiveKey } = this.state
    return (
      <Row>
        <Col sm={{ span: 24, offset: 0 }}>
          <Button className="mr-1" onClick={this.onCancel} shape="round">
            {L('BTN_CANCEL')}
          </Button>
          {(this.isStaff || (!this.isStaff && !this.props.params?.id)) &&
            tabActiveKey === tabKeys.tabInfo &&
            isGrantedAny(appPermissions.feedback.create, appPermissions.feedback.update) && (
              <Button
                type="primary"
                disabled={this.props.feedbackStore.editFeedback?.id && !isGrantedAny(appPermissions.feedback.update)}
                onClick={this.onSave}
                loading={isLoading}
                shape="round">
                {L('BTN_SAVE')}
              </Button>
            )}

          {!this.isStaff &&
            this.props.params?.id &&
            (!this.props.feedbackStore.editFeedback?.workflow?.status?.isCancelled ||
              !this.props.feedbackStore.editFeedback?.workflow?.status?.isIssueClosed) &&
            isGrantedAny(appPermissions.feedback.update) && (
              <Button
                disabled={this.props.feedbackStore.editFeedback?.id && !isGrantedAny(appPermissions.feedback.update)}
                onClick={this.onCancelFeedback}
                loading={isLoading}
                shape="round"
                className="button-reject mr-1">
                {L('BTN_CANCEL_FEEDBACK')}
              </Button>
            )}
          {!this.isStaff &&
            this.props.params?.id &&
            isGrantedAny(appPermissions.feedback.update) &&
            (!this.props.feedbackStore.editFeedback?.workflow?.status?.isCancelled ||
              !this.props.feedbackStore.editFeedback?.workflow?.status?.isIssueClosed) && (
              <Button
                className="button-approval"
                disabled={this.props.feedbackStore.editFeedback?.id && !isGrantedAny(appPermissions.feedback.update)}
                onClick={this.onCompleteFeedback}
                loading={isLoading}
                shape="round">
                {L('BTN_COMPLETE_FEEDBACK')}
              </Button>
            )}
        </Col>
      </Row>
    )
  }

  render() {
    const {
      feedbackStore: { editFeedback, isLoading }
    } = this.props
    return isGranted(appPermissions.feedback.detail) ? (
      <>
        <WrapPageScroll renderActions={() => this.renderActions(isLoading)}>
          <Tabs
            type="card"
            activeKey={this.state.tabActiveKey}
            onTabClick={this.changeTab}
            tabBarExtraContent={this.renderFeedbackId()}>
            <TabPane tab={L(tabKeys.tabInfo)} key={tabKeys.tabInfo}>
              <Card bordered={false} id="feedback-detail">
                <Form
                  ref={this.formRef}
                  layout={'vertical'}
                  onFinish={this.onSave}
                  onAbort={this.onCancel}
                  onValuesChange={() => this.setState({ isDirty: true })}
                  validateMessages={validateMessages}
                  size="middle">
                  <Row gutter={[16, 0]}>
                    {this.isStaff && (
                      <Col sm={{ span: 8, offset: 0 }}>
                        <Form.Item
                          label={L('FEEDBACK_RESIDENT')}
                          {...formVerticalLayout}
                          name="companyId"
                          rules={rules.companyId}>
                          <Select
                            showSearch
                            allowClear
                            filterOption={filterOptions}
                            className="full-width"
                            disabled={this.formRef.current?.getFieldValue('id')}>
                            {(this.state.listCompany || []).map((option, index) => {
                              return (
                                <Option key={index} value={option.id}>
                                  {option?.companyName}
                                  {/* <div className="text-muted small" style={{ display: 'flex' }}>
                                <span className="mr-2 text-truncate" style={{ flex: 1 }}>
                                  <UserOutlined className="mr-1" />
                                  {option?.contactName}
                                </span>
                                <span className={'text-truncate'} style={{ flex: 1 }}>
                                  <PhoneOutlined className="mr-1" />
                                  {option?.contactPhone}
                                </span>
                              </div> */}
                                </Option>
                              )
                            })}
                          </Select>
                        </Form.Item>
                        {/* <Form.Item name="userId" rules={rules.userId} className="d-none">
                      <Input />
                    </Form.Item> */}
                      </Col>
                    )}
                    {/* <Col sm={{ span: 8, offset: 0 }}>
                    <Form.Item
                      label={L('FEEDBACK_UNIT')}
                      {...formVerticalLayout}
                      name="fullUnitCode"
                      rules={rules.unitId}>
                      <Input disabled={true} />
                    </Form.Item>
                    <Form.Item name="unitId" rules={rules.unitId} className="d-none">
                      <Input />
                    </Form.Item>
                  </Col> */}
                    {this.isStaff && editFeedback && (
                      <Col sm={{ span: 24, offset: 0 }}>
                        <Form.Item name="workflow" className="full-width">
                          <WorkflowFormBuilder
                            workflowStore={this.props.workflowStore}
                            moduleId={moduleIds.feedback}
                            projectId={this.formRef.current?.getFieldValue('projectId')}
                            hiddenFields={['TrackerId', 'RoleId', 'AssignedIds']}
                            onChange={this.initWorkflow}
                          />
                        </Form.Item>
                      </Col>
                    )}
                    {/* {editFeedback.rating && (
                    <Col sm={{ span: 24, offset: 0 }}>
                      <Row>
                        <Col sm={{ span: 8, offset: 0 }}>
                          <Form.Item name={['rating', 'rate']} label={L('FEEDBACK_RATING')}>
                            <Rate disabled={true} />
                          </Form.Item>
                        </Col>
                        <Col sm={{ span: 16, offset: 0 }}>
                          <Form.Item
                            name={['rating', 'comment']}
                            label={L('FEEDBACK_RATING_COMMENT')}
                            {...formVerticalLayout}>
                            <Input disabled={true} />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Col>
                  )} */}
                    {!this.isStaff && (
                      <Col sm={{ span: 24, offset: 0 }}>
                        <Form.Item label={L('FEEDBACK_DESCRIPTION')} {...formVerticalLayout} name="description">
                          <TextArea
                            disabled={this.formRef.current?.getFieldValue('id')}
                            autoSize={{ minRows: 3, maxRows: 5 }}
                          />
                        </Form.Item>
                      </Col>
                    )}
                    {this.isStaff && editFeedback && (
                      <Col sm={{ span: 24, offset: 0 }}>
                        <Form.Item label={L('FEEDBACK_SOLUTION')} {...formVerticalLayout} name="solution">
                          <TextArea autoSize={{ minRows: 3, maxRows: 5 }} />
                        </Form.Item>
                      </Col>
                    )}
                    {this.isStaff && (
                      <Col sm={{ span: 8, offset: 0 }}>
                        <Form.Item
                          label={L('FEEDBACK_SHOW_TO_RESIDENT_APP')}
                          {...formVerticalLayout}
                          name="isShowToResident"
                          initialValue={false}
                          valuePropName="checked">
                          <Switch defaultChecked={false} />
                        </Form.Item>
                      </Col>
                    )}
                    <Col sm={{ span: 24, offset: 0 }}>
                      <label>{L('BEFORE_IMAGES')}</label>
                      <FileUploadWrapV2
                        multiple
                        parentId={this.state.idDocument}
                        fileStore={this.props.fileStore}
                        onRemoveFile={this.onRemoveFile}
                        beforeUploadFile={this.beforeUploadFile}
                        acceptedFileTypes={[
                          ...fileTypeGroup.images,
                          ...fileTypeGroup.documentNotExcel,
                          ...fileTypeGroup.videos
                        ]}
                        totalSize={50}
                        specialModuleName="FEEDBACK"
                        disabled={this.formRef.current?.getFieldValue('id')}
                      />
                    </Col>
                    {this.props.params?.id && (
                      <Col sm={{ span: 24, offset: 0 }}>
                        <label>{L('AFTER_IMAGES')}</label>
                        <FileUploadWrapV2
                          disabled={this.formRef.current?.getFieldValue('id')}
                          multiple
                          parentId={this.state.idDocument}
                          fileStore={this.props.fileStore}
                          onRemoveFile={this.onRemoveFileAfter}
                          beforeUploadFile={this.beforeUploadFileAfter}
                          acceptedFileTypes={[
                            ...fileTypeGroup.images,
                            ...fileTypeGroup.documentNotExcel,
                            ...fileTypeGroup.videos
                          ]}
                          maxSize={25}
                          totalSize={50}
                          specialModuleName="FEEDBACKAFTER"
                        />
                      </Col>
                    )}
                  </Row>
                </Form>
              </Card>
            </TabPane>
            {isGranted(appPermissions.communication.page) && (
              <TabPane
                tab={L(tabKeys.tabComment)}
                key={tabKeys.tabComment}
                disabled={!this.props.feedbackStore.editFeedback?.workflow?.uniqueId}>
                <CommentList
                  moduleId={moduleIds.feedback}
                  parentId={this.props.feedbackStore.editFeedback?.workflow?.uniqueId}
                  commentStore={this.props.commentStore}
                  sessionStore={this.props.sessionStore}
                  isPrivate={false}
                  isAscending
                />
              </TabPane>
            )}
            {this.isStaff && (
              <TabPane
                tab={L(tabKeys.tabCommentPrivate)}
                key={tabKeys.tabCommentPrivate}
                disabled={!this.props.feedbackStore.editFeedback?.workflow?.uniqueId}>
                <CommentList
                  moduleId={moduleIds.feedback}
                  parentId={this.props.feedbackStore.editFeedback?.workflow?.uniqueId}
                  commentStore={this.props.commentStore}
                  sessionStore={this.props.sessionStore}
                  isPrivate={true}
                  isAscending
                />
              </TabPane>
            )}
            {this.isStaff && (
              <TabPane
                tab={L(tabKeys.tabAuditLog)}
                key={tabKeys.tabAuditLog}
                disabled={!this.props.feedbackStore.editFeedback?.id}>
                <AuditLog
                  moduleId={moduleIds.feedback}
                  parentId={this.props.feedbackStore.editFeedback?.id}
                  auditLogStore={this.props.auditLogStore}
                />
              </TabPane>
            )}
          </Tabs>
        </WrapPageScroll>
        <FeedbackCommentModal
          visible={this.state.commentModalVisible}
          loading={isLoading}
          title={
            this.state.commentModalAction === feedbackCommentAction.cancel
              ? L('BTN_CANCEL_FEEDBACK')
              : L('BTN_COMPLETE_FEEDBACK')
          }
          onCancel={this.closeCommentModal}
          onSubmit={this.onSubmitFeedbackComment}
        />
      </>
    ) : (
      <NoRole />
    )
  }
}

export default withRouter(FeedbackDetail)
