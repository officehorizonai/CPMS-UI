import { Col, Input, Row, Select, Table, Tooltip } from 'antd'

import { AppComponentListBase } from '@components/AppComponentBase'
import { L } from '@lib/abpUtility'
import { inject, observer } from 'mobx-react'
import debounce from 'lodash/debounce'
import DataTable from '@components/DataTable'
import Stores from '@stores/storeIdentifier'
import FeeNoticeStore from '@stores/fee/feeNoticeStore'
import AppConst from '@lib/appconst'
import packageFeeService from '@services/fee/packageFeeService'
import getColumns from './FeeNoticeResidentColumns'
import ViewFeeNoticeModal from './ViewFeeNoticeModal'

const { pageSize, activeStatus } = AppConst

interface IProps {
  feeNoticeStore?: FeeNoticeStore
}

interface IState {
  maxResultCount: number
  skipCount: number
  filters: any
  packageOptions: any[]
  dataView: any
  visibleView: boolean
}

const Search = Input.Search

// ISSUE-KT-05 — mục 1: Thông báo phí theo công ty (khách thuê), dùng `FeeNotices/GetAllByCompany`.
// Tách riêng khỏi scenes/feeStatementV1/fee-notice/index.tsx để không làm rối file danh sách của nhân viên.
@inject(Stores.FeeNoticeStore)
@observer
class FeeNoticeResidentList extends AppComponentListBase<IProps, IState> {
  state = {
    maxResultCount: pageSize.pageSize_20,
    skipCount: 0,
    filters: {
      isActive: 'true'
    },
    packageOptions: [] as any,
    dataView: {} as any,
    visibleView: false
  }

  get currentPage() {
    return Math.floor(this.state.skipCount / this.state.maxResultCount) + 1
  }

  async componentDidMount() {
    await Promise.all([this.handlePackageSearch(''), this.getAll()])
  }

  handlePackageSearch = debounce(async (value) => {
    const packages = await packageFeeService.getList({ keyword: value })
    this.setState({ packageOptions: packages })
  }, 300)

  getAll = async () => {
    await this.props.feeNoticeStore?.getAllByCompany({
      maxResultCount: this.state.maxResultCount,
      skipCount: this.state.skipCount,
      ...this.state.filters
    })
  }

  handleTableChange = (pagination: any) => {
    this.setState({ skipCount: (pagination.current - 1) * this.state.maxResultCount! }, async () => await this.getAll())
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

  toggleViewModal = (record?) => {
    this.setState({ dataView: record ?? {} })
    this.setState((prevState) => ({
      visibleView: !prevState.visibleView
    }))
  }

  public render() {
    const { feeNoticeStore } = this.props
    const pagedResultByCompany = feeNoticeStore?.pagedResultByCompany
    const isLoading = feeNoticeStore?.isLoading

    const columns = getColumns({
      title: L('FEE_NOTICE_NOTICE_TYPE'),
      dataIndex: 'feeNotificationType',
      key: 'feeNotificationType',
      width: '25%',
      render: (feeNotificationType, item: any) => (
        <Tooltip title={feeNotificationType?.notificationName} trigger="contextMenu">
          <a className="link-text-table text-small" onClick={() => this.toggleViewModal(item)}>
            {feeNotificationType?.notificationName}
          </a>
        </Tooltip>
      )
    })

    const filterComponent = (
      <Row gutter={[16, 8]}>
        <Col sm={{ span: 8, offset: 0 }}>
          <label>{this.L('FILTER_KEYWORD')}</label>
          <Search
            maxLength={200}
            placeholder={`${this.L('FEE_NOTICE_PLACEHODER')}`}
            onChange={(value) => this.updateSearch('keyword', value.target?.value)}
            onSearch={(value) => this.handleSearch('keyword', value)}
          />
        </Col>

        <Col sm={{ span: 8, offset: 0 }}>
          <label>{this.L('PERIOD')}</label>
          <Select
            allowClear
            showSearch
            filterOption={false}
            onChange={(value) => this.handleSearch('FeePackageId', value)}
            onSearch={this.handlePackageSearch}
            style={{ width: '100%' }}>
            {(this.state.packageOptions || []).map((item, index) => (
              <Select.Option value={`${item.id}`} key={index}>
                {item.name}
              </Select.Option>
            ))}
          </Select>
        </Col>

        <Col sm={{ span: 8, offset: 0 }}>
          <label>{this.L('IS_ACTIVE')}</label>
          <Select
            allowClear
            style={{ width: '100%' }}
            defaultValue={this.L('ACTIVE')}
            onChange={(value) => this.handleSearch('isActive', value)}>
            {activeStatus.map((status) => (
              <Select.Option value={status.value} key={status.value}>
                {status.label}
              </Select.Option>
            ))}
          </Select>
        </Col>
      </Row>
    )

    return (
      <>
        <DataTable
          extraFilterComponent={filterComponent}
          onRefresh={this.getAll}
          title={this.L('FEE_NOTICE_RESIDENT_LIST')}
          pagination={{
            pageSize: this.state.maxResultCount,
            current: this.currentPage,
            total: pagedResultByCompany === undefined ? 0 : pagedResultByCompany.totalCount,
            onChange: this.handleTableChange
          }}>
          <Table
            size="middle"
            rowKey={(record) => record.id}
            className="custom-ant-table custom-ant-row"
            columns={columns}
            scroll={{ x: 1000, y: 800, scrollToFirstRowOnChange: true }}
            pagination={false}
            loading={isLoading}
            dataSource={pagedResultByCompany?.items || []}
          />
        </DataTable>

        <ViewFeeNoticeModal
          visible={this.state.visibleView}
          onCancel={() => this.toggleViewModal(undefined)}
          dataView={this.state.dataView}
        />
      </>
    )
  }
}

export default FeeNoticeResidentList
