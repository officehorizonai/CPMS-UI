import { Form, Modal, Button, Tabs, Select, Alert, Tag, Space, Divider } from 'antd'
import { isGrantedAny, L } from '../../../../lib/abpUtility'
import AppConsts, { appPermissions } from '../../../../lib/appconst'
import AppComponentBase from '../../../../components/AppComponentBase'
import { validateMessages } from '../../../../lib/validation'
import React from 'react'
import approvalWorkflowService from '@services/approvalWorkflow/approvalWorkflowService'
import { DeleteOutlined, PlusOutlined, ArrowRightOutlined } from '@ant-design/icons'
import flowOperator2ObjectService from '@services/approvalWorkflow/flowOperator2ObjectService'
import { debounce } from 'lodash'
import FlowApprovalOfficeStore from '@stores/approvalWorkflow/flowApprovalOffice/flowApprovalOfficeStore'
import { notifyError } from '@lib/helper'
import '../../style.less'


const { positionTypeEnum, } = AppConsts

const tabKeys = {
  tabOperator: 'TAB_OPERATOR',
  tabDeveloper: 'TAB_DEVELOPER'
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
  listDeveloper: any[]
  listPositionCompny: any[]
  listDeveloperConfig: any[]
  filters: { isActive: string }
  isWarningNull: boolean
}

class FlowOperator2DeveloperModal extends AppComponentBase<IBuildingFormProps, IState> {
  formOperatorConfig: React.RefObject<any> = React.createRef()
  formDeveloperConfig: React.RefObject<any> = React.createRef()

  state: IState = {
    tabActiveKey: tabKeys.tabOperator,
    listPositionOperator: [],
    listDeveloper: [],
    listPositionCompny: [],
    listDeveloperConfig: [],
    filters: { isActive: 'true' },
    isWarningNull: false
  }

  componentDidUpdate = async (prevProps: Readonly<IBuildingFormProps>) => {
    if (!prevProps.visible && this.props.visible) {
      this.getListPositionOperator('')
      this.getListPositionDeveloper('')
      if (this.props.idDetail) {
        this.setState({ tabActiveKey: tabKeys.tabOperator })
        this.getDetail(this.props.idDetail)
      } else {
        this.formOperatorConfig.current?.resetFields()
        this.formDeveloperConfig.current?.resetFields()
      }
    }
  }

  getDetail = async (idDetail: number) => {
    await this.props.FlowApprovalOfficeStore.get(idDetail)
    const { editoprator2Object } = this.props.FlowApprovalOfficeStore

    if (editoprator2Object?.developers?.length > 0) {
      this.loadDeveloperFields(false)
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

  /** Load vị trí developer vào formDeveloperConfig */
  loadDeveloperFields = async (clear: boolean) => {
    const result = await approvalWorkflowService.getAll({
      skipCount: 0,
      isActive: true,
      maxResultCount: 50
    })
    this.setState({ listPositionCompny: result.items })

    if (clear) {
      this.formDeveloperConfig.current?.setFieldValue('developers', [])
    } else {
      this.formDeveloperConfig.current?.setFieldValue(
        'developers',
        this.props.FlowApprovalOfficeStore.editoprator2Object?.developers
      )
    }
  }

  getListPositionDeveloper = async (keyword: string) => {
    const result = await approvalWorkflowService.getAll({
      typeId: positionTypeEnum.Developer,
      skipCount: 0,
      maxResultCount: 20,
      isActive: true,
      keyword
    })
    this.setState({ listDeveloper: result.items })
  }

  changeTab = (tabKey: string) => {
    if (tabKey === tabKeys.tabDeveloper) {
      this.getDeveloperPositionLever(this.props.idDetail!)
    }
    this.setState({ tabActiveKey: tabKey })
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
        this.setState({ isWarningNull: false, tabActiveKey: tabKeys.tabDeveloper })
        this.getDeveloperPositionLever(this.props.idDetail!)
      }
    })
  }

  onSaveConfig = async () => {
    const configOperator = await this.onSaveOperator()
    await this.onSaveDeveloper(configOperator)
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

  onSaveDeveloper = async (configOperator: any) => {
    const configDeveloper = await this.formDeveloperConfig.current?.validateFields()

    if (this.props.idDetail) {
      await this.props.FlowApprovalOfficeStore.update({
        id: this.props.idDetail,
        operators: configOperator.operators?.map((item: any, index: number) => ({
          positionId: item?.positionId,
          step: index + 1
        })),
        developers: configDeveloper?.developers?.map((item: any, index: number) => ({
          positionId: item?.positionId,
          step: configOperator.operators?.length + 1 + index
        }))
      }).then(() => {
        this.getDeveloperPositionLever(this.props.idDetail!)
      })
    } else {
      notifyError(L('ERROR'), L('ENTITY_NOT_FOUND'))
    }
  }

  getDeveloperPositionLever = async (idRequestType: number) => {
    const result = await flowOperator2ObjectService.getAllRequestConfigDeveloper({
      ...this.state.filters,
      requestConfigId: idRequestType
    })
    this.setState({ listDeveloperConfig: result })
    this.formDeveloperConfig.current?.setFieldValue(
      'developers',
      this.props.FlowApprovalOfficeStore.editoprator2Object?.developers
    )
  }

  render() {
    const { visible, onCancel, idDetail } = this.props
    const { tabActiveKey, isWarningNull } = this.state
    const canEdit = !idDetail || isGrantedAny(appPermissions.building.update)

    /* ── Footer ── */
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
      return (
        <Space>
          <Button onClick={onCancel}>{L('BTN_CANCEL')}</Button>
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
        title=
        {this.props.FlowApprovalOfficeStore.editoprator2Object?.name}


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
          <Tag color={tabActiveKey === tabKeys.tabDeveloper ? 'blue' : 'default'}>
            2 · {L(tabKeys.tabDeveloper)}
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
              key: tabKeys.tabDeveloper,
              label: `2. ${L(tabKeys.tabDeveloper)}`,
              disabled: tabActiveKey === tabKeys.tabOperator,
              children: (
                <Form
                  ref={this.formDeveloperConfig}
                  layout="vertical"
                  validateMessages={validateMessages}
                  size="middle"
                  className="flow-tab-content">
                  <div className="flow-section-title">{L('REQUEST_CONFIG')}</div>
                  {renderApprovalList('developers', this.state.listDeveloper, 'purple')}
                </Form>
              )
            }
          ]}
        />
      </Modal>
    )
  }
}

export default FlowOperator2DeveloperModal
