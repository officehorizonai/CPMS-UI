import SystemColumn from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import { formatCurrency, } from '@lib/helper'

import AppConst from '../../../lib/appconst'
import { Popover, Tag } from 'antd'
const { align, statusGenerateFee, } = AppConst

const columns = (actionColumn?) => {
  const data = [

    actionColumn,
    {
      title: <>{L('GEN_FEE_TYPE')} / {L("GEN_FEE_PERIOD")}</>,
      dataIndex: 'feeType',
      key: 'feeType',
      width: 140,
      ellipsis: true,
      render: (feeType, record) => <div className="flex column">
        <span>
          {feeType?.name}
        </span>
        <span className='text-muted'>
          {record?.feePackage.name}
        </span></div>
    },
    {
      title: L('GEN_FEE_DESCRIPTION'),
      dataIndex: 'description',
      key: 'description',
      width: 180,
      ellipsis: true,
      render: (description: string) => <div className="text-truncate-3">{description}</div>
    },

    // {
    //   title: L('FEE_NOTICE_FEE_SOURCE'),
    //   dataIndex: 'targetSource',
    //   key: 'targetSource',
    //   width: 150,
    //   render: (statusId) => <> {targetSource.find((item) => item.value === statusId)?.label}</>
    // },



    {
      title: L('GENN_FEE_AMOUNT'),
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 140,
      align: align.right,
      ellipsis: true,
      render: (totalAmount) =>
        totalAmount === null ? (
          <>
            <Popover trigger="hover" content={L('GEN_FEE_CONTEXT_COL_TOTAL_AMOUNT')}>
              <div style={{ color: '#FCCC75' }}>{L('GEN_FEE_CONTEXT_CALCULATING')}</div>
            </Popover>
          </>
        ) : (
          <>{formatCurrency(totalAmount)}</>
        )
    },

    {
      title: L('GEN_FEE_STATUS'),
      dataIndex: 'statusId',
      key: 'statusId',
      align: align.center,
      width: 150,
      render: (statusId) =>
        statusGenerateFee.map(
          (item) =>
            item.value === statusId && (
              <Tag
                className="cell-round mr-0"
                style={{ color: item.color, backgroundColor: item.backgroundColor, border: 'none' }}>
                {item.label}
              </Tag>
            )
        )
    },
    SystemColumn
  ]

  return data
}

export default columns
