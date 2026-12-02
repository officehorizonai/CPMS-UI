import { L } from '@lib/abpUtility'
import { Popover } from 'antd'
import SystemColumn from '@components/DataTable/columns'
import { renderIsActiveBlue } from '@lib/helper'

const columns = (actionColumn?) => {
  const data = [
    actionColumn,

    {
      title: L('COMPANY_CONTACT'),
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      width: 200,
      render: (phoneNumber, record) => {
        return <div className='flex column text-muted'><span>
          {phoneNumber}   </span><span>
            {record?.emailAddress}   </span></div>
      }
    },

    {
      title: L('RESIDENT_COMPANY'),
      dataIndex: 'company',
      key: 'company',
      width: 200,
      render: (company) => (
        <>
          <Popover trigger="click" content={<label>{company?.companyName}</label>}>
            <label className="text-truncate-2 px-1 ">{company?.companyName}</label>
          </Popover>
        </>
      )
    },
    {
      title: L('RESIDENT_STATUS'),
      dataIndex: 'isActive',
      key: 'isActive',
      width: 150,
      render: renderIsActiveBlue
    },
    SystemColumn
  ]

  return data
}

export default columns
