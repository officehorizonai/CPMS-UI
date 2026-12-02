import { Col, Input, Modal, Row, Table, Select, Tag, Button } from 'antd'
import { AppComponentListBase } from '@components/AppComponentBase'
import DataTable from '@components/DataTable'
import { L, LNotification } from '@lib/abpUtility'
import { inject, observer } from 'mobx-react'
import Stores from '@stores/storeIdentifier'
import AppConst, { appPermissions } from '@lib/appconst'
import FeeGenerateStore from '@stores/fee/feeGenerateStore'
import CustomDrawer from '@components/Drawer/CustomDrawer'
import { DeleteOutlined, EditOutlined, } from '@ant-design/icons'
import { debounce } from 'lodash'
import {
  columnParking,
  columnsFeeImport,
  columnsFeeManagement,
  columnsFeeRent,
  columnsFeeWaterElectric,
  columnOverTimeElectric,
} from './column'
import { filterOptions, formatNumber } from '@lib/helper'
import cardbuidingService from '@services/cardbuilding/cardbuidingService'
import ExportFeeModal from './ExportFeeModal'
import { ExcelIcon } from '@components/Icon'
import React from 'react'
import EditFeeDetailModal from './EditFeeDetailModal'
import EditUtilityUnitPriceModal, { UpdateUtilityUnitPriceBody } from './EditUtilityUnitPriceModal'

const { pageSize, feeAvailableStatus, targetSourceKeys,
  generateType, statusGenerateFee } = AppConst

interface IProps {
  visible: boolean
  dataSend: any
  onCancel: () => void
  feeGenerateStore: FeeGenerateStore
}

interface IState {
  maxResultCount: number
  skipCount: number
  filters: any
  feeType: any
  toggleModal: boolean
  listCompany: any[]
  editModalVisible: boolean
  editingItem: any
  editingUnitPrice: { item: any; log: any } | null
  // Dòng đồng hồ tải riêng theo khoản phí khi danh sách không trả về feeGenerateFeeDetailLogs
  meterLogs: Record<number, any[]>
  loadingLogIds: number[]
  expandedRowKeys: number[]
}

const confirm = Modal.confirm
const Search = Input.Search

// ─── Design tokens ─────────────────────────────────────────────────────────────
const t = {
  textMuted: '#6B7280',
  border: '#E5E7EB',
  bgStat: '#ffffff',
  success: '#059669',
  danger: '#DC2626',
  radiusMd: 8,
  radiusSm: 4,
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

// ─── Stat item — replaces Statistic to align with design system ───────────────
interface StatItemProps {
  label: string
  value: string | number
  accent?: string
}
const StatItem: React.FC<StatItemProps> = ({ label, value, accent = '#111827' }) => (
  <div
    style={{
      padding: '8px 12px',
      background: t.bgStat,
      border: `1px solid ${t.border}`,
      borderRadius: t.radiusSm,
    }}>
    <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: t.textMuted, marginBottom: 2 }}>
      {label}
    </div>
    <div style={{ fontSize: 13, fontWeight: 700, color: accent }}>{value}</div>
  </div>
)

@inject(Stores.FeeGenerateStore, Stores.FeeStore)
@observer
class BatchManagementDetail extends AppComponentListBase<IProps, IState> {
  state = {
    maxResultCount: pageSize.pageSize_10,
    skipCount: 0,
    filters: {},
    feeType: undefined,
    toggleModal: false,
    listCompany: [] as any[],
    editModalVisible: false,
    editingItem: null as any,
    editingUnitPrice: null as { item: any; log: any } | null,
    meterLogs: {} as Record<number, any[]>,
    loadingLogIds: [] as number[],
    expandedRowKeys: [] as number[],
  }

  // Điện và nước dùng chung giao diện chi tiết theo dòng đồng hồ
  get isUtilityFee() {
    const { feeTypeId } = this.props.dataSend || {}
    return feeTypeId === generateType.electric || feeTypeId === generateType.water
  }

  getInlineLogs = (record: any) =>
    Array.isArray(record?.feeGenerateFeeDetailLogs) && record.feeGenerateFeeDetailLogs.length
      ? record.feeGenerateFeeDetailLogs
      : null

  getMeterLogs = (record: any) => this.getInlineLogs(record) || this.state.meterLogs[record?.id] || []

  loadMeterLogs = async (record: any) => {
    const id = record?.id
    if (!id || this.getInlineLogs(record) || this.state.loadingLogIds.includes(id)) return
    this.setState((prev) => ({ loadingLogIds: [...prev.loadingLogIds, id] }))
    try {
      const logs = await this.props.feeGenerateStore.getFeeDetailLogs(id)
      this.setState((prev) => ({ meterLogs: { ...prev.meterLogs, [id]: logs } }))
    } finally {
      this.setState((prev) => ({ loadingLogIds: prev.loadingLogIds.filter((x) => x !== id) }))
    }
  }

  handleExpand = (expanded: boolean, record: any) => {
    this.setState((prev) => ({
      expandedRowKeys: expanded
        ? [...prev.expandedRowKeys, record.id]
        : prev.expandedRowKeys.filter((key) => key !== record.id),
    }))
    if (expanded) this.loadMeterLogs(record)
  }

  get currentPage() {
    return Math.floor(this.state.skipCount / this.state.maxResultCount) + 1
  }

  async componentDidMount() {
    this.getListCompany()
  }

  async componentDidUpdate(prevProps: IProps) {
    if (this.props.dataSend.id !== prevProps.dataSend.id) {
      this.setState({ expandedRowKeys: [] })
      await this.getAll()
    }
  }

  getListCompany = async () => {
    const listCompany = await cardbuidingService.getListCompany()
    this.setState({ listCompany })
  }

  getAll = async () => {
    const { feeGenerateStore, dataSend } = this.props
    const params = {
      FeeGenerateId: dataSend.id,
      maxResultCount: this.state.maxResultCount,
      skipCount: this.state.skipCount,
      ...this.state.filters,
    }
    await feeGenerateStore.GetAllDetail(params)
    await feeGenerateStore.getOverviewDetail(params)
    // Bỏ cache dòng đồng hồ để hiển thị đơn giá/thành tiền mới sau khi sửa
    this.setState({ feeType: feeGenerateStore.pagedBatchResult.items, meterLogs: {} })

    if (this.isUtilityFee) {
      const items: any[] = feeGenerateStore.pagedBatchResult.items || []
      items
        .filter((item) => this.state.expandedRowKeys.includes(item.id))
        .forEach((item) => this.loadMeterLogs(item))
    }
  }

  handleTableChange = (pagination: any) => {
    this.setState(
      { skipCount: (pagination.current - 1) * this.state.maxResultCount! },
      async () => await this.getAll()
    )
  }

  delete = async (id: number) => {
    confirm({
      title: LNotification('DO_YOU_WANT_TO_DELETE_THIS_ITEM'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        await this.props.feeGenerateStore.delete({ id })
        await this.getAll()
      },
    })
  }

  cofirmFeeGenerate = async () => {
    confirm({
      title: LNotification('DO_YOU_WANT_TO_CONFIRM_THIS_ITEM'),
      content: LNotification('FEESTATEMENT_GENERATE_CONFIRM_ITEM_TO_DO'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: async () => {
        this.props.feeGenerateStore.cofirm(this.props.dataSend.id)
        this.handleTableChange({ current: 1 })
      },
    })
  }

  handleSearch = (name: string, value: any) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value }, skipCount: 0 }, async () => {
      await this.getAll()
    })
  }

  handleExportFees = async (feeGenerateId?: any) => {
    await this.props.feeGenerateStore.exportFeeGenerate({ feeGenerateId })
  }

  handleSaveEdit = async (values: { id: number; totalAmount: number; vatAmount: number }) => {
    await this.props.feeGenerateStore.updateFeeGenerateFeeDetailAmount(values)
    this.setState({ editModalVisible: false, editingItem: null })
    await this.getAll()
  }

  // Sửa đơn giá điện/nước theo từng dòng đồng hồ (FeeGenerate.UpdateUtilityUnitPrice)
  handleSaveUnitPrice = async (values: UpdateUtilityUnitPriceBody) => {
    await this.props.feeGenerateStore.updateUtilityUnitPrice(values)
    this.setState({ editingUnitPrice: null })
    await this.getAll()
  }

  renderActionGroups = () => {
    const { dataSend, feeGenerateStore } = this.props
    const showPdfBtn =
      dataSend.feeTypeId === generateType.OvertimeElectricity ||
      dataSend.feeTypeId === generateType.management ||
      dataSend.feeTypeId === generateType.rent

    return (
      <div style={{ display: 'flex', gap: 8, marginRight: 8 }}>
        {showPdfBtn && (
          <Button
            type="primary"
            onClick={() => this.setState({ toggleModal: !this.state.toggleModal })}>
            {this.L('BTN_PRINT_PDF')}
          </Button>
        )}
        <Button
          type="primary"
          shape="circle"
          onClick={() => this.handleExportFees(dataSend.id)}
          icon={<ExcelIcon />}
          disabled={!feeGenerateStore.pagedBatchResult.totalCount}
        />
      </div>
    )
  }

  updateSearch = debounce((name: string, value: any) => {
    const { filters } = this.state
    this.setState({ filters: { ...filters, [name]: value } })
  }, 300)

  buildColumns = () => {
    const { dataSend } = this.props

    let cols: any[] = []
    if (dataSend.targetSource === targetSourceKeys.import) {
      cols = columnsFeeImport({
        title: L('GEN_FEE_UNIT'),
        dataIndex: 'fullUnitCode',
        key: 'fullUnitCode',
        width: 130,
        ellipsis: true,
        render: (fullUnitCode: any) => <div >{fullUnitCode ?? '—'}</div>,
      })
    } else {
      type ColConfig = [
        builder: (col?: any) => any[],
        dataIndex: string,
        width: number,
        title: string,
      ]

      const CONFIG: Record<number, ColConfig> = {
        [generateType.management]: [columnsFeeManagement, 'referenceNumber', 155, L('GEN_FEE_CODE_CONTRACT')],
        [generateType.electric]: [columnsFeeWaterElectric, 'referenceNumber', 155, L('GEN_FEE_CODE_CONTRACT')],
        [generateType.water]: [columnsFeeWaterElectric, 'referenceNumber', 155, L('GEN_FEE_CODE_CONTRACT')],
        [generateType.rent]: [columnsFeeRent, 'referenceNumber', 155, L('GEN_FEE_CODE_CONTRACT')],
        [generateType.OvertimeElectricity]: [columnOverTimeElectric, 'referenceNumber', 155, L('GEN_FEE_CODE_CONTRACT')],
      }

      const [builder, dataIndex, width, title] =
        CONFIG[dataSend.feeTypeId] ?? [columnParking, 'referenceNumber', 155, L('GEN_FEE_CODE_CONTRACT')]

      cols = builder({
        title,
        dataIndex,
        key: dataIndex,
        width,
        ellipsis: true,
        render: (val: any) => <div >{val ?? '—'}</div>,
      })
    }

    const showEditAction = true // theo yêu cầu: trạng thái nào cũng sẽ dược edit
    // [
    //   statusGenFeeKeys.Ddraft,
    //   statusGenFeeKeys.failed,
    //   statusGenFeeKeys.readyForConfirm
    // ].includes(dataSend.statusId)

    const hasDeletePermission = this.isGranted(appPermissions.feeGenerate.delete)
    // Điện/nước chỉ sửa đơn giá theo từng dòng đồng hồ (bảng mở rộng), không sửa ở dòng khoản phí
    const canEditFeeDetail = this.isGranted(appPermissions.feeGenerate.update) && !this.isUtilityFee

    if (showEditAction) {
      cols.push({
        title: L('ACTIONS'),
        key: 'actions',
        width: 80,
        fixed: 'right' as const,
        align: 'center' as const,
        render: (_: any, item: any) => (
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            {canEditFeeDetail && (
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                title={L('BTN_EDIT') || 'Edit'}
                onClick={() => this.setState({ editModalVisible: true, editingItem: item })}>
              </Button>
            )}
            {hasDeletePermission && item.isActive === true && (
              <Button
                type="link"
                danger
                size="small"
                icon={<DeleteOutlined />}
                title={L('BTN_DELETE_FEE_DETAIL')}
                onClick={() => this.delete(item.id)}>
              </Button>
            )}
          </div>
        )
      })
    }

    return cols
  }

  renderExpandedMeterLogs = (record: any) => {
    const logs = this.getMeterLogs(record)
    const loadingLogs = this.state.loadingLogIds.includes(record?.id)
    const canEditUnitPrice = this.isGranted(appPermissions.feeGenerate.update) && record.isActive === true
    const logColumns: any[] = [
      {
        title: L('METER_CODE') || 'Mã đồng hồ',
        dataIndex: 'meterCode',
        key: 'meterCode',
        render: (text: string, log: any) => (
          <span>
            <strong>{text || log.meterName || '-'}</strong>
            {log.serialNumber && <span className="text-gray-500 text-xs ml-1">({log.serialNumber})</span>}
          </span>
        )
      },
      {
        title: L('METER_NAME') || 'Tên đồng hồ',
        dataIndex: 'meterName',
        key: 'meterName',
        render: (text: string) => text || '-'
      },
      {
        title: L('GEN_FEE_OLD_INDEX'),
        dataIndex: 'fromIndex',
        key: 'fromIndex',
        render: (val: any) => (val != null ? formatNumber(val) : '-')
      },
      {
        title: L('GEN_FEE_NEW_INDEX'),
        dataIndex: 'toIndex',
        key: 'toIndex',
        render: (val: any) => (val != null ? formatNumber(val) : '-')
      },
      {
        title: L('GEN_FEE_TOTAL_USE'),
        dataIndex: 'quantity',
        key: 'quantity',
        render: (val: any) => (val != null ? formatNumber(val) : '-')
      },
      {
        title: L('GEN_FEE_UNIT_PRICE'),
        dataIndex: 'unitPrice',
        key: 'unitPrice',
        align: 'right' as const,
        render: (val: any) => (val != null ? formatNumber(val) : '-')
      },
      {
        title: L('GEN_FEE_TOTA_AMOUNT'),
        dataIndex: 'totalAmount',
        key: 'totalAmount',
        align: 'right' as const,
        render: (val: any) => (val != null ? formatNumber(val) : '-')
      }
    ]

    if (canEditUnitPrice) {
      logColumns.push({
        title: L('ACTIONS'),
        key: 'actions',
        width: 80,
        align: 'center' as const,
        render: (_: any, log: any) =>
          log.id ? (
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              title={L('EDIT_UTILITY_UNIT_PRICE') || 'Sửa đơn giá'}
              onClick={() => this.setState({ editingUnitPrice: { item: record, log } })}
            />
          ) : null
      })
    }

    return (
      <Table
        columns={logColumns}
        dataSource={logs}
        loading={loadingLogs}
        pagination={false}
        rowKey={(log: any) => log.id || log.unitMeterElectricityId || log.unitMeterWaterId}
        size="small"
        bordered
      />
    )
  }

  public render() {
    const {
      dataSend,
      feeGenerateStore,
      feeGenerateStore: { pagedBatchResult, feeGenOverview },
    } = this.props

    // ── Status tag for title ──────────────────────────────────────────────────
    const statusItem = statusGenerateFee.find((s) => s.value === dataSend?.statusId)

    const handleClose = () => {
      this.props.onCancel()
      this.setState({ skipCount: 0 })
    }

    const drawerTitle = (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Button
          type="text"
          size="small"
          onClick={handleClose}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '0 6px',
            color: t.textMuted,
            fontWeight: 500,
            fontSize: 13,
          }}>
          <span style={{ fontSize: 14, lineHeight: 1 }}>←</span>
          {L('BTN_BACK')}
        </Button>
        <span style={{ width: 1, height: 16, background: t.border, flexShrink: 0 }} />
        <span style={{ fontWeight: 600, fontSize: 14 }}>
          {dataSend.title}
          {(dataSend.feeTypeName || dataSend.feePeriodName) && (
            <span style={{ fontWeight: 400, color: t.textMuted, marginLeft: 8 }}>
              ({[dataSend.feeTypeName, dataSend.feePeriodName].filter(Boolean).join(' - ')})
            </span>
          )}
        </span>
        {statusItem && (
          <Tag
            style={{
              color: statusItem.color,
              backgroundColor: statusItem.backgroundColor,
              border: 'none',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 600,
              margin: 0,
            }}>
            {statusItem.label}
          </Tag>
        )}
      </div>
    )

    // ── Summary stats ─────────────────────────────────────────────────────────
    const summaryStats = (
      <Row gutter={[8, 8]}>
        <Col xs={12} sm={8}>
          <StatItem
            label={L('GEN_BATCH_AVALIABLE_TOTAL')}
            value={`${formatNumber(feeGenOverview?.totalCountAvailable)} / ${formatNumber(feeGenOverview?.totalUnitFee)}`}
          />
        </Col>
        <Col xs={12} sm={8}>
          <StatItem
            label={L('GEN_BATCH_TOTAL_DEBT')}
            value={formatNumber(feeGenOverview?.totalUnitFee)}
            accent={t.danger}
          />
        </Col>
      </Row>
    )

    // ── Filters ───────────────────────────────────────────────────────────────
    const filterComponent = (
      <Row gutter={[16, 8]}>
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('FILTER_KEYWORD')}</FilterLabel>
          <Search
            onChange={(e) => this.updateSearch('keyword', e.target?.value)}
            placeholder={L('GEN_FEE_BATCH_DETAI_PLACEHOLDER')}
            onSearch={(value) => this.handleSearch('keyword', value)}
          />
        </Col>
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('GEN_FEE_BATCH_DETAI_GEN_STATUS')}</FilterLabel>
          <Select
            showSearch
            allowClear
            filterOption={false}
            onChange={(value) => this.handleSearch('IsAvailable', value)}
            style={{ width: '100%' }}>
            {this.renderOptions(feeAvailableStatus)}
          </Select>
        </Col>
        {/* <Col xs={24} sm={6}>
          <FilterLabel>{this.L('GEN_FEE_BATCH_DETAI_FEE_STATUS')}</FilterLabel>
          <Select
            allowClear
            onChange={(value) => this.handleSearch('isActive', value)}
            style={{ width: '100%' }}>
            {this.renderOptions(activeStatus)}
          </Select>
        </Col> */}
        <Col xs={24} sm={6}>
          <FilterLabel>{this.L('FILTER_COMPANY')}</FilterLabel>
          <Select
            mode="multiple"
            placeholder={this.L('FILTER_COMPANY')}
            style={{ width: '100%' }}
            filterOption={filterOptions}
            onChange={(value) => this.handleSearch('companyIds', value)}>
            {this.renderOptions(this.state.listCompany)}
          </Select>
        </Col>
      </Row>
    )

    return (
      <CustomDrawer
        fullWidth
        titlePro={drawerTitle}
        visible={this.props.visible}
      // onClose={handleClose}
      >
        {summaryStats}
        <DataTable
          extraFilterComponent={filterComponent}
          onRefresh={this.getAll}
          title={this.L('GEN_FEE_LIST')}
          pagination={{
            pageSize: this.state.maxResultCount,
            current: this.currentPage,
            total: pagedBatchResult === undefined ? 0 : pagedBatchResult.totalCount,
            onChange: this.handleTableChange,
          }}
          createPermission={appPermissions.feeGenerate.create}
          actionGroups={this.renderActionGroups}>
          <Table
            size="middle"
            className="custom-ant-table custom-ant-row"
            columns={this.buildColumns()}
            loading={feeGenerateStore.isLoading}
            rowKey={(record: any) => record.id}
            scroll={{ x: 1200, y: 800, scrollToFirstRowOnChange: true }}
            pagination={false}
            dataSource={pagedBatchResult.items || []}
            expandable={
              this.isUtilityFee
                ? {
                  expandedRowRender: this.renderExpandedMeterLogs,
                  expandedRowKeys: this.state.expandedRowKeys,
                  onExpand: this.handleExpand,
                }
                : undefined
            }
          />
        </DataTable>

        <ExportFeeModal
          id={dataSend.id}
          generateType={dataSend.feeTypeId}
          listCompany={this.state.listCompany}
          filters={this.state.filters}
          visible={this.state.toggleModal}
          onCancel={() => this.setState({ toggleModal: !this.state.toggleModal })}
          feeGenerateStore={this.props.feeGenerateStore}
        />

        <EditFeeDetailModal
          visible={this.state.editModalVisible}
          item={this.state.editingItem}
          onCancel={() => this.setState({ editModalVisible: false, editingItem: null })}
          onSave={this.handleSaveEdit}
        />

        <EditUtilityUnitPriceModal
          visible={!!this.state.editingUnitPrice}
          item={this.state.editingUnitPrice?.item}
          log={this.state.editingUnitPrice?.log}
          onCancel={() => this.setState({ editingUnitPrice: null })}
          onSave={this.handleSaveUnitPrice}
        />
      </CustomDrawer>
    )
  }
}

export default BatchManagementDetail
