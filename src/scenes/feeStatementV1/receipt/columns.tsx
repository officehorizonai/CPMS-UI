import { L } from '@lib/abpUtility'
import { formatCurrency, renderDate } from '@lib/helper'

const columns = (actionColumn?) => {
  const data = [
    actionColumn,
    {
      title: L('IPC_NUMBER'),
      dataIndex: 'ipcNumber',
      width: 120,
      render: (ipcNumber,) => <div>{ipcNumber}</div>,
    },
    {
      title: () => (
        <>
          {L('COMPANY_NAME')}
          {L('/')} {L('FEE_RECEIPT_UNIT')}
        </>
      ),
      dataIndex: 'fullUnitCode',
      width: 150,

      render: (text, record) => (
        <>
          <div className="text-truncate-2">{record.company?.companyName}</div>
          <div className="text-truncate-2 small">{text}</div>

        </>
      )
    },
    {
      title: L('FEE_RECEIPT_PAID_AMOUNT'),
      dataIndex: 'actualPaidAmount',
      width: 130,
      render: (text, row) => <div className={row.isActive ? '' : 'color-error'}>{formatCurrency(text ?? row?.paidAmount)}</div>,
      align: 'right' as const
    },
    {
      title: L('FEE_RECEIPT_DATE'),
      dataIndex: 'incomingDate',
      width: 120,

      render: (text) => <div>{renderDate(text)}</div>,
      align: 'center' as const
    },

  ]

  return data
}

export default columns
