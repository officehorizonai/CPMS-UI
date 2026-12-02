import { EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { L } from '@lib/abpUtility'
import { renderDate, formatCurrency } from '@lib/helper'
import { Button } from 'antd'

const columns = (onEdit?: (record: any) => void, onDelete?: (record: any) => void, isShowFull = false) => {
  const data: any[] = [
    {
      title: <span>{L('BUILD_CARD_NAME_STAFF_IN_COMPANY')} / {L("PARKING_CARD_CODE")}</span>,
      dataIndex: 'tenantName',
      key: 'tenantName',
      width: 230,
      ellipsis: isShowFull,
      render: (tenantName, record: any) => <div className="pl-2 flex column"><span>
        {tenantName}  </span>
        <span className='small text-muted'>
          {record?.serialNumber}
        </span>
      </div>
    },


    {
      title: <span>{L('PARKING_VEHICLE_TYPE')} / {L("VEHICLE_BKS")}</span>,
      dataIndex: 'type',
      key: 'type',
      width: 150,
      ellipsis: isShowFull,
      render: (type, record: any) => <div className="pl-2 flex column"><span>
        {L(type?.code)} </span>
        <span className='small text-muted'>
          {record?.numberPlate}
        </span>
      </div>
    },

    {
      title: L('BILLING_FROM_DATE'),
      dataIndex: 'billingFromDate',
      key: 'billingFromDate',
      width: 120,
      ellipsis: isShowFull,
      render: (date) => renderDate(date)
    },
    {
      title: L('BILLING_TO_DATE'),
      dataIndex: 'billingToDate',
      key: 'billingToDate',
      width: 120,
      ellipsis: isShowFull,
      render: (date) => renderDate(date)
    },
    {
      title: L('BILLABLE_DAYS'),
      dataIndex: 'billableDays',
      key: 'billableDays',
      width: 100,
      ellipsis: isShowFull,
      render: (days) => days
    },
    {
      title: L('UNIT_PRICE'),
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 120,
      ellipsis: isShowFull,
      render: (price) => formatCurrency(price)
    },
    {
      title: L('METER_TOTAL_MOUNT'),
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 120,
      ellipsis: isShowFull,
      render: (totalAmount, record: any) =>
        formatCurrency(totalAmount ?? (record?.totalAmountIncludeVat || 0) - (record?.vatAmount || 0))
    },
    // {
    //   title: L('VAT_AMOUNT'),
    //   dataIndex: 'vatAmount',
    //   key: 'vatAmount',
    //   width: 120,
    //   ellipsis: isShowFull,
    //   render: (vat) => formatCurrency(vat)
    // },
    // {
    //   title: L('TOTAL_AMOUNT_INCLUDE_VAT'),
    //   dataIndex: 'totalAmountIncludeVat',
    //   key: 'totalAmountIncludeVat',
    //   width: 120,
    //   ellipsis: isShowFull,
    //   render: (total) => formatCurrency(total)
    // },

    {
      title: L('REQUEST_CARD_DESCRIPTION'),
      dataIndex: 'description',
      key: 'description',
      width: 150,
      ellipsis: isShowFull,
      render: (description) => <div className="text-truncate-1">{description}</div>
    }
  ]

  if (onEdit || onDelete) {
    data.push({
      title: L('ACTION'),
      key: 'action',
      width: 120,
      align: "center" as const,
      render: (text, record: any) => (
        <div className="d-flex justify-content-center" style={{ gap: 8 }}>
          {onEdit && (
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => onEdit(record)}
            />
          )}
          {onDelete && (
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => onDelete(record)}
            />
          )}
        </div>
      )
    })
  }

  return data
}

export default columns
