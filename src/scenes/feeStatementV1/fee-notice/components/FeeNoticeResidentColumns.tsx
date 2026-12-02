import SystemColumn from '@components/DataTable/columns'
import { L } from '@lib/abpUtility'
import { renderDotActive } from '@lib/helper'
import appConsts from '@lib/appconst'
import { Tag, Tooltip } from 'antd'

const { align, statusFeeNotice } = appConsts

// Cột danh sách "Thông báo phí theo công ty" cho khách thuê (chỉ xem, không có action quản trị)
const columns = (actionColumn?) => {
  const data = [
    {
      title: L(''),
      dataIndex: 'isActive',
      key: 'isActive',
      width: '2%',
      align: align.center,
      render: renderDotActive
    },
    {
      title: L('ID'),
      dataIndex: 'id',
      key: 'id',
      width: 70,
      align: align.center,
      render: (id) => <>{id}</>
    },
    actionColumn,
    {
      title: L('FEE_NOTICE_FEE_PERIOD'),
      dataIndex: 'feePackage',
      key: 'feePackage',
      width: 150,
      align: align.center,
      render: (feePackage) => (
        <div className="text-truncate-2 text-small">
          <Tooltip title={feePackage?.name} trigger="contextMenu">
            {feePackage?.name}
          </Tooltip>
        </div>
      )
    },
    {
      title: L('FEE_NOTICE_TOAL_METHOD'),
      dataIndex: 'method',
      key: 'method',
      width: '18%',
      render: (method) =>
        method?.map((item, index) => (
          <>
            {index > 0 ? ', ' : ''}
            {L(item)}
          </>
        ))
    },
    {
      title: L('FEE_NOTICE_FEE_STATUS'),
      dataIndex: 'statusId',
      key: 'statusId',
      width: '16%',
      ellipsis: true,
      align: align.center,
      render: (statusId) =>
        statusFeeNotice.map(
          (item) =>
            item.value === statusId && (
              <Tag
                key={item.value}
                className="cell-round mr-0"
                style={{ color: item.color, backgroundColor: item.backgroundColor, border: 'none', fontSize: 11 }}>
                {item.label}
              </Tag>
            )
        )
    },
    SystemColumn
  ]

  return data
}

export default columns
