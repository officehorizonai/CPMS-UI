import { Col, Input, Row, Select, Table, Tag } from 'antd'

import { AppComponentListBase } from '@components/AppComponentBase'
import DataTable from '@components/DataTable'
import { L } from '@lib/abpUtility'
import AppConst from '@lib/appconst'
import { formatCurrency } from '@lib/helper'
import { inject, observer } from 'mobx-react'
import debounce from 'lodash/debounce'
import Stores from '@stores/storeIdentifier'
import FeeGroupStore from '@stores/fee/feeGroupStore'
import packageFeeService from '@services/fee/packageFeeService'
import GroupFeeDetailExpanded from './components/GroupFeeDetailExpanded'

const { pageSize, activeStatus } = AppConst
const Search = Input.Search

interface IProps {
  feeGroupStore?: FeeGroupStore
}

interface IState {
  maxResultCount: number
  skipCount: number
  filters: any
  packageOptions: any[]
}

// ISSUE-KT-05 mục 2: Phí/công nợ theo công ty (khách thuê), dùng `FeeStatement/GetFeePackageCompaniesByCompany`.
// Theo đúng response mẫu trong KT-05_FE_Integration.md: danh sách phẳng (không gộp nhóm) —
// mỗi dòng là 1 gói phí/công ty với tổng phí (totalAmount) và công nợ (debitAmount).
// Mục 3: bung dòng (expandable) để xem chi tiết từng khoản phí trong gói, qua
// `FeeStatement/GetGroupPackageDetailByCompany` (GroupFeeDetailExpanded).
@inject(Stores.FeeGroupStore)
@observer
class FeeGroupResident extends AppComponentListBase<IProps, IState> {
  state = {
    maxResultCount: pageSize.pageSize_10,
    skipCount: 0,
    filters: {
      isActive: 'true'
    },
    packageOptions: [] as any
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
    await this.props.feeGroupStore?.getAllByCompany({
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

  // ISSUE-KT-05 mục 3: drill-down chi tiết phí trong 1 gói của công ty
  expandedRowRender = (record: any) => (
    <GroupFeeDetailExpanded
      data={{
        packageId: record.package?.id,
        isActive: this.state.filters.isActive
      }}
    />
  )

  columns = [
    {
      title: L('PROJECT'),
      dataIndex: 'project',
      key: 'project',
      render: (project) => <>{project?.name}</>
    },
    {
      title: L('COMPANY'),
      dataIndex: 'company',
      key: 'company',
      render: (company) => <>{company?.companyName}</>
    },
    {
      title: L('PERIOD'),
      dataIndex: 'package',
      key: 'package',
      align: 'center' as const,
      render: (pkg) => (
        <Tag className="cell-round mr-0" color="#2db7f5">
          {pkg?.period}/{pkg?.year}
        </Tag>
      )
    },
    {
      title: L('FEE_TOTAL_AMOUNT'),
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      align: 'right' as const,
      render: (value) => <>{formatCurrency(value)}</>
    },
    {
      title: L('FEE_DEBIT_AMOUNT'),
      dataIndex: 'debitAmount',
      key: 'debitAmount',
      align: 'right' as const,
      render: (value) => <>{formatCurrency(value)}</>
    }
  ]

  public render() {
    const { pagedResultByCompany, isLoading } = this.props.feeGroupStore || {}

    const filterComponent = (
      <Row gutter={[16, 8]}>
        <Col sm={{ span: 8, offset: 0 }}>
          <label>{this.L('FILTER_KEYWORD')}</label>
          <Search
            maxLength={200}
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
            onChange={(value) => this.handleSearch('packageId', value)}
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
      <DataTable
        extraFilterComponent={filterComponent}
        onRefresh={this.getAll}
        title={this.L('FEE_PACKAGE_UNIT_LIST')}
        pagination={{
          pageSize: this.state.maxResultCount,
          current: this.currentPage,
          total: pagedResultByCompany === undefined ? 0 : pagedResultByCompany.totalCount,
          onChange: this.handleTableChange
        }}>
        <Table
          size="middle"
          // Response mẫu trong tài liệu KT-05 luôn có "id": 0 cho các dòng nhóm (không phải entity thật),
          // nên ghép key theo package+company+project để tránh trùng rowKey.
          rowKey={(record: any) => `${record.package?.id}-${record.company?.id}-${record.project?.id}`}
          className="custom-ant-table custom-ant-row"
          columns={this.columns}
          scroll={{ x: 1000, y: 800, scrollToFirstRowOnChange: true }}
          pagination={false}
          loading={isLoading}
          dataSource={pagedResultByCompany?.items || []}
          expandable={{ expandedRowRender: this.expandedRowRender }}
        />
      </DataTable>
    )
  }
}

export default FeeGroupResident
