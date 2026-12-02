import SystemColumn from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { BpType } from '@models/Project/Company/CompanyModel'
import { Tag } from 'antd'
const { align } = AppConsts
const columns = (actionColumn?) => {
  const data = [

    actionColumn,

    {
      title: L('COMPANY_BP_TYPE'),
      dataIndex: 'bpType',
      key: 'bpType',
      width: '15%',
      ellipsis: true,
      render: (bpType) => (
        <div className="text-muted small">
          {bpType === BpType.Personal ? L('COMPANY_BP_PERSONAL') : bpType === BpType.Organization ? L('COMPANY_BP_ORGANIZATION') : L('COMPANY_BP_INTERNAL')}
        </div>
      )
    },
    {
      title: L('COMPANY_CONTACT'),
      dataIndex: 'primaryPhone',
      key: 'primaryPhone',
      width: '15%',
      ellipsis: true,
      render: (primaryPhone, record) => <div className="text-muted small flex column">
        <span>{primaryPhone}
        </span>  <span>{record?.primaryEmail}
        </span></div>
    },

    {
      title: L('SYNC_SAP_STATUS'),
      dataIndex: 'isSyncedToSap',
      key: 'isSyncedToSap',
      width: 140,
      align: align.center,
      render: (isSyncedToSap, item: any) =>
        isSyncedToSap ? (
          <Tag color="success">
            {L('SAP_CODE')} — {item?.sapPartnerNumber}
          </Tag>
        ) : (
          <Tag color="default">{L('COMPANY_SAP_NOT_SYNCED')}</Tag>
        )
    },
    SystemColumn
  ]

  return data
}

export default columns
