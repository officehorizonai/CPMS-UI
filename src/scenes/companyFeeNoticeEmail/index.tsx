import React from 'react'
import { Button, Card, Col, Input, Row, Table } from 'antd'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import AppComponentBase from '@components/AppComponentBase'
import NoRole from '@components/ComponentNoRole'
import { L, isGranted } from '@lib/abpUtility'
import { appPermissions } from '@lib/appconst'
import companyFeeNoticeEmailService, {
  CompanyFeeNoticeEmailSettingListItem
} from '@services/project/companyFeeNoticeEmailService'
import { getColumns } from './columns'
import CompanyFeeNoticeEmailModal from './components/CompanyFeeNoticeEmailModal'

interface State {
  loading: boolean
  listData: CompanyFeeNoticeEmailSettingListItem[]
  keyword: string
  modalVisible: boolean
  editingRecord: CompanyFeeNoticeEmailSettingListItem | null
}

class CompanyFeeNoticeEmailPage extends AppComponentBase<{}, State> {
  state: State = {
    loading: false,
    listData: [],
    keyword: '',
    modalVisible: false,
    editingRecord: null
  }

  componentDidMount() {
    if (this.isGranted(appPermissions.company.readDetail)) {
      this.getAll()
    }
  }

  getAll = async () => {
    try {
      this.setState({ loading: true })
      const res = await companyFeeNoticeEmailService.getFeeNoticeEmailSettings()
      this.setState({ listData: res || [] })
    } catch (err) {
      console.error(err)
    } finally {
      this.setState({ loading: false })
    }
  }

  handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    this.setState({ keyword: e.target.value })
  }

  handleOpenCreateModal = () => {
    this.setState({ editingRecord: null, modalVisible: true })
  }

  handleOpenEditModal = (record: CompanyFeeNoticeEmailSettingListItem) => {
    this.setState({ editingRecord: record, modalVisible: true })
  }

  handleDelete = async (record: CompanyFeeNoticeEmailSettingListItem) => {
    try {
      this.setState({ loading: true })
      await companyFeeNoticeEmailService.updateFeeNoticeEmailSetting({
        companyId: record.companyId,
        feeNoticeAdditionalEmails: []
      })
      await this.getAll()
    } catch (err) {
      console.error(err)
      this.setState({ loading: false })
    }
  }

  handleModalCancel = () => {
    this.setState({ modalVisible: false, editingRecord: null })
  }

  handleModalSuccess = () => {
    this.setState({ modalVisible: false, editingRecord: null })
    this.getAll()
  }

  getFilteredData = () => {
    const { listData, keyword } = this.state
    if (!keyword || !keyword.trim()) return listData
    const kw = keyword.trim().toLowerCase()
    return listData.filter(
      (item) =>
        (item.companyCode && item.companyCode.toLowerCase().includes(kw)) ||
        (item.companyName && item.companyName.toLowerCase().includes(kw)) ||
        (item.feeNoticeAdditionalEmails &&
          item.feeNoticeAdditionalEmails.some((email) => email.toLowerCase().includes(kw)))
    )
  }

  render() {
    if (!this.isGranted(appPermissions.company.readDetail)) {
      return <NoRole />
    }

    const { loading, keyword, modalVisible, editingRecord, listData } = this.state
    const filteredData = this.getFilteredData()
    const configuredCompanyIds = listData.map((item) => item.companyId)

    const columns = getColumns({
      onEdit: this.handleOpenEditModal,
      onDelete: this.handleDelete
    })

    return (
      <Card bordered={false}>
        <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
          <Col span={18}>
            <h2>{L('COMPANY_FEE_NOTICE_EMAIL_SETTING')}</h2>
          </Col>
          <Col span={6} style={{ textAlign: 'right' }}>
            {isGranted(appPermissions.company.update) && (
              <Button type="primary" icon={<PlusOutlined />} onClick={this.handleOpenCreateModal}>
                {L('ADD_NEW') || 'Thêm mới'}
              </Button>
            )}
          </Col>
        </Row>

        <Row style={{ marginBottom: 16 }}>
          <Col span={8}>
            <Input
              placeholder={L('SEARCH_BY_COMPANY_CODE_OR_NAME')}
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={this.handleSearch}
              allowClear
            />
          </Col>
        </Row>

        <Table
          rowKey="companyId"
          className="custom-ant-table custom-ant-row"
          columns={columns}
          dataSource={filteredData}
          loading={loading}
          scroll={{ x: true }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} ${L('OF') || 'trong'} ${total} ${L('ITEMS') || 'mục'}`
          }}
        />

        <CompanyFeeNoticeEmailModal
          visible={modalVisible}
          onCancel={this.handleModalCancel}
          onSuccess={this.handleModalSuccess}
          editingRecord={editingRecord}
          configuredCompanyIds={configuredCompanyIds}
        />
      </Card>
    )
  }
}

export default CompanyFeeNoticeEmailPage
