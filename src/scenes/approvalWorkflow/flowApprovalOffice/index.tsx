import * as React from 'react'
import { Table } from 'antd'
import { L, isGranted, } from '../../../lib/abpUtility'
import { inject, observer } from 'mobx-react'
import Stores from '../../../stores/storeIdentifier'
import AppConst, { appPermissions, typeFlowOperator2Object } from '../../../lib/appconst'
import withRouter from '@components/Layout/Router/withRouter'

import NoRole from '@components/ComponentNoRole'
import getColumns from './columns'
import FlowApprovalOfficeStore from '@stores/approvalWorkflow/flowApprovalOffice/flowApprovalOfficeStore'
import FlowTenant2OperatorModal from './components/FlowTenant2OperatorModal'
import FlowOperator2TenantModal from './components/FlowOperator2TenantModal'
import DataTable from '../../../components/DataTable'

const { positionTypeEnum } = AppConst

interface Props {
  navigate: any
  params: any
  flowApprovalOfficeStore?: FlowApprovalOfficeStore
}

const FlowOperator2TenantPage: React.FC<Props> = ({ flowApprovalOfficeStore }) => {
  const [maxResultCount] = React.useState(10)
  const [skipCount, setSkipCount] = React.useState(0)
  const [filters] = React.useState<any>({
    type: typeFlowOperator2Object.Operator2Tenant,
    isActive: 'true'
  })
  const [isShowModalTenant, setIsShowModalTenant] = React.useState(false)
  const [isShowModalBQL, setIsShowModalBQL] = React.useState(false)
  const [idDetail, setIdDetail] = React.useState<number | undefined>(undefined)

  const currentPage = Math.floor(skipCount / maxResultCount) + 1

  const getAll = React.useCallback(
    async (currentFilters = filters, currentSkipCount = skipCount) => {
      await flowApprovalOfficeStore?.getAll({
        maxResultCount,
        skipCount: currentSkipCount,
        ...currentFilters
      })
    },
    [flowApprovalOfficeStore, maxResultCount, skipCount, filters]
  )

  React.useEffect(() => {
    if (isGranted(appPermissions.company.page)) {
      getAll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const generateRequestConfig = async () => {
    await flowApprovalOfficeStore
      ?.generateRequestConfig({ typeId: positionTypeEnum.Tenant })
      .then(() => getAll())
  }

  const handleTableChange = (pagination: any) => {
    const newSkipCount = (pagination.current - 1) * maxResultCount
    setSkipCount(newSkipCount)
    getAll(filters, newSkipCount)
  }


  const gotoDetail = (record: any) => {
    setIdDetail(record?.id ?? undefined)
    if (record?.approvalOrder === positionTypeEnum.Tenant) {
      setIsShowModalTenant(true)
    } else {
      setIsShowModalBQL(true)
    }
  }

  const onCloseModal = () => {
    setIdDetail(undefined)
    setIsShowModalTenant(false)
    setIsShowModalBQL(false)
  }



  if (!isGranted(appPermissions.company.page)) {
    return <NoRole />
  }

  const { oprator2Object } = flowApprovalOfficeStore!

  const columns = getColumns({
    title: L('REQUEST_NAME'),
    dataIndex: 'name',
    key: 'name',
    ellipsis: true,
    width: 200,
    render: (name: string, item: any) => (

      <div
        className="text-link-to-detail"
        onClick={() => isGranted(appPermissions.company.detail) && gotoDetail(item)}>
        <a className='link-text-table fw-semibold'>  {name ?? '--'}</a>
      </div>

    )
  })


  return (
    <>
      <DataTable
        onRefresh={generateRequestConfig}

        title={L('OPRATOR2TENANT')}
        pagination={{
          pageSize: maxResultCount,
          current: currentPage,
          total: oprator2Object === undefined ? 0 : oprator2Object.totalCount,
          onChange: handleTableChange
        }}
        createPermission={appPermissions.company.create}>
        <Table
          size="middle"
          className="custom-ant-table custom-ant-row"
          rowKey={(record) => record.id}
          columns={columns}
          pagination={false}
          loading={flowApprovalOfficeStore?.isLoading}
          dataSource={oprator2Object === undefined ? [] : oprator2Object.items}
          scroll={{ x: 1000, scrollToFirstRowOnChange: true }}
        />
      </DataTable>

      <FlowTenant2OperatorModal
        visible={isShowModalTenant}
        idDetail={idDetail}
        FlowApprovalOfficeStore={flowApprovalOfficeStore!}
        onCancel={onCloseModal}
      />

      <FlowOperator2TenantModal
        visible={isShowModalBQL}
        idDetail={idDetail}
        FlowApprovalOfficeStore={flowApprovalOfficeStore!}
        onCancel={onCloseModal}
      />
    </>
  )
}

export default withRouter(inject(Stores.FlowApprovalOfficeStore)(observer(FlowOperator2TenantPage)))
