import React, { useEffect, useState } from 'react'
import { Col, Form, Row, Card, Button, Table, Select, Tag, Modal, Input, Tabs, Typography } from 'antd'
import withRouter from '@components/Layout/Router/withRouter'
import AppConsts, { appPermissions } from '@lib/appconst'
import { inject, observer } from 'mobx-react'
import { isGranted, L, LNotification } from '@lib/abpUtility'
import WrapPageScroll from '@components/WrapPageScroll'
import { validateMessages } from '@lib/validation'
import IpcStore from '@stores/project/ipcStore'
import Stores from '@stores/storeIdentifier'
import NoRole from '@components/ComponentNoRole'
import { formatNumber, renderDate, filterOptions, calculateDuration, renderDateTime } from '@lib/helper'
import dayjs from 'dayjs'
import ProjectStore from '@stores/project/projectStore'
import CompanyStore from '@stores/project/companyStore'
import PackageFeeStore from '@stores/fee/packageFeeStore'
import ContractOfficeStore from '@stores/project/contractOfficeStore'
import { SyncOutlined } from '@ant-design/icons'
import { IpcSyncStatusEnum } from '@lib/enum'
import FormInput from '@components/FormItem/FormInput'
import FormTextArea from '@components/FormItem/FormTextArea'
import FormDatePicker from '@components/FormItem/FormDatePicker'

const { align } = AppConsts

export interface IDetailProps {
  navigate: any
  params: any
  ipcStore: IpcStore
  projectStore: ProjectStore
  companyStore: CompanyStore
  packageFeeStore: PackageFeeStore
  contractOfficeStore: ContractOfficeStore
}

const SAP_STATUS_CONFIG: Record<number, { color: string; label: string }> = {
  [IpcSyncStatusEnum.Synced]: { color: 'success', label: 'COMPANY_SAP_SYNCED' },
  [IpcSyncStatusEnum.Failed]: { color: 'error', label: 'SYNC_FAILED' },
  [IpcSyncStatusEnum.Cancelled]: { color: 'warning', label: 'SYNC_CANCELLED' },
  [IpcSyncStatusEnum.Draft]: { color: 'default', label: 'SYNC_DRAFT' }
}

const IpcDetail: React.FC<IDetailProps> = observer((props) => {
  const { navigate, params, ipcStore, projectStore, companyStore, packageFeeStore, contractOfficeStore } = props

  const [form] = Form.useForm()
  const [tabActiveKey, setTabActiveKey] = useState('tabInfo')
  const [syncHistoryModalData, setSyncHistoryModalData] = useState<any>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [descriptions, setDescriptions] = useState<Record<number, string>>({})
  const [detailBillingInfos, setDetailBillingInfos] = useState<Record<number, string>>({})
  const lsProjectId = localStorage.getItem('projectId')

  const getDetail = async () => {
    if (!params.id) {
      ipcStore.clearFeeDetails()
      ipcStore.clearEditData()
      setSelectedRowKeys([])
      setDescriptions({})
      setDetailBillingInfos({})
      return
    }

    await ipcStore.getDetail({ id: Number(params.id) })
    const data = ipcStore.editData
    if (!data) return

    form.setFieldsValue({ ...data })
    setSelectedRowKeys(data.feeDetailIds || data.details?.map((d: any) => d.feeDetailId) || [])

    const descMap: Record<number, string> = {}
    const billingInfoMap: Record<number, string> = {}
    data.details?.forEach((detail: any) => {
      if (detail.feeDetailId) {
        descMap[detail.feeDetailId] = detail.description || detail.itemDescription || ''
        billingInfoMap[detail.feeDetailId] = detail.billingInformation || ''
      }
    })
    setDescriptions(descMap)
    setDetailBillingInfos(billingInfoMap)

    if (data.leaseAgreementId && data.packageId) {
      await ipcStore.getAvailableFeeDetailsForIpc(data.leaseAgreementId, data.packageId)
    }
  }

  useEffect(() => {
    const init = async () => {
      isGranted(appPermissions.ipc.detail) && (await getDetail())
      projectStore.filterOptions({ keyword: '' })
      packageFeeStore.filterOption({ keyword: '' })
      companyStore.filterOptions({ keyword: '', projectId: lsProjectId ? Number(lsProjectId) : undefined })
      contractOfficeStore.getAll({ maxResultCount: 1000, companyId: form.getFieldValue('companyId'), isCurrent: true })
    }
    init()
  }, [])

  const { syncStatus, sapIpcNumber } = ipcStore.editData || {}
  const isLocked =
    !!sapIpcNumber && (syncStatus === IpcSyncStatusEnum.Synced || syncStatus === IpcSyncStatusEnum.Cancelled)

  const details = ipcStore.editData?.details || []
  const { isLoading, availableFeeDetails } = ipcStore
  const uniqueFeeDetails = isLocked
    ? details
    : [
      ...details,
      ...availableFeeDetails.filter((item: any) => !details.some((d: any) => d.feeDetailId === item.feeDetailId))
    ]

  const feeDetailGroups: Record<string, any[]> = uniqueFeeDetails.reduce((acc: Record<string, any[]>, item: any) => {
    const key = item.feeTypeId ?? 'other'
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {})

  const buildPayload = (values: any) => {
    const detailsPayload = selectedRowKeys.map((key) => {
      const feeDetailId = Number(key)
      const record = uniqueFeeDetails.find((d: any) => d.feeDetailId === feeDetailId)
      const defaultDesc = record
        ? record.description || record.itemDescription || `${record.feeTypeName || ''} - ${record.fullUnitCode || ''}`
        : ''
      return {
        feeDetailId,
        description: descriptions[feeDetailId] !== undefined ? descriptions[feeDetailId] : defaultDesc,
        billingInformation: detailBillingInfos[feeDetailId] || undefined
      }
    })

    const common = {
      description: values.description || undefined,
      billingInformation: values.billingInformation || undefined,
      billingDate: values.billingDate,
      details: detailsPayload
    }

    return params.id
      ? { id: Number(params.id), ...common }
      : {
        companyId: values.companyId,
        packageId: values.packageId,
        leaseAgreementId: values.leaseAgreementId,
        ipcNumber: values.ipcNumber || undefined,
        ...common
      }
  }

  const onSave = () => {
    form.validateFields().then(async (values: any) => {
      await ipcStore.CreateOrUpdate(buildPayload(values))
      navigate(-1)
    })
  }

  const onSyncToSap = () => {
    Modal.confirm({
      title: LNotification('CONFIRM_SYNC_SAP'),
      okText: L('BTN_CONFIRM'),
      cancelText: L('_NO'),
      onOk: async () => {
        const values = await form.validateFields()
        await ipcStore.CreateOrUpdate(buildPayload(values))
        const { editData } = ipcStore
        if (!editData?.id) return
        switch (editData.syncStatus) {
          case IpcSyncStatusEnum.Draft:
          case IpcSyncStatusEnum.Failed:
            await ipcStore.syncCreateToSap(editData.id)
            break
          case IpcSyncStatusEnum.Synced:
          case IpcSyncStatusEnum.Cancelled:
            await ipcStore.syncUpdateToSap(editData.id)
            break
        }
        await getDetail()
      }
    })
  }

  const renderSapStatus = () => {
    const { editData } = ipcStore
    const status = editData?.syncStatus
    const sapNum = editData?.sapIpcNumber ? `— ${editData.sapIpcNumber}` : ''
    const { color, label } = SAP_STATUS_CONFIG[status] ?? { color: 'default', label: 'SYNC_DRAFT' }

    return (
      <Row gutter={[16, 8]} style={{ marginBottom: 8 }}>
        <Col>
          <Tag color={color}>
            {L(label)} {sapNum}
          </Tag>
        </Col>
        {isGranted(appPermissions.ipc.sap) && (
          <Col>
            <Button icon={<SyncOutlined />} size="small" loading={isLoading} onClick={onSyncToSap} shape="round">
              {status === IpcSyncStatusEnum.Synced ? L('BTN_SYNC_RESYNC_SAP') : L('COMPANY_BTN_SYNC_SAP')}
            </Button>
          </Col>
        )}
      </Row>
    )
  }

  const renderActions = (loading: boolean) => (
    <Row>
      <Col span={24}>
        <Button className="mr-1" onClick={() => navigate(-1)} shape="round">
          {L('BTN_CANCEL')}
        </Button>
        {isGranted(appPermissions.ipc.update) && (
          <Button type="primary" onClick={onSave} loading={loading} shape="round">
            {L('BTN_SAVE')}
          </Button>
        )}
      </Col>
    </Row>
  )

  const { companyOptions } = companyStore
  const { packageOptions } = packageFeeStore
  const { contractOffices } = contractOfficeStore

  const detailColumns = [
    {
      title: L('DESCRIPTION'),
      dataIndex: 'description',
      key: 'description',
      width: 120,
      render: (_: any, record: any) =>
        record.description || record.itemDescription || `${record.feeTypeName || ''} - ${record.fullUnitCode || ''}`
    },
    {
      title: L('CONTRACT_BILLING_INFORMATION'),
      dataIndex: 'billingInformation',
      key: 'billingInformation',
      width: 140,
      render: (_: any, record: any) => {
        const { feeDetailId } = record
        const value =
          detailBillingInfos[feeDetailId] !== undefined
            ? detailBillingInfos[feeDetailId]
            : record.billingInformation || ''
        return selectedRowKeys.includes(feeDetailId) ? (
          <Input.TextArea
            value={value}
            autoSize={{ minRows: 1, maxRows: 3 }}
            disabled={params.id ? !isGranted(appPermissions.ipc.update) : false}
            onChange={(e) => setDetailBillingInfos((prev) => ({ ...prev, [feeDetailId]: e.target.value }))}
          />
        ) : (
          value
        )
      }
    },
    {
      title: L('FROM_DATE'),
      align: align.center,
      dataIndex: 'fromDate',
      key: 'fromDate',
      width: 80,
      render: (v: any) => renderDate(v)
    },
    {
      title: L('TO_DATE'),
      align: align.center,
      dataIndex: 'toDate',
      key: 'toDate',
      width: 80,
      render: (v: any) => renderDate(v)
    },
    {
      title: L('UNIT_PRICE'),
      align: align.right,
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 100,
      render: (v: any) => formatNumber(v)
    },
    {
      title: L('AMOUNT'),
      dataIndex: 'totalUsed',
      key: 'totalUsed',
      width: 90,
      align: align.right,
      render: (totalUsed: any, record: any) => {
        if (totalUsed) return formatNumber(totalUsed)
        const duration =
          record.fromDate && record.toDate
            ? calculateDuration(record.fromDate, dayjs(record.toDate))
            : { months: 0, days: 0 }
        return `${formatNumber(duration.months)} ${L('MONTHS')}${duration.days ? ` ${formatNumber(duration.days)} ${L('DAYS')}` : ''
          }`
      }
    },
    {
      title: L('METER_PRECENT_VAT'),
      dataIndex: 'vatPercentage',
      key: 'vatPercentage',
      width: 50,
      align: align.right,
      render: (v: any) => `${formatNumber(v)}%`
    },
    {
      title: L('TOTAL_AMOUNT'),
      align: align.right,
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 100,
      render: (v: any) => formatNumber(Math.round(v ?? 0))
    },
    {
      title: L('TOTAL_AMOUNT_VAT'),
      dataIndex: 'totalAmountIncludeVat',
      key: 'totalAmountIncludeVat',
      width: 100,
      align: align.right,
      render: (v: any) => formatNumber(Math.round(v ?? 0))
    }
  ]

  return isGranted(appPermissions.ipc.detail) ? (
    <Card bordered={false} style={{ minHeight: 700 }}>
      <WrapPageScroll renderActions={() => renderActions(isLoading)}>
        {params.id && renderSapStatus()}
        <Tabs
          activeKey={tabActiveKey}
          onChange={async (key) => {
            setTabActiveKey(key)
            if (key === 'tabSyncHistory' && params.id) await ipcStore.getSyncHistory(Number(params.id))
          }}>
          <Tabs.TabPane tab={L('COMPANY_TAB_INFO')} key="tabInfo">
            <Form
              form={form}
              layout="vertical"
              validateMessages={validateMessages}
              size="middle"
              onValuesChange={(changedValues, allValues) => {
                if (changedValues.companyId !== undefined) {
                  form.setFieldsValue({ leaseAgreementId: undefined })
                  allValues.leaseAgreementId = undefined
                  contractOfficeStore.getAll({ maxResultCount: 1000, companyId: allValues.companyId, isCurrent: true })
                }
                if (changedValues.packageId !== undefined || changedValues.leaseAgreementId !== undefined) {
                  const { packageId, leaseAgreementId } = allValues
                  packageId && leaseAgreementId
                    ? ipcStore.getAvailableFeeDetailsForIpc(leaseAgreementId, packageId)
                    : ipcStore.clearFeeDetails()
                }
                if (!allValues.packageId || !allValues.leaseAgreementId) ipcStore.clearFeeDetails()
              }}>
              <Row gutter={[16, 0]}>
                <Col sm={6}>
                  <FormInput disabled label="IPC_NUMBER" name="ipcNumber" />
                </Col>
                <Col sm={{ span: 6 }}>
                  <Form.Item label={L('COMPANY')} name="companyId" rules={[{ required: true }]}>
                    <Select
                      showSearch
                      allowClear
                      className="full-width"
                      disabled={!!params.id}
                      filterOption={filterOptions}
                      onSearch={(keyword) =>
                        companyStore.filterOptions({
                          keyword,
                          projectId: lsProjectId ? Number(lsProjectId) : undefined
                        })
                      }>
                      {companyOptions?.map((item: any) => (
                        <Select.Option key={item.id} value={item.id}>
                          {item.name}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col sm={{ span: 6 }}>
                  <Form.Item label={L('CONTRACT_NUMBER')} rules={[{ required: true }]} name="leaseAgreementId">
                    <Select
                      showSearch
                      allowClear
                      className="full-width"
                      disabled={!!params.id}
                      filterOption={filterOptions}
                      onSearch={(keyword) =>
                        contractOfficeStore.getAll({
                          maxResultCount: 1000,
                          keyword,
                          companyId: form.getFieldValue('companyId'),
                          isCurrent: true
                        })
                      }>
                      {(contractOffices?.items || []).map((item: any, index: number) => (
                        <Select.Option key={index} value={item?.id}>
                          {item.referenceNumber || item.id}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col sm={{ span: 6 }}>
                  <Form.Item label={L('PERIOD')} name="packageId" rules={[{ required: true }]}>
                    <Select
                      showSearch
                      allowClear
                      className="full-width"
                      disabled={!!params.id}
                      filterOption={filterOptions}
                      onSearch={(keyword) => packageFeeStore.filterOption({ keyword })}>
                      {(packageOptions ?? []).map((item: any) => (
                        <Select.Option key={item.id} value={item.id}>
                          {item.name || item.label}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col sm={6}>
                  <FormDatePicker
                    label="BILLING_DATE"
                    name="billingDate"
                    rule={[{ required: true }]}
                    disabled={params.id ? !isGranted(appPermissions.ipc.update) : false}
                    {...{ initialValue: dayjs() }}
                  />
                </Col>
                <Col sm={6}>
                  <FormTextArea
                    label="CONTRACT_BILLING_INFORMATION"
                    name="billingInformation"
                    disabled={params.id ? !isGranted(appPermissions.ipc.update) : false}
                  />
                </Col>
                <Col sm={12}>
                  <FormTextArea
                    label="DESCRIPTION"
                    name="description"
                    disabled={params.id ? !isGranted(appPermissions.ipc.update) : false}
                  />
                </Col>
              </Row>
            </Form>

            <div className="mt-2">
              <div>{L('FEE_DETAILS')}</div>
              {Object.entries(feeDetailGroups).map(([feeTypeId, items]) => (
                <div key={feeTypeId} className="mt-2">
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{items[0]?.feeTypeName}</div>
                  <Table
                    dataSource={items}
                    columns={detailColumns}
                    rowKey={(record: any) => record.feeDetailId}
                    pagination={false}
                    size="small"
                    className="custom-ant-table"
                    loading={isLoading}
                    bordered
                    scroll={{ x: 1550 }}
                    rowSelection={{
                      selectedRowKeys,
                      onChange: (keys: React.Key[]) =>
                        setSelectedRowKeys((prev) => [
                          ...prev.filter((k) => !items.some((i: any) => i.feeDetailId === k)),
                          ...keys
                        ]),
                      getCheckboxProps: () => ({ disabled: isLocked })
                    }}
                  />
                </div>
              ))}
            </div>
          </Tabs.TabPane>

          {params.id && (
            <Tabs.TabPane tab={L('COMPANY_TAB_SYNC_HISTORY')} key="tabSyncHistory">
              <Table
                rowKey="id"
                size="small"
                dataSource={ipcStore.syncHistory}
                pagination={false}
                columns={[
                  { title: L('COMPANY_SYNC_TIME'), dataIndex: 'createdTime', render: (v) => renderDateTime(dayjs(v)) },
                  {
                    title: L('COMPANY_SYNC_STATUS'),
                    dataIndex: 'status',
                    render: (v) => <Tag color="success">{v}</Tag>
                  },
                  { title: L('COMPANY_SAP_PARTNER_NUMBER'), dataIndex: 'responsePayload' },
                  { title: L('COMPANY_SYNC_ATTEMPT'), dataIndex: 'attemptNumber' },
                  {
                    title: '',
                    render: (_, record) => (
                      <Button size="small" onClick={() => setSyncHistoryModalData(record)}>
                        {L('BTN_VIEW')}
                      </Button>
                    )
                  }
                ]}
              />
            </Tabs.TabPane>
          )}
        </Tabs>
      </WrapPageScroll>

      <Modal
        open={!!syncHistoryModalData}
        title={L('COMPANY_SYNC_PAYLOAD')}
        onCancel={() => setSyncHistoryModalData(null)}
        footer={null}
        width={700}>
        <Typography.Text strong>{L('COMPANY_SYNC_REQUEST')}</Typography.Text>
        <pre style={{ maxHeight: 300, overflow: 'auto', background: '#f5f5f5', padding: 8 }}>
          {syncHistoryModalData ? JSON.stringify(JSON.parse(syncHistoryModalData.requestPayload || '{}'), null, 2) : ''}
        </pre>
        <Typography.Text strong>{L('COMPANY_SYNC_RESPONSE')}</Typography.Text>
        <pre style={{ maxHeight: 200, overflow: 'auto', background: '#f5f5f5', padding: 8 }}>
          {syncHistoryModalData?.responsePayload}
        </pre>
      </Modal>
    </Card>
  ) : (
    <NoRole />
  )
})

export default inject(
  Stores.IpcStore,
  Stores.ProjectStore,
  Stores.CompanyStore,
  Stores.PackageFeeStore,
  Stores.ContractOfficeStore
)(withRouter(IpcDetail))
