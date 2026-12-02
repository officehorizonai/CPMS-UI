import { Dropdown, Menu, Popconfirm, Tag } from 'antd'
import { EditOutlined, DeleteOutlined, EllipsisOutlined } from '@ant-design/icons'
import { L, isGranted } from '@lib/abpUtility'
import { appPermissions } from '@lib/appconst'

interface ColumnsProps {
  onEdit: (record: any) => void
  onDelete: (record: any) => void
  feeTypesMap: Map<number, string>
}

export const getColumns = ({ onEdit, onDelete, feeTypesMap }: ColumnsProps) => [
  {
    title: L('FEE_TYPE_DETAIL_CODE') || 'Mã chi tiết',
    dataIndex: 'code',
    key: 'code',
    width: 120,
    render: (text: string) => <strong>{text || '-'}</strong>
  },
  {
    title: L('FEE_TYPE_DETAIL_NAME') || 'Tên chi tiết loại phí',
    dataIndex: 'name',
    key: 'name',
    width: 250,
    render: (text: string, record: any) => {
      const displayName = text || record.names?.[0]?.value || '-'
      const canUpdate = isGranted(appPermissions.feeType.update)
      const canDelete = isGranted(appPermissions.feeType.delete)

      const menu = (
        <Menu>
          {canUpdate && (
            <Menu.Item key="edit" icon={<EditOutlined />} onClick={() => onEdit(record)}>
              {L('EDIT') || 'Sửa'}
            </Menu.Item>
          )}
          {canDelete && (
            <Menu.Item key="delete" danger icon={<DeleteOutlined />}>
              <Popconfirm
                title={L('CONFIRM_DELETE_FEE_TYPE_DETAIL') || 'Bạn có chắc chắn muốn xóa chi tiết loại phí này?'}
                onConfirm={() => onDelete(record)}
                okText={L('BTN_YES')}
                cancelText={L('BTN_NO')}>
                <span>{L('DELETE') || 'Xóa'}</span>
              </Popconfirm>
            </Menu.Item>
          )}
        </Menu>
      )

      return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'nowrap' }}>
          <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {canUpdate ? (
              <a onClick={() => onEdit(record)} className="link-text-table" style={{ fontWeight: 600 }}>
                {displayName}
              </a>
            ) : (
              <strong>{displayName}</strong>
            )}
          </div>
          {(canUpdate || canDelete) && (
            <div style={{ marginLeft: 8, minWidth: 30 }}>
              <Dropdown overlay={menu} trigger={['click']} placement="bottomRight">
                <button className="button-action-hiden-table-cell" >
                  <EllipsisOutlined />
                </button>
              </Dropdown>
            </div>
          )}
        </div>
      )
    }
  },
  {
    title: L('FEE_TYPE') || 'Loại phí cha',
    dataIndex: 'feeTypeId',
    key: 'feeTypeId',
    width: 170,
    render: (feeTypeId: number, record: any) =>
      record.feeTypeName || feeTypesMap.get(feeTypeId) || feeTypeId || '-'
  },
  {
    title: L('MATERIAL_SAP') || 'Mã vật tư SAP',
    dataIndex: 'materialSAP',
    key: 'materialSAP',
    width: 140,
    render: (text: string) => text || '-'
  },
  {
    title: L('CONDITION_TYPE') || 'Condition Type',
    dataIndex: 'conditionType',
    key: 'conditionType',
    width: 140,
    render: (text: string) => text || '-'
  },
  {
    title: L('BILLING_PLAN_TYPE') || 'Billing Plan Type',
    dataIndex: 'billingPlanType',
    key: 'billingPlanType',
    width: 170,
    render: (text: string) => text || '-'
  },
  {
    title: L('TARGET_QUANTITY_UOM') || 'Đơn vị tính',
    dataIndex: 'targetQuantityUom',
    key: 'targetQuantityUom',
    width: 150,
    render: (text: string) => text || '-'
  },

  {
    title: L('STATUS') || 'Trạng thái',
    dataIndex: 'isActive',
    key: 'isActive',
    width: 120,
    align: 'center' as const,
    render: (isActive: boolean) =>
      isActive ? (
        <Tag color="green">{L('ACTIVE') || 'Hoạt động'}</Tag>
      ) : (
        <Tag color="red">{L('INACTIVE') || 'Ngưng hoạt động'}</Tag>
      )
  }
]
