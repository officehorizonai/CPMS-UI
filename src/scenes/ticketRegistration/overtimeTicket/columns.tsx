import { getColumnPendingApproval } from '@components/DataTable/columnPendingApproval'
import SystemColumn from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { getLighterColor, renderDateTime } from '@lib/helper'

const { listTicketRequestStatus, align } = AppConsts

const columns = (actionColumn?) => {
  const data = [
    {
      title: () => <> {L('TRANSPORT_ID')}</>,
      dataIndex: 'id',
      key: 'id',
      ellipsis: true,
      width: 80,
      align: align.center,
      render: (id) => id
    },
    actionColumn,
    {
      title: () => <> {L('CONTRACT_RENT_COMPANY_UNIT')}</>,
      dataIndex: 'airConditioners',
      key: 'airConditioners',
      ellipsis: true,
      width: 150,
      render: (airConditioners) => airConditioners?.map((item) =>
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
      )
    },

    {
      title: L('TICKET_REQUEST_STATUS'),
      dataIndex: 'statusHistory',
      key: 'statusHistory',
      ellipsis: true,
      width: '20%',
      render: (statusHistory) => (
        <div>
          <div
            style={{
              color: listTicketRequestStatus.find((item) => item.value === statusHistory?.statusId)?.color,
              backgroundColor: getLighterColor(
                listTicketRequestStatus.find((item) => item.value === statusHistory?.statusId)?.color,
                0.8
              ),
              borderRadius: '6px',
              padding: '4px 6px',
              width: 'fit-content',
              textAlign: 'center',
              marginBottom: '5px'
            }}>
            {L(listTicketRequestStatus.find((item) => item.value === statusHistory?.statusId)?.label ?? '-')}
          </div>

          <span className="text-muted small">{statusHistory?.aprrovalUser}</span>
          <br />
          <span className="text-muted small">{renderDateTime(statusHistory?.approvalDate)}</span>
        </div>
      )
    },
    getColumnPendingApproval(),
    SystemColumn
  ]

  return data
}

export const columnData4Tenant = (actionColumn?) => {
  const data = [
    {
      title: () => <> {L('TICKET_REQUEST_ID')}</>,
      dataIndex: 'id',
      key: 'id',
      ellipsis: true,
      align: align.center,
      width: 80,
      render: (id) => id
    },
    actionColumn,
    {
      title: () => <> {L('CONTRACT_RENT_COMPANY_UNIT')}</>,
      dataIndex: 'airConditioners',
      key: 'airConditioners',
      ellipsis: true,
      width: 150,
      render: (airConditioners) => airConditioners?.map((item) =>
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
      )
    },

    {
      title: L('TICKET_REQUEST_STATUS'),
      dataIndex: 'statusHistory',
      key: 'statusHistory',
      ellipsis: true,
      width: '17%',
      render: (statusHistory) => (
        <div>
          <div
            style={{
              color: listTicketRequestStatus.find((item) => item.value === statusHistory?.statusId)?.color,
              backgroundColor: getLighterColor(
                listTicketRequestStatus.find((item) => item.value === statusHistory?.statusId)?.color,
                0.8
              ),
              borderRadius: '6px',
              padding: '4px 6px',
              width: 'fit-content',
              textAlign: 'center',
              marginBottom: '5px'
            }}>
            {L(listTicketRequestStatus.find((item) => item.value === statusHistory?.statusId)?.label ?? '-')}
          </div>

          <span className="text-muted small">{statusHistory?.aprrovalUser}</span>
          <br />
          <span className="text-muted small">{renderDateTime(statusHistory?.approvalDate)}</span>
        </div>
      )
    },
    getColumnPendingApproval(),
    SystemColumn
  ]

  return data
}
export default columns
