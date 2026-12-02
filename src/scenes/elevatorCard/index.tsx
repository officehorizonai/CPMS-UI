import { Card, Col, DatePicker, Dropdown, Input, Modal, Row, Select, Table } from 'antd'
import type { MenuProps } from 'antd'
import { EllipsisOutlined } from '@ant-design/icons'
import { inject, observer } from 'mobx-react'
import debounce from 'lodash/debounce'
import { AppComponentListBase } from '@components/AppComponentBase'
import DataTable from '@components/DataTable'
import withRouter from '@components/Layout/Router/withRouter'
import { portalLayouts } from '@components/Layout/Router/router.config'
import { L, LNotification, LOrDefault } from '@lib/abpUtility'
import AppConsts, { appPermissions, dateFormat } from '@lib/appconst'
import { convertFilterDate, filterOptions } from '@lib/helper'
import Stores from '@stores/storeIdentifier'
import SessionStore from '@stores/sessionStore'
import ElevatorCardStore from '@stores/elevatorCard/elevatorCardStore'
import elevatorCardService from '@services/elevatorCard/elevatorCardService'
import { listElevatorCardStatus } from '@models/elevatorCard/ElevatorCardModel'
import getColumns from './columns'

const { typeAccount } = AppConsts
const { confirm } = Modal
const Search = Input.Search

export interface IElevatorCardProps {
  navigate: any
  params: any
  elevatorCardStore: ElevatorCardStore
  sessionStore: SessionStore
}

export interface IElevatorCardState {
  maxResultCount: number
  skipCount: number
  filters: any
  listUnit: any[]
}

@inject(Stores.ElevatorCardStore, Stores.SessionStore)
@observer
class ElevatorCardManagement extends AppComponentListBase<IElevatorCardProps, IElevatorCardState> {
  isStaff =
    this.props.sessionStore.userAccountType === typeAccount.Develop ||
    this.props.sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  state = {
    maxResultCount: 10,
    skipCount: 0,
    listUnit: [] as any[],
    filters: {
      keyword: undefined,
      companyId: undefined,
      unitId: undefined,
      status: undefined,
      expiredFrom: undefined,
      expiredTo: undefined
    }
  }

  get currentPage() {
    return Math.floor(this.state.skipCount / this.state.maxResultCount) + 1
  }

  async componentDidMount() {
    await Promise.all([
      this.isStaff ? this.props.elevatorCardStore.getListCompany() : Promise.resolve(),
      this.isStaff ? this.findUnits('') : this.getResidentUnits(),
      this.getAll()
    ])
  }

  getAll = async () => {
    const params = {
      maxResultCount: this.state.maxResultCount,
      skipCount: this.state.skipCount,
      ...this.state.filters
    }
    if (this.isStaff) {
      await this.props.elevatorCardStore.getAll(params)
    } else {
      await this.props.elevatorCardStore.getAllByResident(params)
    }
  }

  findUnits = debounce(async (keyword) => {
    const listUnit = await elevatorCardService.getUnitOptions(keyword)
    this.setState({ listUnit })
  }, 300)

  getResidentUnits = async () => {
    const listUnit = await elevatorCardService.getUnitOptionsForResident()
    this.setState({ listUnit })
  }

  handleTableChange = (pagination: any) => {
    this.setState({ skipCount: (pagination.current - 1) * this.state.maxResultCount }, async () => await this.getAll())
  }

  updateSearch = debounce((name, value) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value } })
  }, 100)

  handleSearch = (name, value) => {
    const { filters } = this.state
    const newFilters =
      name === 'expiredDate'
        ? convertFilterDate(filters, value, 'expiredFrom', 'expiredTo')
        : { ...filters, [name]: value }
    this.setState({ filters: newFilters, skipCount: 0 }, async () => await this.getAll())
  }

  handleExport = async () => {
    await this.props.elevatorCardStore.exportExcel({ ...this.state.filters })
  }

  gotoDetail = (id?) => {
    const { navigate } = this.props
    id
      ? navigate(portalLayouts.elevatorCardDetail.path.replace(':id', id))
      : navigate(portalLayouts.elevatorCardCreate.path)
  }

  changeStatus = (item, status: number) => {
    const statusOption = listElevatorCardStatus.find((option) => option.value === status)
    let note = ''
    confirm({
      title: LOrDefault(
        'ELEVATOR_CARD_CONFIRM_CHANGE_STATUS_{0}_{1}',
        `Chuyển thẻ ${item.cardNumber} sang trạng thái "${statusOption?.label}"?`,
        item.cardNumber,
        statusOption?.label
      ),
      content: (
        <Input.TextArea
          rows={3}
          maxLength={500}
          placeholder={LOrDefault('ELEVATOR_CARD_STATUS_NOTE', 'Ghi chú (không bắt buộc)')}
          onChange={(e) => (note = e.target.value)}
        />
      ),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        await this.props.elevatorCardStore.updateStatus(item.id, status, note || undefined)
        await this.getAll()
      }
    })
  }

  deleteElevatorCard = (item) => {
    confirm({
      title: LNotification('DO_YOU_WANT_TO_DELETE_THIS_ITEM'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        await this.props.elevatorCardStore.delete(item.id)
        this.handleTableChange({ current: 1 })
      }
    })
  }

  getRowMenuItems = (item): MenuProps['items'] => {
    const items: MenuProps['items'] = []
    if (!this.isStaff) return items

    if (this.isGranted(appPermissions.cardRequestForm.update)) {
      items.push({
        key: 'status',
        label: LOrDefault('ELEVATOR_CARD_CHANGE_STATUS', 'Đổi trạng thái'),
        children: listElevatorCardStatus
          .filter((option) => option.value !== item.status)
          .map((option) => ({
            key: `status-${option.value}`,
            label: option.label,
            onClick: () => this.changeStatus(item, option.value)
          }))
      })
    }
    if (this.isGranted(appPermissions.cardRequestForm.delete)) {
      items.push({ key: 'delete', danger: true, label: L('BTN_DELETE'), onClick: () => this.deleteElevatorCard(item) })
    }
    return items
  }

  renderFilters = () => {
    const { filters, listUnit } = this.state
    const { listCompany } = this.props.elevatorCardStore
    return (
      <Row gutter={[16, 8]}>
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{this.L('FILTER_KEYWORD')}</label>
          <Search
            maxLength={200}
            placeholder={LOrDefault('ELEVATOR_CARD_KEYWORD_PLACEHOLDER', 'Số thẻ, người dùng, SĐT, công ty')}
            onChange={(e) => this.updateSearch('keyword', e.target?.value)}
            onSearch={(value) => this.handleSearch('keyword', value)}
          />
        </Col>
        {this.isStaff && (
          <Col sm={{ span: 6, offset: 0 }}>
            <label>{this.L('FILTER_COMPANY')}</label>
            <Select
              allowClear
              showSearch
              showArrow
              placeholder={this.L('FILTER_COMPANY')}
              filterOption={filterOptions}
              value={filters.companyId}
              onChange={(value) => this.handleSearch('companyId', value)}
              style={{ width: '100%' }}>
              {this.renderOptions(listCompany)}
            </Select>
          </Col>
        )}
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{this.L('FILTER_UNIT')}</label>
          <Select
            allowClear
            showSearch
            showArrow
            placeholder={this.L('FILTER_UNIT')}
            filterOption={this.isStaff ? false : filterOptions}
            onSearch={this.isStaff ? this.findUnits : undefined}
            value={filters.unitId}
            onChange={(value) => this.handleSearch('unitId', value)}
            style={{ width: '100%' }}>
            {this.renderOptions(listUnit)}
          </Select>
        </Col>
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{this.L('FILTER_STATUS')}</label>
          <Select
            allowClear
            showArrow
            placeholder={this.L('FILTER_STATUS')}
            value={filters.status}
            onChange={(value) => this.handleSearch('status', value)}
            style={{ width: '100%' }}>
            {this.renderOptions(listElevatorCardStatus)}
          </Select>
        </Col>
        <Col sm={{ span: 6, offset: 0 }}>
          <label>{LOrDefault('ELEVATOR_CARD_FILTER_EXPIRED_DATE', 'Ngày hết hạn')}</label>
          <DatePicker.RangePicker
            className="w-100"
            format={dateFormat}
            onChange={(dates) => this.handleSearch('expiredDate', dates)}
          />
        </Col>
      </Row>
    )
  }

  public render() {
    const { elevatorCards, isLoading } = this.props.elevatorCardStore
    const canViewDetail = this.isGranted(appPermissions.cardRequestForm.detail)

    const columns = getColumns(
      {
        title: LOrDefault('ELEVATOR_CARD_NUMBER', 'Số thẻ'),
        dataIndex: 'cardNumber',
        key: 'cardNumber',
        fixed: 'left',
        ellipsis: true,
        width: 180,
        render: (cardNumber: string, item: any) => {
          const menuItems = this.getRowMenuItems(item)
          return (
            <Row style={{ justifyContent: 'space-between' }} wrap={false}>
              <Col flex="auto" className="col-info text-truncate">
                {canViewDetail ? (
                  <a className="link-text-table" onClick={() => this.gotoDetail(item.id)}>
                    {cardNumber}
                  </a>
                ) : (
                  <span>{cardNumber}</span>
                )}
              </Col>
              {!!menuItems?.length && (
                <Col flex="none">
                  <Dropdown trigger={['click']} menu={{ items: menuItems }} placement="bottomLeft">
                    <button className="button-action-hiden-table-cell">
                      <EllipsisOutlined />
                    </button>
                  </Dropdown>
                </Col>
              )}
            </Row>
          )
        }
      },
      this.isStaff
    )

    return (
      <DataTable
        extraFilterComponent={this.renderFilters()}
        onRefresh={this.getAll}
        title={LOrDefault('ELEVATOR_CARD_LIST', 'Danh sách thẻ thang máy')}
        onCreate={this.isStaff ? () => this.gotoDetail() : undefined}
        onExport={this.isStaff ? this.handleExport : undefined}
        createPermission={appPermissions.cardRequestForm.create}
        pagination={{
          pageSize: this.state.maxResultCount,
          current: this.currentPage,
          total: elevatorCards?.totalCount ?? 0,
          onChange: this.handleTableChange
        }}>
        <Card bordered={false} style={{ minHeight: 500 }}>
          <Table
            size="middle"
            className="custom-ant-table custom-ant-row"
            rowKey={(record: any) => record.id}
            columns={columns as any}
            pagination={false}
            loading={isLoading}
            dataSource={elevatorCards?.items ?? []}
            scroll={{ x: 1200, y: 450, scrollToFirstRowOnChange: true }}
          />
        </Card>
      </DataTable>
    )
  }
}

export default withRouter(ElevatorCardManagement)
