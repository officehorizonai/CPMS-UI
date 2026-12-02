import { getColumnPendingApproval } from '@components/DataTable/columnPendingApproval'
import { columnCreate, columnUpdate } from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { getLighterColor, renderDateTime } from '@lib/helper'

const { listTicketRequestStatus, listCardKind, listCardRequestActionType, align } = AppConsts

const renderStatus = (statusHistory) => (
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

const columns = (actionColumn?) => {
  const data = [
    {
      title: () => <> {L('TICKET_REQUEST_ID')}</>,
      dataIndex: 'id',
      key: 'id',
      ellipsis: true,
      width: '4%',
      align: align.center,
      render: (id) => id
    },
    actionColumn,
    {
      title: () => <> {L('CARD_REQUEST_KIND')}</>,
      dataIndex: 'cardKind',
      key: 'cardKind',
      ellipsis: true,
      width: '10%',
      render: (cardKind) => L(listCardKind.find((item) => item.value === cardKind)?.label ?? '-')
    },
    {
      title: () => <> {L('CARD_REQUEST_ACTION_TYPE')}</>,
      dataIndex: 'actionType',
      key: 'actionType',
      ellipsis: true,
      width: '16%',
      render: (actionType) => L(listCardRequestActionType.find((item) => item.value === actionType)?.label ?? '-')
    },
    {
      title: () => <> {L('TIME_START_DATE')}</>,
      dataIndex: 'startDate',
      key: 'startDate',
      ellipsis: true,
      width: '10%',
      render: (startDate) => renderDateTime(startDate)
    },
    {
      title: () => <> {L('TIME_END_DATE')}</>,
      dataIndex: 'endDate',
      key: 'endDate',
      ellipsis: true,
      width: '10%',
      render: (endDate) => renderDateTime(endDate)
    },
    columnCreate,
    columnUpdate,
    {
      title: L('TICKET_REQUEST_STATUS'),
      dataIndex: 'statusHistory',
      key: 'statusHistory',
      ellipsis: true,
      width: '18%',
      render: renderStatus
    },
    getColumnPendingApproval()
  ]

  return data
}

export const columns4Tenant = (actionColumn?) => {
  const data = [
    {
      title: () => <> {L('TICKET_REQUEST_ID')}</>,
      dataIndex: 'id',
      key: 'id',
      ellipsis: true,
      align: align.center,
      width: '5%',
      render: (id) => id
    },
    actionColumn,
    {
      title: () => <> {L('CARD_REQUEST_KIND')}</>,
      dataIndex: 'cardKind',
      key: 'cardKind',
      ellipsis: true,
      width: '10%',
      render: (cardKind) => L(listCardKind.find((item) => item.value === cardKind)?.label ?? '-')
    },
    {
      title: () => <> {L('CARD_REQUEST_ACTION_TYPE')}</>,
      dataIndex: 'actionType',
      key: 'actionType',
      ellipsis: true,
      width: '16%',
      render: (actionType) => L(listCardRequestActionType.find((item) => item.value === actionType)?.label ?? '-')
    },
    {
      title: () => <> {L('TRANSPORT_CREATE_EMAIL')}</>,
      dataIndex: 'creatorUser',
      key: 'creatorUser',
      ellipsis: true,
      width: '15%',
      align: align.center,
      render: (creatorUser) => creatorUser?.emailAddress
    },
    {
      title: () => <> {L('TIME_START_DATE')}</>,
      dataIndex: 'startDate',
      key: 'startDate',
      ellipsis: true,
      width: '10%',
      render: (startDate) => renderDateTime(startDate)
    },
    {
      title: () => <> {L('TIME_END_DATE')}</>,
      dataIndex: 'endDate',
      key: 'endDate',
      ellipsis: true,
      width: '10%',
      render: (endDate) => renderDateTime(endDate)
    },
    columnCreate,
    columnUpdate,
    {
      title: L('TICKET_REQUEST_STATUS'),
      dataIndex: 'statusHistory',
      key: 'statusHistory',
      ellipsis: true,
      width: '12%',
      render: renderStatus
    },
    getColumnPendingApproval()
  ]

  return data
}

export default columns
