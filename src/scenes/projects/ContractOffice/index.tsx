import { Col, Input, Modal, Row, Table, Dropdown, Menu, Switch, Select } from 'antd'
import { AppComponentListBase } from '../../../components/AppComponentBase'
import DataTable from '../../../components/DataTable'
import { L, LNotification, isGrantedAny } from '../../../lib/abpUtility'
import { inject, observer } from 'mobx-react'
import Stores from '../../../stores/storeIdentifier'
import { appPermissions } from '../../../lib/appconst'
import { portalLayouts } from '../../../components/Layout/Router/router.config'
import { EllipsisOutlined, BranchesOutlined } from '@ant-design/icons'
import NoRole from '@components/ComponentNoRole'
import ContractOfficeStore from '@stores/project/contractOfficeStore'
import SessionStore from '@stores/sessionStore'
import { debounce } from 'lodash'
import getColumns from './columns'
import withRouter from '@components/Layout/Router/withRouter'

type NewType = SessionStore

export interface IContractProps {
  navigate: any
  contractOfficeStore: ContractOfficeStore
  sessionStore: NewType
}

export interface IContractState {
  maxResultCount: number
  skipCount: number
  filters: any
}

const confirm = Modal.confirm
const Search = Input.Search

@inject(Stores.SessionStore, Stores.ContractOfficeStore)
@observer
class Contract extends AppComponentListBase<IContractProps, IContractState> {
  state = {
    maxResultCount: 10,
    skipCount: 0,
    listStatus: [],
    filters: {
      isActive: 'true',
      isCurrent: true
    }
  }

  get currentPage() {
    return Math.floor(this.state.skipCount / this.state.maxResultCount) + 1
  }

  async componentDidMount() {
    this.isGranted(appPermissions.LeaseAgreement.page) &&
      (await Promise.all([this.getAll(), this.props.contractOfficeStore.getListLAStatus('')]))
  }

  getAll = async () => {
    await this.props.contractOfficeStore.getAll({
      maxResultCount: this.state.maxResultCount,
      skipCount: this.state.skipCount,
      ...this.state.filters
    })
  }

  handleTableChange = (pagination: any) => {
    this.setState({ skipCount: (pagination.current - 1) * this.state.maxResultCount! }, async () => await this.getAll())
  }

  activateOrDeactivate = async (id: number, isActive) => {
    const self = this
    confirm({
      title: LNotification(isActive ? 'DO_YOU_WANT_TO_ACTIVATE_THIS_ITEM' : 'DO_YOU_WANT_TO_DEACTIVATE_THIS_ITEM'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        await self.props.contractOfficeStore.activateOrDeactivate(id, isActive)
        self.handleTableChange({ current: 1 })
      }
    })
  }

  updateSearch = debounce((name, value) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value } })
  }, 100)

  handleSearch = (name, value) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value }, skipCount: 0 }, async () => {
      await this.getAll()
    })
  }

  gotoDetail = (id?) => {
    const { navigate } = this.props
    id
      ? navigate(portalLayouts.officeCompanyContractDetail.path.replace(':id', id))
      : navigate(portalLayouts.officeContractCreate.path)
  }

  public render() {
    const { filters } = this.state
    const columns = getColumns({
      title: L('CONTRACT_NUMBER'),
      dataIndex: 'referenceNumber',
      key: 'referenceNumber',
      ellipsis: false,
      width: 200,
      render: (referenceNumber: string, item: any) => (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="text-link-to-detail" style={{ flex: 1, minWidth: 0 }}>

            <a
              onClick={() => this.isGranted(appPermissions.LeaseAgreement.detail) && this.gotoDetail(item.id)}
              className="link-text-table ">
              <span title={referenceNumber ?? '--'} className={item?.isCurrent ? 'fw-bold text-truncate-2' : 'fw-bold text-muted text-truncate-3'}>    {item.parentId && (
                <BranchesOutlined
                  title={`${L('REF_FROM')}: ${item.parent?.referenceNumber ?? "-"}`}
                  style={{ marginLeft: 6, color: '#1890ff', fontSize: 13 }}
                />
              )} {referenceNumber ?? '--'}</span>
            </a>
          </div>
          {isGrantedAny(appPermissions.LeaseAgreement.delete) && item.isActive && !item.maSAP && (
            <div className='p-absolute r-1'>
              <Dropdown
                trigger={['click']}
                overlay={
                  <Menu>
                    <Menu.Item onClick={() => this.activateOrDeactivate(item.id, !item.isActive)}>
                      {L('BTN_DEACTIVATE')}
                    </Menu.Item>
                  </Menu>
                }
                placement="bottomLeft">
                <button className="button-action-hiden-table-cell">
                  <EllipsisOutlined />
                </button>
              </Dropdown>
            </div>
          )}
        </div>
      )
    })
    const keywordPlaceholder = ` ${this.L('CONTRACT_FILTER_KEYWORD_PLACEHOLDER')}`
    const filterComponent = (
      <Row gutter={[16, 8]}>
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{this.L('FILTER_KEYWORD')}</label>
          <Search
            maxLength={200}
            placeholder={keywordPlaceholder}
            onChange={(value) => this.updateSearch('keyword', value.target?.value)}
            onSearch={(value) => this.handleSearch('keyword', value)}
          />
        </Col>
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{this.L('CONTRACT_STATUS')}</label>
          <Select
            allowClear
            filterOption={false}
            className="full-width"
            onChange={(value) => this.handleSearch('stageId', value)}>
            {this.renderOptions(this.props.contractOfficeStore.laStage)}
          </Select>
        </Col>
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{this.L('SYNC_SAP_STATUS')}</label>
          <Select
            allowClear
            filterOption={false}
            className="full-width"
            onChange={(value) => this.handleSearch('isSyncedToSap', value)}>
            {this.renderOptions([
              { id: true, label: L('COMPANY_SAP_SYNCED') },
              { id: false, label: L('COMPANY_SAP_NOT_SYNCED') }
            ])}
          </Select>
        </Col>
        <Col sm={{ span: 8, offset: 0 }} style={{ display: 'flex', gap: 5, alignItems: 'center', paddingTop: 18 }}>
          <Switch
            checked={filters.isCurrent === true}
            className="w-fit"
            onChange={(checked) => this.handleSearch('isCurrent', checked ? true : undefined)}
          />
          <label>{this.L('IS_CURRENT')}</label>
        </Col>
      </Row>
    )
    return this.isGranted(appPermissions.LeaseAgreement.page) ? (
      <>
        <DataTable
          extraFilterComponent={filterComponent}
          onRefresh={this.getAll}
          title={this.L('CONTRACT_LIST')}
          onCreate={this.gotoDetail}
          pagination={{
            pageSize: this.state.maxResultCount,
            current: this.currentPage,
            total:
              this.props.contractOfficeStore.contractOffices === undefined
                ? 0
                : this.props.contractOfficeStore.contractOffices.totalCount,
            onChange: this.handleTableChange
          }}
          createPermission={appPermissions.companyContract.create}>
          <Table
            size="middle"
            className="custom-ant-table custom-ant-row"
            rowKey={(record) => record.id}
            columns={columns}
            pagination={false}
            loading={this.props.contractOfficeStore.isLoading}
            dataSource={
              this.props.contractOfficeStore.contractOffices === undefined
                ? []
                : this.props.contractOfficeStore.contractOffices.items
            }
            scroll={{ x: 1000, scrollToFirstRowOnChange: true }}
          />
        </DataTable>
      </>
    ) : (
      <NoRole />
    )
  }
}

export default withRouter(Contract)
