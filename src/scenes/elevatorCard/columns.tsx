import { Tag } from 'antd'
import { LOrDefault } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { renderDate, renderDateTime } from '@lib/helper'
import { getElevatorCardStatus } from '@models/elevatorCard/ElevatorCardModel'

const { align } = AppConsts

export const renderElevatorCardStatus = (status?: number, statusName?: string) => {
  const option = getElevatorCardStatus(status)
  if (!option) return statusName || '--'
  return <Tag color={option.color}>{option.label}</Tag>
}

const getColumns = (actionColumn?, isStaff = true) => {
  const data = [
    actionColumn,
    isStaff && {
      title: LOrDefault('ELEVATOR_CARD_COMPANY', 'Công ty'),
      dataIndex: 'companyName',
      key: 'companyName',
      ellipsis: true,
      width: 220,
      render: (companyName, row) => (
        <div>
          <div className="text-truncate">{companyName ?? '--'}</div>
          {row?.companyCode && <span className="text-muted small">{row.companyCode}</span>}
        </div>
      )
    },
    {
      title: LOrDefault('ELEVATOR_CARD_UNIT', 'Mặt bằng'),
      dataIndex: 'unitCode',
      key: 'unitCode',
      ellipsis: true,
      width: 120,
      render: (unitCode) => unitCode ?? '--'
    },
    {
      title: LOrDefault('ELEVATOR_CARD_HOLDER', 'Người sử dụng'),
      dataIndex: 'holderName',
      key: 'holderName',
      ellipsis: true,
      width: 180,
      render: (holderName, row) => (
        <div>
          <div className="text-truncate">{holderName || '--'}</div>
          {row?.holderPhone && <span className="text-muted small">{row.holderPhone}</span>}
        </div>
      )
    },
    {
      title: LOrDefault('ELEVATOR_CARD_ALLOWED_FLOORS', 'Tầng được phép'),
      dataIndex: 'allowedFloors',
      key: 'allowedFloors',
      ellipsis: true,
      width: 140,
      render: (allowedFloors) => allowedFloors || '--'
    },
    {
      title: LOrDefault('ELEVATOR_CARD_ISSUE_DATE', 'Ngày cấp'),
      dataIndex: 'issueDate',
      key: 'issueDate',
      width: 110,
      align: align.center,
      render: (issueDate) => renderDate(issueDate)
    },
    {
      title: LOrDefault('ELEVATOR_CARD_EXPIRED_DATE', 'Ngày hết hạn'),
      dataIndex: 'expiredDate',
      key: 'expiredDate',
      width: 110,
      align: align.center,
      render: (expiredDate) => renderDate(expiredDate)
    },
    {
      title: LOrDefault('ELEVATOR_CARD_STATUS', 'Trạng thái'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      align: align.center,
      render: (status, row) => renderElevatorCardStatus(status, row?.statusName)
    },
    {
      title: LOrDefault('ELEVATOR_CARD_CREATED', 'Người tạo'),
      dataIndex: 'creationTime',
      key: 'creationTime',
      width: 150,
      render: (creationTime, row) => (
        <div className="text-muted small">
          {row?.creatorName ?? row?.creatorUserName ?? row?.creatorUser?.displayName}
          <br />
          {creationTime ? renderDateTime(creationTime) : null}
        </div>
      )
    }
  ]

  return data.filter(Boolean)
}

export default getColumns
