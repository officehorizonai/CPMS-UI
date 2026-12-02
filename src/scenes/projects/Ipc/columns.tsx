import { Tag } from 'antd'
import { IpcSyncStatusEnum } from '@lib/enum'
import { L } from '@lib/abpUtility'
import { ColumnsType } from 'antd/lib/table'
import { formatNumber } from '@lib/helper'

export const getColumns = (codeColumn: any): ColumnsType<any> => {
  return [
    codeColumn,

    {
      title: L('COMPANY_NAME'),
      dataIndex: ['company', 'companyName'],
      key: 'companyName',
      width: 170,
      render: (text: string, item: any) => item.company?.companyName || text
    },
    {
      title: L('LEASE_AGREEMENT'),
      dataIndex: 'leaseAgreement',
      key: 'leaseAgreementCode',
      width: 130,
      render: (text: string, item: any) => item?.leaseAgreement?.referenceNumber
    },
    {
      title: L('PERIOD'),
      dataIndex: ['package', 'name'],
      key: 'packageName',
      width: 90,
      render: (text: string, item: any) => item.package?.name || text
    },
    {
      title: L('TO_AMOUNT'),
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 120,
      align: 'right',
      render: (val: number) => formatNumber(val)
    },
    {
      title: L('VAT_AMOUNT'),
      dataIndex: 'totalVatAmount',
      key: 'totalVatAmount',
      width: 120,
      align: 'right',
      render: (val: number) => formatNumber(val)
    },
    {
      title: L('TOTAL_AMOUNT_INCLUDE_VAT'),
      dataIndex: 'totalAmountIncludeVat',
      key: 'totalAmountIncludeVat',
      width: 120,
      align: 'right',
      render: (val: number) => formatNumber(val)
    },
    {
      title: L('SYNC_SAP_STATUS'),
      dataIndex: 'syncStatus',
      key: 'syncStatus',
      width: 120,
      render: (syncStatus: any) => {
        switch (syncStatus) {
          case IpcSyncStatusEnum.Synced:
            return <Tag color="success">{L('COMPANY_SAP_SYNCED')}</Tag>
          case IpcSyncStatusEnum.Failed:
            return <Tag color="error">{L('SYNC_FAILED')}</Tag>
          case IpcSyncStatusEnum.Cancelled:
            return <Tag color="warning">{L('SYNC_CANCELLED')}</Tag>
          case IpcSyncStatusEnum.Draft:
          default:
            return <Tag color="default">{L('SYNC_DRAFT')}</Tag>
        }
      }
    }
  ]
}
