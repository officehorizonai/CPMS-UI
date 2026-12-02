import { Form, Modal, Col, Row, Button, Tabs, Select, Table, Alert, Tag, Space, Divider } from 'antd'
import { isGrantedAny, L } from '../../../../lib/abpUtility'
import AppConsts, { appPermissions } from '../../../../lib/appconst'
import AppComponentBase from '../../../../components/AppComponentBase'
import { validateMessages } from '../../../../lib/validation'
import React from 'react'
import approvalWorkflowService from '@services/approvalWorkflow/approvalWorkflowService'
import { DeleteOutlined, PlusOutlined, ArrowRightOutlined } from '@ant-design/icons'
import companyService from '@services/project/companyService'
import flowOperator2ObjectService from '@services/approvalWorkflow/flowOperator2ObjectService'
import { debounce } from 'lodash'
import FlowApprovalOfficeStore from '@stores/approvalWorkflow/flowApprovalOffice/flowApprovalOfficeStore'
import { filterOptions, notifyError } from '@lib/helper'
import '../../style.less'

const { positionTypeEnum, } = AppConsts

const tabKeys = {
  tabOperator: 'TAB_OPERATOR',
  tabCompany: 'TAB_COMPANY'
}

interface IBuildingFormProps {
  FlowApprovalOfficeStore: FlowApprovalOfficeStore
  idDetail: number | undefined
  visible: boolean
  onCancel: () => void
}

interface IState {
  tabActiveKey: string
  listPositionOperator: any[]
  listCompany: any[]
  listPositionCompny: any[]
  isShowUpdateCompany: boolean
  idCompany: string | null
  filters: { isActive: string }
  listCompanyConfig: any[]
  isWarningNull: boolean
  isBlockTabCompany: boolean
}

class FlowTenant2OperatorModal extends AppComponentBase<IBuildingFormProps, IState> {
  formOperatorConfig: React.RefObject<any> = React.createRef()
  formCompanyConfig: React.RefObject<any> = React.createRef()

  state: IState = {
    tabActiveKey: tabKeys.tabOperator,
    listPositionOperator: [],
    listCompany: [],
    listPositionCompny: [],
    isShowUpdateCompany: false,
    idCompany: null,
    filters: { isActive: 'true' },
    listCompanyConfig: [],
    isWarningNull: false,
    isBlockTabCompany: false
  }

  componentDidUpdate = async (prevProps: Readonly<IBuildingFormProps>) => {
    if (!prevProps.visible && this.props.visible) {
      this.getListPositionOperator('')
      this.getListCompany()
      if (this.props.idDetail) {
        this.setState({ tabActiveKey: tabKeys.tabOperator })
        this.getDetail(this.props.idDetail)
      } else {
        this.formOperatorConfig.current?.resetFields()
      }
    }
  }

  getDetail = async (idDetail: number) => {
    await this.props.FlowApprovalOfficeStore.get(idDetail)
    const { editoprator2Object } = this.props.FlowApprovalOfficeStore
    const companyId = editoprator2Object?.tenant?.companyId

    this.setState({ isBlockTabCompany: editoprator2Object.operators.length < 1 })

    if (companyId) {
      this.getListPositionCompany(companyId, false)
    }

    this.formOperatorConfig.current?.setFieldsValue(editoprator2Object)
  }

  getListPositionOperator = debounce(async (keyword: string) => {
    const result = await approvalWorkflowService.getAll({
      typeId: positionTypeEnum.Operator,
      skipCount: 0,
      maxResultCount: 20,
      isActive: true,
      keyword
    })
    this.setState({ listPositionOperator: result.items })
  }, 300)

  getListPositionCompany = async (companyId: string, clear: boolean) => {
    const result = await approvalWorkflowService.getAll({
      companyId,
      skipCount: 0,
      isActive: true,
      maxResultCount: 50
    })
    this.setState({ listPositionCompny: result.items })
    if (clear) {
      this.formCompanyConfig.current?.setFieldValue(['tenant', 'approvers'], [])
    }
  }

  getListCompany = async () => {
    // R35: chỉ công ty có HĐ thuê đang hiệu lực trong dự án
    const result = await companyService.getListCompany({ onlyHasLeaseAgreementInProject: true })
    this.setState({ listCompany: result })
  }

  changeTab = (tabKey: string) => {
    if (tabKey === tabKeys.tabCompany) {
      this.getCompanyPositionLever(this.props.idDetail!)
    }
    this.setState({ tabActiveKey: tabKey, isShowUpdateCompany: false })
  }

  gotoDetail = async (id?: string) => {
    this.setState({ isShowUpdateCompany: true })
    if (id) {
      this.getListPositionCompany(id, false)
      await this.props.FlowApprovalOfficeStore.getDetailRequestConfigTenant({
        companyId: id,
        requestConfigId: this.props.idDetail
      })
      const dataFrom = {
        tenant: {
          companyId: id,
          approvers:
            this.props.FlowApprovalOfficeStore.companyConfig?.positions?.map((item: any) => ({
              positionId: item?.id,
              step: item?.step
            })) ?? []
        }
      }
      this.formCompanyConfig.current?.setFieldsValue(dataFrom)
    }
  }

  onCloseDetail = () => {
    this.formCompanyConfig.current?.resetFields()
    this.setState({ isShowUpdateCompany: false })
  }

  checkAddRow = (addFn: () => void) => {
    addFn()
    this.setState({ isWarningNull: false })
  }

  onNextStep = () => {
    this.formOperatorConfig.current?.validateFields().then((values: any) => {
      if (!values.operators || values.operators.length < 1) {
        this.setState({ isWarningNull: true })
      } else {
        this.setState({ isWarningNull: false, tabActiveKey: tabKeys.tabCompany })
        this.getCompanyPositionLever(this.props.idDetail!)
      }
    })
  }

  onSaveConfig = async () => {
    const configOperator = await this.onSaveOperator()
    await this.onSaveCompany(configOperator)
  }

  onSaveOperator = async () => {
    const configOperator = await this.formOperatorConfig.current?.validateFields()
    await this.props.FlowApprovalOfficeStore.updateSimpleRequestConfig({
      id: this.props.idDetail,
      operators: configOperator.operators?.map((item: any, index: number) => ({
        positionId: item?.positionId,
        step: index + 1
      }))
    })
    return configOperator
  }

  onSaveCompany = async (configOperator: any) => {
    const configCompany = await this.formCompanyConfig.current?.validateFields()

    if (this.props.idDetail) {
      await this.props.FlowApprovalOfficeStore.update({
        id: this.props.idDetail,
        tenant: {
          companyId: configCompany?.tenant?.companyId,
          approvers: configCompany?.tenant?.approvers.map((item: any, index: number) => ({
            positionId: item?.positionId,
            step: index + 1
          }))
        },
        operators: configOperator.operators?.map((item: any, index: number) => ({
          positionId: item?.positionId,
          step: configCompany?.tenant?.approvers.length + index + 1
        }))
      }).then(() => {
        this.setState({ isShowUpdateCompany: false })
        this.getCompanyPositionLever(this.props.idDetail!)
      })
    } else {
      notifyError(L('ERROR'), L('ENTITY_NOT_FOUND'))
    }

    this.setState({ isShowUpdateCompany: false })
  }

  getCompanyPositionLever = async (idRequestType: number) => {
    const result = await flowOperator2ObjectService.getAllRequestConfigCompany({
      ...this.state.filters,
      requestConfigId: idRequestType
    })
    this.setState({ listCompanyConfig: result })
  }

  render() {
    const { visible, onCancel, idDetail } = this.props
    const { tabActiveKey, isShowUpdateCompany, isWarningNull } = this.state
    const canEdit = !idDetail || isGrantedAny(appPermissions.building.update)

    const tableColumns = [
      {
        title: L('FLOW_APPROVAL_COMPANY'),
        dataIndex: 'company',
        key: 'company',

        width: 200,
        render: (company: any, item: any) => (
          <a
            role="button"
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => e.key === 'Enter' && this.gotoDetail(item?.companyId)}
            onClick={() => this.gotoDetail(item?.companyId)}>
            {company?.companyName}
          </a>
        )
      },
      {
        title: L('FLOW_APPROVAL_LEVER_APPROVAL'),
        dataIndex: 'positions',
        key: 'positions',

        width: 350,
        render: (positions: any[]) => (
          <Space size={4} wrap>
            {positions.map((item: any) => (
              <Tag key={item?.id} className="flow-position-tag">
                {item?.name}
              </Tag>
            ))}
          </Space>
        )
      }
    ]

    const renderFooter = () => {
      if (tabActiveKey === tabKeys.tabOperator) {
        return (
          <Space>
            <Button onClick={onCancel}>{L('BTN_CANCEL')}</Button>
            <Button
              type="primary"
              icon={<ArrowRightOutlined />}
              disabled={!canEdit}
              loading={this.props.FlowApprovalOfficeStore.isLoading}
              onClick={this.onNextStep}>
              {L('BTN_NEXT_STEP')}
            </Button>
          </Space>
        )
      }
      if (tabActiveKey === tabKeys.tabCompany && isShowUpdateCompany) {
        return (
          <Space>
            <Button onClick={this.onCloseDetail}>{L('BTN_CANCEL')}</Button>
            <Button
              type="primary"
              disabled={!canEdit}
              loading={this.props.FlowApprovalOfficeStore.isLoading}
              onClick={this.onSaveConfig}>
              {L('BTN_SAVE_COMPANY')}
            </Button>
          </Space>
        )
      }
      return null
    }

    /* ── Reusable approval row list ── */
    const renderApprovalList = (
      formListName: string | string[],
      positionList: any[],
      tagColor: string,
      onSearch?: (kw: string) => void
    ) => (
      <Form.List name={formListName}>
        {(fields, { add, remove }) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {fields.map((field, index) => (
              <div key={field.key} className="flow-approval-row">
                <Form.Item name={[field.name, 'step']} initialValue={index + 1} noStyle>
                  <input type="hidden" aria-hidden="true" />
                </Form.Item>

                <div className="flow-approval-row__level">
                  <Tag color={tagColor}>
                    {L('LEVER_APPROVAL')} {index + 1}
                  </Tag>
                </div>

                <Form.Item
                  className="flow-approval-row__field"
                  label={L('POSITION_APPROVAL')}
                  name={[field.name, 'positionId']}
                  rules={[{ required: true }]}>
                  <Select
                    allowClear
                    showSearch={!!onSearch}
                    filterOption={false}
                    onSearch={onSearch}
                    placeholder={L('POSITION_APPROVAL')}
                    aria-label={`${L('POSITION_APPROVAL')} ${index + 1}`}>
                    {positionList.map((item: any) => (
                      <Select.Option key={item?.id} value={item?.id}>
                        {item?.name}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>

                <Button
                  className="flow-approval-row__remove"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => remove(index)}
                  aria-label={`${L('REMOVE')} ${L('LEVER_APPROVAL')} ${index + 1}`}
                />
              </div>
            ))}

            <Divider dashed style={{ margin: '4px 0' }} />

            <Button
              className="flow-add-btn"
              type="dashed"
              icon={<PlusOutlined />}
              onClick={() => (formListName === 'operators' ? this.checkAddRow(add) : add())}>
              {L('BTN_ADD_RESIDENT')}
            </Button>
          </div>
        )}
      </Form.List>
    )

    return (
      <Modal
        width="70%"
        style={{ maxWidth: 960 }}
        open={visible}
        onCancel={onCancel}
        destroyOnClose
        title={
          <div >
            {this.props.FlowApprovalOfficeStore.editoprator2Object?.name}
          </div>
        }
        footer={renderFooter()}
        okButtonProps={{
          className: !isGrantedAny(appPermissions.building.create, appPermissions.building.update) ? 'd-none' : ''
        }}>

        {/* Step indicator */}
        <div className="flow-step-bar" aria-label={L('STEP_INDICATOR')}>
          <Tag color={tabActiveKey === tabKeys.tabOperator ? 'blue' : 'default'}>
            1 · {L(tabKeys.tabOperator)}
          </Tag>
          <ArrowRightOutlined className="flow-step-arrow" aria-hidden="true" />
          <Tag color={tabActiveKey === tabKeys.tabCompany ? 'blue' : 'default'}>
            2 · {L(tabKeys.tabCompany)}
          </Tag>
        </div>

        <Tabs
          activeKey={tabActiveKey}
          onTabClick={this.changeTab}
          type="card"
          items={[
            {
              key: tabKeys.tabOperator,
              label: `1. ${L(tabKeys.tabOperator)}`,
              children: (
                <Form
                  ref={this.formOperatorConfig}
                  layout="vertical"
                  validateMessages={validateMessages}
                  size="middle"
                  className="flow-tab-content">
                  <div className="flow-section-title">
                    {L('REQUEST_CONFIG')}
                    {isWarningNull && (
                      <Alert
                        role="alert"
                        type="error"
                        showIcon
                        message={L('REQUEST_CONFIG_NOT_NULL')}
                        style={{ marginTop: 8, borderRadius: 6 }}
                      />
                    )}
                  </div>
                  {renderApprovalList('operators', this.state.listPositionOperator, 'blue', this.getListPositionOperator)}
                </Form>
              )
            },
            {
              key: tabKeys.tabCompany,
              label: `2. ${L(tabKeys.tabCompany)}`,
              disabled: tabActiveKey === tabKeys.tabOperator,
              children: isShowUpdateCompany ? (
                <Form
                  ref={this.formCompanyConfig}
                  layout="vertical"
                  validateMessages={validateMessages}
                  size="middle"
                  className="flow-tab-content">
                  <Row gutter={[16, 0]}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        label={L('POSITION_COMPANY')}
                        name={['tenant', 'companyId']}
                        rules={[{ required: true }]}>
                        <Select
                          onChange={(id: string) => this.getListPositionCompany(id, true)}
                          allowClear
                          showSearch
                          filterOption={filterOptions}
                          placeholder={L('POSITION_COMPANY')}>
                          {this.state.listCompany.map((item: any) => (
                            <Select.Option key={item?.id} value={item?.id}>
                              {item?.companyName}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>

                  <Divider style={{ margin: '4px 0 16px' }} />

                  <div className="flow-section-title">{L('REQUEST_CONFIG')}</div>

                  {renderApprovalList(['tenant', 'approvers'], this.state.listPositionCompny, 'green')}
                </Form>
              ) : (
                <div className="flow-tab-content">
                  <div className="flow-company-toolbar">
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => this.gotoDetail(undefined)}>
                      {L('BTN_CREATE_FLOW_APPROVAL_COMPANY')}
                    </Button>
                  </div>
                  <Table
                    size="middle"
                    className="custom-ant-table custom-ant-row"
                    rowKey={(record) => record.id}
                    columns={tableColumns}
                    pagination={false}
                    loading={this.props.FlowApprovalOfficeStore.isLoading}
                    dataSource={this.state.listCompanyConfig}
                    scroll={{ y: 500, scrollToFirstRowOnChange: true }}
                  />
                </div>
              )
            }
          ]}
        />
      </Modal>
    )
  }
}

export default FlowTenant2OperatorModal
