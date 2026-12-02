import { L } from '@lib/abpUtility'
import { formatNumber } from '@lib/helper'
import { TableColumnGroupType, TableColumnType } from 'antd'
import { ColumnsType } from 'antd/lib/table'

const columns = (actionColumn?: TableColumnGroupType<any> | TableColumnType<any>) => {
  const data: ColumnsType<any> = [
    {
      title: L('UNIT_NAME'),
      dataIndex: 'fullUnitCode',
      key: 'fullUnitCode',
      width: '18%',
      ellipsis: false,
      render: (fullUnitCode, record: any) => (
        <div className="pl-2">{fullUnitCode ?? record?.unit?.fullUnitCode ?? '-'}</div>
      )
    },
    {
      title: L('METER_CODE') || 'Mã đồng hồ',
      dataIndex: 'meterCode',
      key: 'meterCode',
      width: '15%',
      ellipsis: false,
      render: (meterCode, record: any) => (
        <div className="flex column pl-2">
          <strong>{meterCode || record?.meterName || '-'}</strong>
          {record?.serialNumber && <span className="text-gray-500 text-xs block">({record.serialNumber})</span>}
        </div>
      )
    },
    {
      title: L('INDEX_OLD'),
      dataIndex: 'previousReading',
      key: 'previousReading',
      width: '11%',
      ellipsis: false,
      render: (previousReading) => <div> {formatNumber(previousReading)}</div>
    },
    {
      title: L('INDEX_TO'),
      dataIndex: 'newReading',
      key: 'newReading',
      width: '11%',
      ellipsis: false,
      render: (newReading) => <div> {formatNumber(newReading)}</div>
    },

    {
      title: L('METER_QUANTITY_CONSUMPTION'),
      dataIndex: 'quantityConsumption',
      key: 'quantityConsumption',
      width: '13%',
      ellipsis: false,
      render: (quantityConsumption) => (
        <div className="pl-2">{quantityConsumption && formatNumber(quantityConsumption)}</div>
      )
    },

    {
      title: L('METER_UNIT_PRICE'),
      dataIndex: 'amount',
      key: 'amount',
      width: '13%',
      ellipsis: false,
      render: (amount) => <div> {formatNumber(amount)}</div>
    },
    {
      title: L('METER_TOTAL_MOUNT'),
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: '13%',
      ellipsis: false,
      render: (totalAmount) => <div> {formatNumber(totalAmount)}</div>
    }
  ]
  if (actionColumn) {
    data.push(actionColumn)
  }
  return data
}

export default columns
