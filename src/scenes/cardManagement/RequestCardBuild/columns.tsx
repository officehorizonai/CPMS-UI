import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { renderDateTime } from '@lib/helper'
import SystemColumn from '@components/DataTable/columns'

const { listCardRequestType, listCardRequestStatus, align } = AppConsts

const columns = (actionColumn?) => {
  const data = [
    {
      title: L('ID'),
      dataIndex: 'id',
      key: 'id',
      width: 80,
      render: (id) => id
    },
    actionColumn,
    {
      title: L('REQUEST_BUILDING_CARD_TYPE'),
      dataIndex: 'type',
      key: 'type',
      width: 200,
      render: (type) => <>{listCardRequestType.find((item) => item?.value === type)?.label ?? ''}</>
    },
    {
      title: L('CREATE_USER'),
      dataIndex: 'creatorUser',
      width: 200,
      key: 'creatorUser',
      render: (creatorUser) => creatorUser?.displayName
    },
    {
      title: L('REQUEST_CREATION_TIME'),
      dataIndex: 'sentDate',
      key: 'sentDate',
      width: 200,
      align: align.center,
      render: renderDateTime
    },

    {
      title: L('REQUEST_CARD_BUILDING_STATUS'),
      dataIndex: 'status',
      key: 'status',
      align: align.center,
      width: 150,
      render: (status) => (
        <div
          className=" w-100"
          style={{
            backgroundColor: listCardRequestStatus.find((item) => item?.value === status)?.backgroundColors,
            color: listCardRequestStatus.find((item) => item?.value === status)?.color,
            fontWeight: 600,

            borderRadius: 6,
            padding: "2px 8px"
          }}>
          {listCardRequestStatus.find((item) => item?.value === status)?.label ?? ''}
        </div>
      )
    },

    SystemColumn
  ]

  return data
}

export default columns
