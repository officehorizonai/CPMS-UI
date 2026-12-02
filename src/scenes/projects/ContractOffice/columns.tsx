import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { renderDate } from '@lib/helper'
import { Tag } from 'antd'

const { align } = AppConsts

const columns = (actionColumn?) => {
  const data = [
    actionColumn,
    {
      title: L('CONTRACT_STATUS'),
      dataIndex: 'stage',
      key: 'stage',
      width: 140,
      render: (stage) => (
        <div
          style={{
            color: stage?.color,
            backgroundColor: `${stage?.color}1A`,
            border: `1px solid ${stage?.color}`,
            borderRadius: '4px',
            textAlign: 'center'
          }}>
          {stage?.name}
        </div>
      )
    },
    {
      title: L('CONTRACT_DESCRIPTION'),
      dataIndex: 'description',
      key: 'description',
      width: 180,
      render: (description) => <div title={description} className='text-truncate-2'>{description}</div>
    },

    {
      title: L('COMPANY_NAME'),
      dataIndex: 'company',
      key: 'company',
      width: 140,
      render: (company) => <div className='text-truncate-2'>{company?.companyName}</div>
    },

    {
      title: L('CONTRACT_RENT_COMPANY_UNIT'),
      dataIndex: 'leaseAgreementUnit',
      key: 'leaseAgreementUnit',
      width: 180,
      render: (units) =>
        <div>
          {
            units?.map((item) => (
              <span
                style={{
                  color: '#A594F9',
                  backgroundColor: '#F5EFFF',
                  border: `1px solid '#4D3C77'`,
                  borderRadius: '4px',
                  padding: '3px 3px',
                  width: 'fit-content',
                  fontWeight: 600,
                  marginRight: '3px',
                  textAlign: 'center'
                }}
                key={item?.unitId}>
                {item?.unit?.name}
              </span>
            ))
          }
        </div>
    },
    {
      title: L('CONTRACT_DATES'),
      dataIndex: 'contractDates',
      key: 'contractDates',
      width: 130,
      align: align.center,
      render: (_, record: any) => <div className='flex column fw-semibold'><span className='text-success'>{renderDate(record?.commencementDate)}
      </span>
        <span className='text-danger'> {renderDate(record?.expiryDate)}
        </span>
      </div>
    },
    {
      title: L('SYNC_SAP_STATUS'),
      dataIndex: 'maSAP',
      key: 'maSAP',
      width: 170,
      align: align.center,
      render: (maSAP) =>
        maSAP ? (
          <Tag color="success">
            {L('SAP_CODE')} — {maSAP}
          </Tag>
        ) : (
          <Tag color="default">{L('COMPANY_SAP_NOT_SYNCED')}</Tag>
        )
    },

  ]

  return data
}

export default columns
