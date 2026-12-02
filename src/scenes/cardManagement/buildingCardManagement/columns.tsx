import { L } from '@lib/abpUtility'
import { renderDotActive, } from '@lib/helper'
import AppConsts from '@lib/appconst'
import SystemColumn from '@components/DataTable/columns'
const { align, } = AppConsts

const columns = (actionColumn?) => {
  const data = [
    {
      title: L(''),
      dataIndex: 'isActive',
      key: 'isActive',
      width: 50,
      align: align.center,
      render: renderDotActive
    },
    actionColumn,

    {
      title: L('BUILDING_CARD_COMPANY'),
      dataIndex: 'company',
      key: 'company',
      width: 200,
      render: (company) => <>{company?.companyName}</>
    },

    {
      title: L('BUILD_CARD_NAME_STAFF_IN_COMPANY'),
      dataIndex: 'tenantName',
      key: 'tenantName',
      width: 200,
      render: (tenantName) => tenantName
    },
    {
      title: L('BUILD_CARD_DEPARTMENT'),
      dataIndex: 'departmentName',
      key: 'departmentName',
      width: 150,
      render: (departmentName) => <>{departmentName}</>
    },


    {
      title: L('BUILD_CARD_NUMBER_PLATE'),
      dataIndex: 'vehicleAttachment',
      key: 'vehicleAttachment',
      width: 100,
      render: (vehicleAttachment) => vehicleAttachment?.numberPlate
    },


    SystemColumn
  ]

  return data
}

export default columns
