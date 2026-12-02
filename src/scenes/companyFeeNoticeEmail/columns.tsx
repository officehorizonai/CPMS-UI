import { Dropdown, Menu, Popconfirm, Space, Tag } from 'antd'
import { EditOutlined, DeleteOutlined, EllipsisOutlined } from '@ant-design/icons'
import { L, isGranted } from '@lib/abpUtility'
import { appPermissions } from '@lib/appconst'
import type { CompanyFeeNoticeEmailSettingListItem } from '../../services/project/companyFeeNoticeEmailService'

interface ColumnsProps {
  onEdit: (record: CompanyFeeNoticeEmailSettingListItem) => void
  onDelete: (record: CompanyFeeNoticeEmailSettingListItem) => void
}

export const getColumns = ({ onEdit, onDelete }: ColumnsProps) => [
  {
    title: L('STT'),
    dataIndex: 'index',
    key: 'index',
    width: 70,
    align: 'center' as const,
    render: (_: any, __: any, index: number) => index + 1
  },
  {
    title: L('COMPANY_CODE'),
    dataIndex: 'companyCode',
    key: 'companyCode',
    width: 150,
    render: (text: string) => text || '-'
  },
  {
    title: L('COMPANY_NAME'),
    dataIndex: 'companyName',
    key: 'companyName',
    width: 250,
    render: (text: string, record: CompanyFeeNoticeEmailSettingListItem) => {
      const displayName = text || '-'
      const canUpdate = isGranted(appPermissions.company.update)
      const canDelete = isGranted(appPermissions.company.delete)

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
                title={L('CONFIRM_DELETE_EMAIL_SETTING') || 'Bạn có chắc chắn muốn xóa cấu hình này?'}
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
                <button className="button-action-hiden-table-cell">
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
    title: L('FEE_NOTICE_ADDITIONAL_EMAILS'),
    dataIndex: 'feeNoticeAdditionalEmails',
    key: 'feeNoticeAdditionalEmails',
    render: (emails: string[]) => {
      if (!emails || emails.length === 0) {
        return <i style={{ color: '#999' }}>{L('NO_EMAIL_CONFIGURED')}</i>
      }
      return (
        <Space wrap>
          {emails.map((email) => (
            <Tag color="blue" key={email}>
              {email}
            </Tag>
          ))}
        </Space>
      )
    }
  }
]
