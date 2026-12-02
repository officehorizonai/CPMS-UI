import { Col, Input, Row, Table, Select, Dropdown, Modal } from 'antd'
import { EllipsisOutlined } from '@ant-design/icons'
import AppConsts, { appPermissions } from '@lib/appconst'
import withRouter from '@components/Layout/Router/withRouter'
import { inject, observer } from 'mobx-react'
import Stores from '@stores/storeIdentifier'
import { AppComponentListBase } from '@components/AppComponentBase'
import { L, LNotification } from '@lib/abpUtility'
import DataTable from '@components/DataTable'
import { getColumns } from './columns'
import IpcStore from '@stores/project/ipcStore'
import NoRole from '@components/ComponentNoRole'
import { portalLayouts } from '@components/Layout/Router/router.config'

const { pageSize } = AppConsts
const Search = Input.Search

export interface IProps {
  navigate: any
  params: any
  ipcStore: IpcStore
}

export interface IState {
  maxResultCount: number
  skipCount: number
  filters: any
}

@inject(Stores.IpcStore)
@observer
class IpcList extends AppComponentListBase<IProps, IState> {
  state = {
    maxResultCount: pageSize.pageSize_10,
    skipCount: 0,
    filters: { keyword: '', isActive: 'true', syncStatus: ' ', fromDate: null, toDate: null }
  }

  get currentPage() {
    return Math.floor(this.state.skipCount / this.state.maxResultCount) + 1
  }

  async componentDidMount() {
    this.isGranted(appPermissions.ipc.page) && (await this.getAll())
  }

  getAll = async () => {
    await this.props.ipcStore.getAll({
      maxResultCount: this.state.maxResultCount,
      skipCount: this.state.skipCount,
      ...this.state.filters
    })
  }

  gotoDetail = (id?: number) => {
    const { navigate } = this.props
    if (id) {
      navigate(portalLayouts.ipcDetail.path.replace(':id', id.toString()))
    } else {
      navigate(portalLayouts.ipcCreate.path)
    }
  }

  deleteIpc = (id: number) => {
    Modal.confirm({
      title: LNotification('DO_YOU_WANT_TO_DELETE_THIS_ITEM'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        await this.props.ipcStore.delete(id)
        const { listData } = this.props.ipcStore
        // Nếu xóa item cuối của trang (không phải trang 1) thì lùi về trang trước
        const skipCount =
          listData.length <= 1 && this.state.skipCount > 0
            ? this.state.skipCount - this.state.maxResultCount
            : this.state.skipCount
        this.setState({ skipCount }, async () => await this.getAll())
      }
    })
  }

  handleTableChange = (pagination: any) => {
    this.setState({ skipCount: (pagination.current - 1) * this.state.maxResultCount }, async () => await this.getAll())
  }

  handleSearch = (field: string, value: any) => {
    this.setState(
      (prevState) => ({
        filters: { ...prevState.filters, [field]: value },
        skipCount: 0
      }),
      async () => {
        await this.getAll()
      }
    )
  }

  public render() {
    const { listData, isLoading, totalCount } = this.props.ipcStore
    const columns = getColumns({
      title: L('IPC_NUMBER'),
      dataIndex: 'ipcNumber',
      key: 'ipcNumber',
      width: 180,
      render: (code: string, item: any) => (
        <div className="justify-content-between" style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 4 }}>
          <div
            className="text-truncate text-link-to-detail flex column"
            style={{ flex: '1 1 auto', minWidth: 0 }}
          >
            <a onClick={() => this.isGranted(appPermissions.ipc.detail) && this.gotoDetail(item.id)}
              className="fw-semibold link-text-table">{code ?? '--'}</a>
            {item?.sapIpcNumber && <span className='small text-muted'>{L("SAP_CODE")}: <span className='fw-semibold'>
              {item?.sapIpcNumber}   </span> </span>}
          </div>
          {!item?.sapIpcNumber && this.isGranted(appPermissions.ipc.delete) && (
            <Dropdown
              trigger={['click']}
              placement="bottomLeft"
              menu={{
                items: [{ key: 'delete', label: L('BTN_DELETE'), onClick: () => this.deleteIpc(item.id) }]
              }}>
              <button className="button-action-hiden-table-cell" style={{ flex: '0 0 auto' }}>
                <EllipsisOutlined />
              </button>
            </Dropdown>
          )}
        </div>
      )
    })

    const filterComponent = (
      <Row gutter={[16, 8]}>
        <Col sm={{ span: 6 }}>
          <label>{L('FILTER_KEYWORD')}</label>
          <Search placeholder={L('IPC_SEARCH_PLACEHOLDER')} onSearch={(value) => this.handleSearch('keyword', value)} />
        </Col>
        <Col sm={{ span: 4 }}>
          <label>{L('FILTER_STATUS')}</label>
          <Select
            allowClear
            style={{ width: '100%' }}
            defaultValue={this.state.filters.isActive}
            onChange={(value) => this.handleSearch('isActive', value)}>
            {this.renderOptions(AppConsts.activeStatus)}
          </Select>
        </Col>
      </Row>
    )

    return this.isGranted(appPermissions.ipc.page) ? (
      <>
        <DataTable
          extraFilterComponent={filterComponent}
          onRefresh={this.getAll}
          onCreate={this.gotoDetail}
          createPermission={appPermissions.ipc.create}
          pagination={{
            pageSize: this.state.maxResultCount,
            current: this.currentPage,
            total: totalCount,
            onChange: this.handleTableChange
          }}>
          <Table
            size="middle"
            rowKey={(record) => record.id}
            className="custom-ant-table custom-ant-row"
            columns={columns}
            pagination={false}
            loading={isLoading}
            dataSource={listData}
            scroll={{ x: 1200, y: 500 }}
          />
        </DataTable>
      </>
    ) : (
      <NoRole />
    )
  }
}

export default withRouter(IpcList)
