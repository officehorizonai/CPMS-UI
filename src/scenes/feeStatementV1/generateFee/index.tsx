import { Col, Input, Modal, Row, Table, Select, Dropdown } from 'antd'
import { AppComponentListBase } from '@components/AppComponentBase'
import DataTable from '@components/DataTable'
import { L, LNotification, isGrantedAny } from '@lib/abpUtility'
import { inject, observer } from 'mobx-react'
import Stores from '@stores/storeIdentifier'
import AppConst, { appPermissions } from '@lib/appconst'
import { EllipsisOutlined } from '@ant-design/icons/lib'
import getColumns from './columns'
import debounce from 'lodash/debounce'
import withRouter from '@components/Layout/Router/withRouter'
import BatchManagementDetail from './components/BatchManagementDetail'
import GenFeeCreateModal from './components/GenFeeCreateModal'
import FeeImportModal from '../fee-import/components/FeeImportModal'
import FeeGenerateStore from '@stores/fee/feeGenerateStore'
import FeeStore from '@stores/fee/feeStore'
import packageFeeService from '@services/fee/packageFeeService'
import feeTypeService from '@services/fee/feeTypeService'
import NoRole from '@components/ComponentNoRole'
import ViewFeeGenModal from './components/ViewFeeGenModal'
import ConfirmPopup from '@components/Modals/ConfirmPopup'
import { filterOptions } from '@lib/helper'
import React from 'react'

const { statusGenerateFee, pageSize, statusGenFeeKeys } = AppConst

export interface IFeeGenerateProps {
  navigate: any
  feeGenerateStore: FeeGenerateStore
  feeStore: FeeStore
}

export interface IFeeGenerateState {
  maxResultCount: number
  skipCount: number
  visibleBatch: boolean
  filters: any
  showPopupCreate: boolean
  visibleModelExport: boolean
  createFeeModalVisible: boolean
  packages: any
  listFeeTypeGen: any
  visibleView: boolean
  dataSend: any
  dataView: any
  visiblePopupConfirm: any
  idNeedConfirm: any
}

// ─── Design tokens ─────────────────────────────────────────────────────────────
const t = {
  textMuted: '#6B7280',
  border: '#E5E7EB',
}

// ─── Filter label ──────────────────────────────────────────────────────────────
const FilterLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span
    style={{
      display: 'block',
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
      color: t.textMuted,
      marginBottom: 4,
    }}>
    {children}
  </span>
)

const Search = Input.Search

@inject(Stores.FeeGenerateStore, Stores.FeeStore)
@observer
class FeeGenerate extends AppComponentListBase<IFeeGenerateProps, IFeeGenerateState> {
  state = {
    maxResultCount: pageSize.pageSize_20,
    skipCount: 0,
    visibleBatch: false,
    idBatch: undefined,
    title: '',
    filters: { isActive: 'true' },
    packages: [],
    listFeeTypeGen: [],
    showPopupCreate: false,
    visibleModelExport: false,
    createFeeModalVisible: false,
    targetSource: undefined,
    dataSend: {} as any,
    visibleView: false,
    dataView: {} as any,
    visiblePopupConfirm: false,
    idNeedConfirm: undefined,
  }

  get currentPage() {
    return Math.floor(this.state.skipCount / this.state.maxResultCount) + 1
  }

  async componentDidMount() {
    this.isGranted(appPermissions.feeGenerate.page) &&
      (await Promise.all([this.getAll(), this.handlePackageSearch(''), this.handleFeeTypeGen()]))
  }

  getAll = async () => {
    await this.props.feeGenerateStore.getAll({
      maxResultCount: this.state.maxResultCount,
      skipCount: this.state.skipCount,
      ...this.state.filters,
    })
  }

  handleTableChange = (pagination: any) => {
    this.setState(
      { skipCount: (pagination.current - 1) * this.state.maxResultCount! },
      async () => await this.getAll()
    )
  }

  activateOrDeactivate = async (id: number) => {
    Modal.confirm({
      title: LNotification('DO_YOU_WANT_TO_DEACTIVATE_THIS_ITEM'),
      content: LNotification('FEESTATEMENT_GENERATE_CONTENT_DEACTIVE_ITEM'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        await this.props.feeGenerateStore.deative(id)
        this.handleTableChange({ current: 1 })
      },
    })
  }

  cofirmFeeGenerate = async (id: number) => {
    this.setState({ idNeedConfirm: id, visiblePopupConfirm: true })
  }

  updateSearch = debounce((name: string, value: any) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value } })
  }, 100)

  handlePackageSearch = debounce(async (value: any) => {
    const packages = await packageFeeService.filter({ keyword: value })
    this.setState({ packages })
  }, 300)

  handleFeeTypeGen = async () => {
    const listFeeTypeGen = await feeTypeService.GetListFeeTypeGen({ isActive: true })
    this.setState({ listFeeTypeGen })
  }

  handleSearch = (name: string, value: any) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value }, skipCount: 0 }, async () => {
      await this.getAll()
    })
  }

  gotoDetail = (item: any) => {
    if (item) {
      this.setState({
        visibleBatch: true,
        dataSend: {
          id: item.id,
          title: item.description,
          targetSource: item.targetSource,
          feeTypeId: item.feeGenerateConfiguration?.generateType,
          statusId: item?.statusId,
          feeTypeName: item.feeType?.name,
          feePeriodName: item.feePackage?.name,
        },
      })
    } else {
      this.setState({ visibleBatch: true })
    }
  }

  handleImportFee = async (file: any, packageId: any, description: any) => {
    await this.props.feeStore?.importFee(file, packageId, description)
    await this.getAll()
    this.toggleModal()
  }

  toggleModal = () =>
    this.setState((prevState) => ({ visibleModelExport: !prevState.visibleModelExport }))

  toggleViewModal = (record: any) => {
    this.setState({ dataView: record })
    this.setState((prevState) => ({ visibleView: !prevState.visibleView }))
  }

  handleConfirm = async (isAllowConfirm: boolean) => {
    if (isAllowConfirm) {
      await this.props.feeGenerateStore.cofirm(this.state.idNeedConfirm)
      this.setState({ visiblePopupConfirm: false, idNeedConfirm: undefined })
      this.handleTableChange({ current: 1 })
    }
  }

  public render() {
    const {
      feeGenerateStore: { pagedResult },
    } = this.props

    const columns = getColumns({
      title: L('Id'),
      dataIndex: 'id',
      key: 'id',
      width: 75,
      ellipsis: true,
      render: (id: string, item: any) => (
        <Row style={{ justifyContent: 'space-between' }}>
          <div
            className="full-name text-link-to-detail col-info"
            onClick={() => this.isGranted(appPermissions.feeGenerate.detail) && this.gotoDetail(item)}>
            <a className="link-text-table text-truncate">{id}</a>
          </div>
          <div className="p-absolute r-1">
            {isGrantedAny(
              appPermissions.feeGenerate.update,
              appPermissions.feeGenerate.delete,
              appPermissions.feeGenerate.confirm
            ) && (
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      isGrantedAny(appPermissions.feeGenerate.create, appPermissions.feeGenerate.update)
                        ? { key: 1, label: L('BTN_VIEW_FEE_GEN'), onClick: () => this.toggleViewModal(item) }
                        : null,
                      this.isGranted(appPermissions.feeGenerate.delete) && item.isActive === true
                        ? { key: 3, label: L('BTN_DEACTIVATE_GEN_FEE'), onClick: () => this.activateOrDeactivate(item.id) }
                        : null,
                      this.isGranted(appPermissions.feeGenerate.confirm) &&
                        item.statusId === statusGenFeeKeys.readyForConfirm &&
                        item.isActive === true
                        ? { key: 4, label: L('GEN_FEE_CONFIRM'), onClick: () => this.cofirmFeeGenerate(item.id) }
                        : null,
                    ].filter(Boolean) as any[],
                  }}
                  placement="bottomLeft">
                  <button className="button-action-hiden-table-cell">
                    <EllipsisOutlined />
                  </button>
                </Dropdown>
              )}
          </div>
        </Row>
      ),
    })

    const filterComponent = (
      <Row gutter={[16, 8]}>
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('FILTER_KEYWORD')}</FilterLabel>
          <Search
            maxLength={200}
            onChange={(e) => this.updateSearch('keyword', e.target?.value)}
            onSearch={(value) => this.handleSearch('keyword', value)}
          />
        </Col>
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('FEE_GENERATE__PACKAGE')}</FilterLabel>
          <Select
            showSearch
            allowClear
            filterOption={false}
            onChange={(value) => this.handleSearch('feePackageId', value)}
            style={{ width: '100%' }}
            onSearch={this.handlePackageSearch}>
            {this.renderOptions(this.state.packages)}
          </Select>
        </Col>
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('FEE_GENERATE_FEE_TYPE')}</FilterLabel>
          <Select
            allowClear
            showSearch
            filterOption={filterOptions}
            onChange={(value) => this.handleSearch('FeeTypeId', value)}
            style={{ width: '100%' }}>
            {this.renderOptions(this.state.listFeeTypeGen)}
          </Select>
        </Col>
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('FEE_GENERATE_STATUS')}</FilterLabel>
          <Select
            allowClear
            showSearch
            filterOption={filterOptions}
            onChange={(value) => this.handleSearch('StatusId', value)}
            style={{ width: '100%' }}>
            {this.renderOptions(statusGenerateFee)}
          </Select>
        </Col>
      </Row>
    )

    return this.isGranted(appPermissions.feeGenerate.page) ? (
      <>
        <DataTable
          extraFilterComponent={filterComponent}
          onRefresh={this.getAll}
          title={this.L('GEN_FEE_LIST')}
          onCreate={() =>
            this.isGranted(appPermissions.feeGenerate.create) && this.setState({ showPopupCreate: true })
          }
          pagination={{
            pageSize: this.state.maxResultCount,
            current: this.currentPage,
            total: pagedResult === undefined ? 0 : pagedResult.totalCount,
            onChange: this.handleTableChange,
          }}
          createPermission={appPermissions.feeGenerate.create}>
          <Table
            size="middle"
            className="custom-ant-table custom-ant-row"
            columns={columns}
            rowKey={(record: any) => record.id}
            scroll={{ x: 1000, y: 800, scrollToFirstRowOnChange: true }}
            pagination={false}
            loading={this.props.feeGenerateStore.isLoading}
            dataSource={pagedResult.items || []}
          />
        </DataTable>

        <BatchManagementDetail
          dataSend={this.state.dataSend}
          visible={this.state.visibleBatch}
          feeGenerateStore={this.props.feeGenerateStore}
          onCancel={() => {
            this.setState({ visibleBatch: false })
            this.getAll()
          }}
        />

        <GenFeeCreateModal
          visible={this.state.showPopupCreate}
          onCancel={() => {
            this.setState({ showPopupCreate: false })
            this.getAll()
          }}
          feeGenerateStore={this.props.feeGenerateStore}
          feeStore={this.props.feeStore}
        />

        <FeeImportModal
          visible={this.state.visibleModelExport}
          onOk={this.handleImportFee}
          onClose={this.toggleModal}
          feeStore={this.props.feeStore}
        />

        <ViewFeeGenModal
          visible={this.state.visibleView}
          onCancel={() => this.toggleViewModal(undefined)}
          dataView={this.state.dataView}
        />

        <ConfirmPopup
          title="DO_YOU_WANT_TO_CONFIRM_THIS_ITEM"
          confirmMessage="FEESTATEMENT_GENERATE_CONFIRM_ITEM_TO_DO"
          hintConfirm="PLEASE_INPUT_CONFIRM"
          onCancel={() => this.setState({ visiblePopupConfirm: false })}
          onOk={(value: boolean) => this.handleConfirm(value)}
          idNeedConfirm={this.state.idNeedConfirm}
          visible={this.state.visiblePopupConfirm}
        />
      </>
    ) : (
      <NoRole />
    )
  }
}

export default withRouter(FeeGenerate)
