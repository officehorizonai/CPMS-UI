import { L } from '@lib/abpUtility'
import { renderAvatar } from '@lib/helper'

export const getAnnouncementUserColumnsBeforeSend = (actionColumn?) => {
  const data = [
    {
      title: L('RESIDENT_FULL_NAME'),
      dataIndex: 'displayName',
      key: 'displayName',
      width: 200,
      ellipsis: true,
      render: (displayName, row) => renderAvatar(displayName, row, true, false, false)
    },
    {
      title: L('EMAIL'),
      dataIndex: 'user',
      key: 'user',
      width: 150,
      render: (user) => <>{user?.emailAddress}</>
    },
    {
      title: L('UNIT_FULL_CODE'),
      dataIndex: 'fullUnitCode',
      key: 'fullUnitCode',
      width: 150,
      render: (fullUnitCode) => <>{fullUnitCode}</>
    }
  ]

  if (actionColumn) {
    data.push(actionColumn)
  }

  return data
}
