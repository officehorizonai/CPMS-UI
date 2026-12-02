import { buildEditableCell } from '@components/DataTableV2/EditableCell'
import { L } from '@lib/abpUtility'
import { formatNumber } from '@lib/helper'
import { TableColumnGroupType, TableColumnType } from 'antd'
import { ColumnsType } from 'antd/lib/table'

const columnsElectricReding = (actionColumn: TableColumnGroupType<any> | TableColumnType<any>, isEditing: any) => {
  const data: ColumnsType<any> = [
    {
      title: L('UNIT_NAME'),
      dataIndex: 'fullUnitCode',
      key: 'fullUnitCode',
      width: '20%',
      ellipsis: true,
      render: (_, record) => (
        <div className="pl-1">{record.unit?.fullUnitCode || record.fullUnitCode || '-'}</div>
      )
    },
    {
      title: L('METER_CODE') || 'Mã đồng hồ',
      dataIndex: 'meterCode',
      key: 'meterCode',
      width: '15%',
      ellipsis: true,
      render: (meterCode, record) => (
        <div className="flex column pl-1">
          <strong>{meterCode || record.meterName || '-'}</strong>
          {record.serialNumber && <span className="text-gray-500 text-xs block">{record.serialNumber}</span>}
        </div>
      )
    },
    {
      title: L('INDEX_OLD'),
      dataIndex: 'previousReading',
      key: 'previousReading',
      width: 100,
      ellipsis: true,
      render: (previousReading) => <div className="pl-1">{previousReading != null ? formatNumber(previousReading) : 0}</div>
    },
    {
      title: L('INDEX_TO'),
      dataIndex: 'newReading',
      key: 'newReading',
      width: 110,
      ellipsis: true,
      render: (newReading) => <div className="pl-1">{newReading != null ? formatNumber(newReading) : ''}</div>,
      onCell: (record) => buildEditableCell(record, 'number', 'newReading', 'INDEX_TO', isEditing, '', true, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, [
        { required: true, message: L('PLEASE_ENTER_NEW_INDEX') || 'Vui lòng nhập chỉ số mới' },
        ({ getFieldValue }) => ({
          validator(_, value) {
            const prev = record.previousReading || 0
            if (value != null && value < prev) {
              return Promise.reject(new Error(L('INDEX_TO_MUST_GREATER_THAN_OLD') || 'Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ'))
            }
            return Promise.resolve()
          }
        })
      ])
    },
    // {
    //   title: L('SUN_INDEX_OLD') || 'Chỉ số Mặt Trời cũ',
    //   dataIndex: 'previousSunReading',
    //   key: 'previousSunReading',
    //   width: 110,
    //   ellipsis: true,
    //   render: (previousSunReading) => <div className="pl-2">{previousSunReading != null ? formatNumber(previousSunReading) : 0}</div>
    // },
    // {
    //   title: L('SUN_INDEX_TO') || 'Chỉ số Mặt Trời mới',
    //   dataIndex: 'newSunReading',
    //   key: 'newSunReading',
    //   width: 110,
    //   ellipsis: true,
    //   render: (newSunReading) => <div className="pl-2">{newSunReading != null ? formatNumber(newSunReading) : 0}</div>,
    //   onCell: (record) => buildEditableCell(record, 'number', 'newSunReading', 'SUN_INDEX_TO', isEditing, '', false, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, [])
    // },
    {
      title: L('METER_QUANTITY_CONSUMPTION'),
      dataIndex: 'quantityConsumption',
      key: 'quantityConsumption',
      width: 100,
      render: (quantityConsumption, record) => {
        const val = quantityConsumption != null ? quantityConsumption : (record.newReading != null && record.previousReading != null ? record.newReading - record.previousReading : null)
        return <div className="pl-1">{val != null ? formatNumber(val) : '-'}</div>
      }
    }
  ]
  if (actionColumn) {
    data.push(actionColumn)
  }
  return data
}
export default columnsElectricReding
