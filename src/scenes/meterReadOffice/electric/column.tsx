import SystemColumn from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import AppConsts from '@lib/appconst'

const { align } = AppConsts

const columns = (actionColumn?) => {
  const data = [
    {
      title: L('METER_ELLECTRIC_PERIOD'),
      dataIndex: 'feePackage',
      key: 'feePackage',
      width: 100,
      align: align.center,
      render: (feePackage) => <div>{feePackage?.name}</div>
    },
    actionColumn,
    {
      title: L('CONTRACT_REFERENCE_NUMBER'),
      dataIndex: 'referenceNumber',
      key: 'referenceNumber',
      width: 150,

      render: (referenceNumber) => <div>{referenceNumber}</div>
    },
    {
      title: L('METER_UNITS'),
      dataIndex: 'units',
      key: 'units',
      width: 100,
      ellipsis: true,
      render: (units) => (
        <div className="pl-1">
          {units.map((item) => (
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
              key={item}>
              {item}
            </span>
          ))}
        </div>
      )
    },

    {
      title: L('METER_QUANLITY'),
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
      width: 100,
      ellipsis: true,
      render: (totalQuantity) => <div>{totalQuantity}</div>
    },
    SystemColumn
  ]

  return data
}

export default columns
