import React from 'react'
import { Card, Col, Input, Row, Select, Table } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import AppComponentBase from '@components/AppComponentBase'
import NoRole from '@components/ComponentNoRole'
import DataTable from '@components/DataTable'
import { L } from '@lib/abpUtility'
import { appPermissions } from '@lib/appconst'
import feeTypeService from '@services/fee/feeTypeService'
import { getColumns } from './columns'
import FeeTypeDetailModal from './components/FeeTypeDetailModal'

interface State {
  loading: boolean
  listData: any[]
  feeTypes: any[]
  feeTypesMap: Map<number, string>
  keyword: string
  feeTypeIdFilter: number | undefined
  isActiveFilter: boolean | undefined
  modalVisible: boolean
  editingId: number | null
  currentPage: number
  pageSize: number
}

class FeeTypeDetailTab extends AppComponentBase<{}, State> {
  state: State = {
    loading: false,
    listData: [],
    feeTypes: [],
    feeTypesMap: new Map(),
    keyword: '',
    feeTypeIdFilter: undefined,
    isActiveFilter: undefined,
    modalVisible: false,
    editingId: null,
    currentPage: 1,
    pageSize: 10
  }

  async componentDidMount() {
    if (this.isGranted(appPermissions.feeType.read)) {
      await Promise.all([this.loadFeeTypes(), this.getAll()])
    }
  }

  loadFeeTypes = async () => {
    try {
      const list = await feeTypeService.getList({})
      const map = new Map<number, string>()
      if (list && Array.isArray(list)) {
        list.forEach((item: any) => {
          map.set(item.id, item.name || item.code)
        })
      }
      this.setState({ feeTypes: list || [], feeTypesMap: map })
    } catch (err) {
      console.error(err)
    }
  }

  getAll = async () => {
    try {
      this.setState({ loading: true })
      const { keyword, feeTypeIdFilter, isActiveFilter } = this.state
      const params: any = {}
      if (keyword) params.keyword = keyword
      if (feeTypeIdFilter !== undefined) params.feeTypeId = feeTypeIdFilter
      if (isActiveFilter !== undefined) params.isActive = isActiveFilter

      const res = await feeTypeService.getListDetail(params)
      this.setState({ listData: res || [], currentPage: 1 })
    } catch (err) {
      console.error(err)
    } finally {
      this.setState({ loading: false })
    }
  }

  handleSearchKeyword = (e: React.ChangeEvent<HTMLInputElement>) => {
    this.setState({ keyword: e.target.value }, () => this.getAll())
  }

  handleFilterFeeType = (value: number | undefined) => {
    this.setState({ feeTypeIdFilter: value }, () => this.getAll())
  }

  handleFilterStatus = (value: boolean | undefined) => {
    this.setState({ isActiveFilter: value }, () => this.getAll())
  }

  handleOpenCreateModal = () => {
    this.setState({ editingId: null, modalVisible: true })
  }

  handleOpenEditModal = (record: any) => {
    this.setState({ editingId: record.id, modalVisible: true })
  }

  handleDelete = async (record: any) => {
    try {
      this.setState({ loading: true })
      await feeTypeService.deleteFeeTypeDetail(record.id)
      await this.getAll()
    } catch (err) {
      console.error(err)
      this.setState({ loading: false })
    }
  }

  handleModalCancel = () => {
    this.setState({ modalVisible: false, editingId: null })
  }

  handleModalSuccess = () => {
    this.setState({ modalVisible: false, editingId: null })
    this.getAll()
  }

  handleTableChange = (pagination: { current: number; pageSize: number }) => {
    this.setState({
      currentPage: pagination.current,
      pageSize: pagination.pageSize
    })
  }

  render() {
    if (!this.isGranted(appPermissions.feeType.read)) {
      return <NoRole />
    }

    const {
      loading,
      listData,
      feeTypes,
      feeTypesMap,
      keyword,
      feeTypeIdFilter,
      isActiveFilter,
      modalVisible,
      editingId,
      currentPage,
      pageSize
    } = this.state

    const columns = getColumns({
      onEdit: this.handleOpenEditModal,
      onDelete: this.handleDelete,
      feeTypesMap
    })

    const startIndex = (currentPage - 1) * pageSize
    const paginatedData = listData.slice(startIndex, startIndex + pageSize)

    const filterComponent = (
      <Row gutter={16}>
        <Col span={8}>
          <label>{L('FILTER_KEYWORD') || 'Từ khóa'}</label>
          <Input
            placeholder={L('SEARCH_BY_CODE_OR_NAME') || 'Tìm theo mã hoặc tên...'}
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={this.handleSearchKeyword}
            allowClear
          />
        </Col>

        <Col span={8}>
          <label>{L('FEE_TYPE') || 'Loại phí cha'}</label>
          <Select
            style={{ width: '100%' }}
            placeholder={L('FILTER_BY_FEE_TYPE') || 'Lọc theo loại phí cha'}
            value={feeTypeIdFilter}
            onChange={this.handleFilterFeeType}
            allowClear
            showSearch
            filterOption={(input, option: any) =>
              (option?.children ?? '').toString().toLowerCase().includes(input.toLowerCase())
            }>
            {feeTypes.map((ft) => (
              <Select.Option key={ft.id} value={ft.id}>
                {ft.name || ft.code}
              </Select.Option>
            ))}
          </Select>
        </Col>

        <Col span={8}>
          <label>{L('STATUS') || 'Trạng thái'}</label>
          <Select
            style={{ width: '100%' }}
            placeholder={L('FILTER_BY_STATUS') || 'Lọc theo trạng thái'}
            value={isActiveFilter}
            onChange={this.handleFilterStatus}
            allowClear>
            <Select.Option value={true}>{L('ACTIVE') || 'Hoạt động'}</Select.Option>
            <Select.Option value={false}>{L('INACTIVE') || 'Ngưng hoạt động'}</Select.Option>
          </Select>
        </Col>
      </Row>
    )

    return (
      <Card bordered={false}>
        <DataTable
          title={L('FEE_TYPE_DETAIL_SETTING') || 'Chi tiết loại phí'}
          extraFilterComponent={filterComponent}
          onRefresh={this.getAll}
          onCreate={this.handleOpenCreateModal}
          createPermission={appPermissions.feeType.create}
          pagination={{
            pageSize,
            current: currentPage,
            total: listData.length,
            onChange: this.handleTableChange
          }}>
          <Table
            rowKey="id"
            className="custom-ant-table custom-ant-row"
            columns={columns}
            dataSource={paginatedData}
            loading={loading}
            scroll={{ x: 1400 }}
            pagination={false}
          />
        </DataTable>

        <FeeTypeDetailModal
          visible={modalVisible}
          editingId={editingId}
          onCancel={this.handleModalCancel}
          onSuccess={this.handleModalSuccess}
          feeTypes={feeTypes}
        />
      </Card>
    )
  }
}

export default FeeTypeDetailTab
