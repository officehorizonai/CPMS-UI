// import SystemColumn from '@components/DataTable/columns'
import SystemColumn from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'
import { formatNumber, renderIsActive } from '@lib/helper'
const { align } = AppConsts

const getParkingLotColumns = (actionColumn?) => {
  const data = [
    actionColumn,
    {
      title: L('PARKING_CODE'),
      dataIndex: 'code',
      key: 'code',
      width: 120,
      render: (code) => <>{code}</>
    },
    {
      title: L('DESCRIPTION'),
      dataIndex: 'description',
      key: 'description',
      width: 200,
      render: (description) => <>{description}</>
    },
    {
      title: L('NUM_OF_SLOT'),
      dataIndex: 'numOfSlots',
      key: 'numOfSlots',
      width: 120,
      render: (numOfSlots) => <>{formatNumber(numOfSlots)}</>
    },

    {
      title: L('STATUS'),
      dataIndex: 'isActive',
      key: 'isActive',
      width: 140,
      align: align.center,
      render: renderIsActive
    },
    SystemColumn
  ]

  return data
}

export default getParkingLotColumns
