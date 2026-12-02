import React, { useState, useEffect, useRef } from 'react'

import { Col, Form, Row, Card, Modal, Button, Table } from 'antd'
import { isGranted, L, LError, LNotification, LOrDefault } from '../../../../lib/abpUtility'
import { validateMessages } from '../../../../lib/validation'
import AppConsts, { appPermissions, appStatusColors, fileTypeGroup, timeDateFormat } from '../../../../lib/appconst'
import { observer } from 'mobx-react'
import WrapPageScroll from '../../../../components/WrapPageScroll'
import rules from './validation'
import { useNavigate, useParams } from 'react-router-dom'
import FileUploadWrapV2 from '@components/FileUploadV2'
import FormInput from '@components/FormItem/FormInput'
import FormDatePicker from '@components/FormItem/FormDatePicker'
import { EditableCell } from '@components/DataTableV2/EditableCell'
import { CheckCircleFilled, CloseCircleFilled, CopyOutlined, DeleteOutlined, EditFilled } from '@ant-design/icons'
import { v4 as uuid } from 'uuid'
import { portalLayouts } from '@components/Layout/Router/router.config'
import ApprovalOrRejectModal from './ApprovalOrRejectModal'
import dayjs from 'dayjs'
import columnStaff from './columnStaff'
import companyService from '@services/project/companyService'
import contractOfficeService from '@services/project/contractOfficeService'
import columnItemElectric from './columnItemElectric'
import FormSwitch from '@components/FormItem/FormSwitch'
import overtimeTicketService from '@services/ticketRequest/overtimeTicketService'
import FormSelect from '@components/FormItem/FormSelect'
import { addItemToList, formatNumber, notifyError } from '@lib/helper'
import FormTextArea from '@components/FormItem/FormTextArea'
import packageFeeService from '@services/fee/packageFeeService'
import feeTypeService from '@services/fee/feeTypeService'
import { useStores } from '@stores/storeContext'

const { align, typeAccount, ticketRequestTypeEnum, ticketRequestStatusEnum, generateType } = AppConsts

const { confirm } = Modal

const statusApproval = {
  APPROVAL: 'APPROVAL',
  REJECT: 'REJECT'
}

// ─── Design tokens ────────────────────────────────────────────────────────────
const t = {
  primary: '#AC1916',
  success: '#059669', // WCAG AA on white
  danger: '#DC2626', // WCAG AA on white
  textBase: '#111827',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  bgSection: '#F9FAFB',
  radiusSm: 6,
  radiusMd: 8
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  card: {
    borderRadius: t.radiusMd,
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
  },
  sectionLabel: {
    display: 'inline-block',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: t.textMuted
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottom: `1px solid ${t.border}`
  },
  addRowBtn: {
    marginTop: 8,
    borderStyle: 'dashed'
  },
  totalAmountRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8
  },
  totalAmountLabel: {
    fontSize: 13,
    color: t.textMuted
  },
  totalAmountValue: {
    fontWeight: 700,
    fontSize: 15,
    color: t.danger
  },
  historyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginTop: 12
  },
  historyItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 16px',
    background: t.bgSection,
    borderRadius: t.radiusSm,
    border: `1px solid ${t.border}`
  },
  historyBadge: {
    flexShrink: 0,
    whiteSpace: 'nowrap' as const,
    fontSize: 11,
    fontWeight: 700,
    color: t.primary,
    background: '#FEE2E2',
    borderRadius: 4,
    padding: '2px 8px',
    marginTop: 28
  }
}

// ─── Reusable section block ───────────────────────────────────────────────────
interface SectionBlockProps {
  title: string
  extra?: React.ReactNode
  children: React.ReactNode
}

const SectionBlock: React.FC<SectionBlockProps> = ({ title, extra, children }) => (
  <div style={{ marginTop: 24 }}>
    <div style={styles.sectionHeader}>
      <span style={styles.sectionLabel}>{title}</span>
      {extra && <div>{extra}</div>}
    </div>
    {children}
  </div>
)

// ─── Reusable table wrapper ───────────────────────────────────────────────────
interface TableBlockProps {
  dataSource: any[]
  columns: any[]
  scroll?: Record<string, unknown>
}

const TableBlock: React.FC<TableBlockProps> = ({ dataSource, columns, scroll }) => (
  <>
    <style>{`.ant-table-wrapper { margin-bottom: 0 }`}</style>
    <Table
      pagination={false}
      size="small"
      components={{ body: { cell: EditableCell } }}
      bordered
      dataSource={dataSource}
      columns={columns}
      rowKey={(record) => record.id}
      scroll={{ scrollToFirstRowOnChange: true, ...scroll }}
    />
  </>
)

const OvertimeTicketDetail: React.FC = observer(() => {
  const navigate = useNavigate()
  const params = useParams()
  const { overtimeTicketStore, fileStore, sessionStore, feeTypeStore } = useStores()

  const [files, setFiles] = useState<any[]>([])
  const [uniqueId, setUniqueId] = useState('')
  const [previousDataRow, setPreviousDataRow] = useState<any>(undefined)
  const [uniqueAirConditioner, setUniqueAirConditioner] = useState('')

  const [previousDataRowirConditioner, setPreviousDataRowirConditioner] = useState<any>(undefined)

  const [idDocument, setIdDocument] = useState<any>(undefined)
  const [staffs, setStaffs] = useState<any[]>([])
  const [airConditioners, setAirConditioners] = useState<any[]>([])
  const [computers, setComputers] = useState<any[]>([])
  const [isShowModalApprocal, setIsShowModalApprocal] = useState(false)
  const [typeModalAproval, setTypeModalAproval] = useState(statusApproval.APPROVAL)
  const [allowApprovalOrReject, setAllowApprovalOrReject] = useState(false)
  const [listUnit, setListUnit] = useState<any[]>([])
  const [listCompany, setListCompany] = useState<any[]>([])
  const [listLA, setListLA] = useState<any[]>([])
  const [listStaffFilter, setListStaffFilter] = useState<any[]>([])
  const [visibleAction, setVisibleAction] = useState(false)
  const [visibleActionAirConditioner, setVisibleActionAirConditioner] = useState(false)

  const [totalPrice, setTotalPrice] = useState(0)
  const [isShowTableElectric, setIsShowTableElectric] = useState(false)

  const [packages, setPackages] = useState<any[]>([])
  const [feePackageCurrent, setFeePackageCurrent] = useState<any>({})
  const [lastDayOfPeriod, setLastDayOfPeriod] = useState<any>(null)

  const formRef = useRef<any>()
  const formStaff = useRef<any>()
  const formElectricItem = useRef<any>()

  const formHistoryAppropval = useRef<any>()

  const isStaff =
    sessionStore.userAccountType === typeAccount.Develop || sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  const isEditing = (record: any) => record.id === uniqueId

  const isEditingElectric = (record: any) => record.id === uniqueAirConditioner

  const handlePackageSearch = async (value: string) => {
    const packagesResult = await packageFeeService.getList({
      keyword: value
    })
    setPackages(packagesResult)
  }

  const handleCurrentFeePackage = async () => {
    const feePackage = await feeTypeService.getCurrent()
    setFeePackageCurrent(feePackage)
  }

  const getDetail = async (id?: string) => {
    if (!id) {
      fileStore.currentFiles = []

      overtimeTicketStore.initData()
      formRef.current.setFieldsValue({
        ...overtimeTicketStore.editOvertimeRequest,
        feePackageId: feePackageCurrent?.id ?? undefined
      })
    } else {
      const numericId = Number(id)
      switch (sessionStore.userAccountType) {
        case typeAccount.Resident:
          await overtimeTicketStore.get4Resident(numericId)

          if (overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft) {
            await overtimeTicketStore.getListRequestHistory({
              id: overtimeTicketStore.editOvertimeRequest?.id,
              requestTypeId: ticketRequestTypeEnum.OVERTIME
            })

            setAllowApprovalOrReject(
              overtimeTicketStore.listRequestHistory.some((item) => item?.canSendRequest === true)
            )

            formHistoryAppropval.current.setFieldsValue({
              histories: [...overtimeTicketStore.listRequestHistory].map((item) => ({
                ...item,
                lastModificationTime: item.lastModificationTime ? dayjs(item.lastModificationTime) : null
              }))
            })
          }
          break
        case typeAccount.Develop:
          await overtimeTicketStore.get4Resident(numericId)
          break

        default:
          await overtimeTicketStore.get4Staff(numericId)

          if (overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft) {
            await overtimeTicketStore.getListRequestHistory({
              id: overtimeTicketStore.editOvertimeRequest?.id,
              requestTypeId: ticketRequestTypeEnum.OVERTIME
            })

            setAllowApprovalOrReject(
              overtimeTicketStore.listRequestHistory.some((item) => item?.canSendRequest === true)
            )
          }
          formHistoryAppropval.current.setFieldsValue({
            histories: [...overtimeTicketStore.listRequestHistory].map((item) => ({
              ...item,
              lastModificationTime: item.lastModificationTime ? dayjs(item.lastModificationTime) : null
            }))
          })
      }

      formRef.current.setFieldsValue({
        ...overtimeTicketStore.editOvertimeRequest
      })

      setPackages((prevPackages) => addItemToList(prevPackages, overtimeTicketStore.editOvertimeRequest?.feePackage))

      if (overtimeTicketStore.editOvertimeRequest?.isUseAirConditioner) {
        setIsShowTableElectric(true)
      } else {
        setIsShowTableElectric(false)
      }

      setIdDocument(overtimeTicketStore.editOvertimeRequest?.uniqueId)
      setStaffs(overtimeTicketStore.editOvertimeRequest?.staffs)
      setAirConditioners(overtimeTicketStore.editOvertimeRequest?.airConditioners)
      setComputers(overtimeTicketStore.editOvertimeRequest?.computers)

      const totalAmount = overtimeTicketStore.editOvertimeRequest?.airConditioners.reduce((accumulator, current) => {
        return accumulator + (current.totalPrice || 0) // Add totalAmount if it exists, otherwise add 0
      }, 0)

      setTotalPrice(totalAmount)
    }
  }

  const getListCompanies = async () => {
    const list = await companyService.getListByProject()
    setListCompany(list)
  }

  const getListLeaseAgreements = async (companyId?: any, keyword?: string) => {
    const list = await contractOfficeService.getAll({
      keyword,
      companyId,
      isCurrent: true,
      isActive: true,
      maxResultCount: 1000
    })
    setListLA(list.items)
  }

  const getListUnitFromLA = (leaseAgreementId?: any) => {
    const laId = leaseAgreementId ?? formRef.current?.getFieldValue('leaseAgreementId')
    const leaseData = listLA.find((item) => item.id === laId)
    const units =
      leaseData?.leaseAgreementUnit?.map((item) => ({
        id: item.unit?.id,
        name: item.unit?.fullUnitCode
      })) ?? []
    setListUnit(units)
  }

  const getlistStaff = async (keyword: string) => {
    const filter = {
      skipCount: 0,
      maxResultCount: 20,
      keyword
    }
    const listStaffFilterResult = await overtimeTicketService.getListStaff4Filter(filter)
    setListStaffFilter(listStaffFilterResult)
  }

  const beforeUploadFile = (file: any) => {
    setFiles((prevFiles) => [...prevFiles, file])
    return false
  }

  const onRemoveFile = (file: any) => {
    const index = files.indexOf(file)
    const newFileList = [...files]
    newFileList.splice(index, 1)
    setFiles(newFileList)
  }

  const handleAddRow = () => {
    setVisibleAction(true)
    formStaff.current.resetFields()
    const newRow = { id: uuid() }

    const newData = [...staffs, newRow]

    setStaffs(newData)
    setUniqueId(newRow.id)
  }

  const handleAddRowElectric = () => {
    setVisibleActionAirConditioner(true)
    formElectricItem.current.resetFields()

    const newRow = {
      id: uuid(),
      pricePerHour: feeTypeStore.feeTypeConfig?.feeOvertimeElectricityConfigurations[0]?.amount
    }

    const newData = [...airConditioners, newRow]

    setAirConditioners(newData)
    setUniqueAirConditioner(newRow.id)
  }

  const saveRow = async (id: any) => {
    const values = await formStaff.current.validateFields()
    const foundItem = staffs.find((item) => item.id === uniqueId)

    if (id === undefined) {
      const data = {
        ...values,
        startTime: values?.startTime ? dayjs(values?.startTime).toJSON() : null,
        endTime: values?.endTime ? dayjs(values?.endTime).toJSON() : null
      }
      // Merge the found item with the object
      Object.assign(foundItem, data)
    } else {
      values.id = id
      const data = {
        ...values,
        startTime: values?.startTime ? dayjs(values?.startTime).toJSON() : null,
        endTime: values?.endTime ? dayjs(values?.endTime).toJSON() : null
      }
      if (foundItem) {
        // Merge the found item with the object
        Object.assign(foundItem, data)
      }
    }

    setVisibleAction(false)
    setUniqueId('')
    setPreviousDataRow(undefined)
  }

  const copyRow = (row: any) => {
    const newRow = {
      ...row,
      id: uuid()
    }

    const newData = [newRow, ...staffs]

    setStaffs(newData)
    setUniqueId(newRow.id)
    setVisibleAction(true)
    setPreviousDataRow(undefined)

    formStaff.current.setFieldsValue({
      ...newRow,
      startTime: newRow?.startTime ? dayjs(newRow.startTime) : null,
      endTime: newRow?.endTime ? dayjs(newRow.endTime) : null
    })
  }

  const handleCancleRow = async (id: any) => {
    // check nếu k có data record trước khi edit đó thì xoá row luôn=> do khi tạo
    // mới thì chắc chắn không có data dòng trước đó

    if (previousDataRow === undefined) {
      const newStaff = staffs.filter((item) => item.id !== id)
      setStaffs(newStaff)
    }
    setVisibleAction(false)
    setUniqueId('')
    setPreviousDataRow(undefined)
  }

  const handleCancleRowAirCordi = async (id: any) => {
    // check nếu k có data record trước khi edit đó thì xoá row luôn=> do khi tạo
    // mới thì chắc chắn không có data dòng trước đó
    if (previousDataRowirConditioner === undefined) {
      const newAirConditioners = airConditioners.filter((item) => item.id !== id)
      setAirConditioners(newAirConditioners)
    }

    setVisibleActionAirConditioner(false)
    setUniqueAirConditioner('')
    setPreviousDataRowirConditioner(undefined)
  }

  const handleDeleteRow = (id: any) => {
    const newStaffs = staffs.filter((item) => item.id !== id)
    setStaffs(newStaffs)
  }

  const handleDeleteRowAirConditioner = (id: any) => {
    const newAirConditioners = airConditioners.filter((item) => item.id !== id)
    setAirConditioners(newAirConditioners)

    const totalAmount = newAirConditioners.reduce((accumulator, current) => {
      return accumulator + (current.totalPrice || 0) // Add totalAmount if it exists, otherwise add 0
    }, 0)

    setTotalPrice(totalAmount)
  }

  const saveRowElectric = async (id: any) => {
    const values = await formElectricItem.current.validateFields()

    const foundItem = airConditioners.find((item) => item.id === uniqueAirConditioner)

    let hoursPerDay = 0
    let actualDay = 0
    let totalHours = 0
    let totalDay = 0

    // Validate and calculate hours per day
    if (values?.startTime && values?.endTime) {
      if (dayjs(values?.startTime).startOf('minute').isAfter(dayjs(values?.endTime).startOf('minute'))) {
        notifyError(LError('ERROR'), LError('PLEASE_SELECT_START_TIME_BEFORE_END_TIME'))
        return
      }
      const fixedStart = dayjs(values.startTime).set('year', 2000).set('month', 0).set('date', 1)
      const fixedEnd = dayjs(values.endTime).set('year', 2000).set('month', 0).set('date', 1)

      const ms = fixedEnd.diff(fixedStart)

      if (ms < 0) {
        notifyError(LError('ERROR'), LError('PLEASE_SELECT_START_TIME_BEFORE_END_TIME'))
        return
      }

      hoursPerDay = Number((ms / (1000 * 60 * 60)).toFixed(2))
    }

    // Validate and calculate actual days
    if (values?.startDate && values?.endDate) {
      if (dayjs(values?.startDate).startOf('minute').isAfter(dayjs(values?.endDate).startOf('minute'))) {
        notifyError(LError('ERROR'), LError('PLEASE_SELECT_START_DATE_BEFORE_END_DATE'))
        return
      }

      const diffDays = dayjs(values?.endDate).diff(dayjs(values?.startDate), 'day') + 1 // Inclusive
      actualDay = Math.max(diffDays - Number(values?.totalDayNotUse || 0), 0)
      totalDay = dayjs(values?.endDate).diff(dayjs(values?.startDate), 'day') + 1
    }

    // Total hours = hours per day * actual days
    totalHours = Number((hoursPerDay * actualDay).toFixed(2))

    const data = {
      ...values,
      totalDay: totalDay,
      actTotalDay: actualDay,
      totalHours: totalHours,
      totalPrice: feeTypeStore.feeTypeConfig?.feeOvertimeElectricityConfigurations[0]?.amount * totalHours
    }

    if (id === undefined) {
      if (foundItem) Object.assign(foundItem, data)
    } else {
      data.id = id
      if (foundItem) Object.assign(foundItem, data)
    }

    const totalAmount = airConditioners.reduce((accumulator, current) => {
      return accumulator + (current.totalPrice || 0) // Add totalAmount if it exists, otherwise add 0
    }, 0)

    setVisibleActionAirConditioner(false)
    setUniqueAirConditioner('')
    setPreviousDataRowirConditioner(undefined)
    setTotalPrice(totalAmount)
  }

  const copyRowElectric = async (row: any) => {
    const newRow = {
      ...row,
      id: uuid(),
      pricePerHour: feeTypeStore.feeTypeConfig?.feeOvertimeElectricityConfigurations[0]?.amount
    }

    const newData = [newRow, ...airConditioners]

    setAirConditioners(newData)
    setUniqueAirConditioner(newRow.id)
    setVisibleActionAirConditioner(true)
    setPreviousDataRowirConditioner(undefined)

    formElectricItem.current.setFieldsValue({
      ...newRow,
      startTime: newRow?.startTime ? dayjs(newRow.startTime) : null,
      endTime: newRow?.endTime ? dayjs(newRow.endTime) : null
    })
  }

  const openModalApprovalOrReject = (status: string) => {
    if (status === statusApproval.APPROVAL) {
      setTypeModalAproval(statusApproval.APPROVAL)
      setIsShowModalApprocal(true)
    } else {
      setTypeModalAproval(statusApproval.REJECT)
      setIsShowModalApprocal(true)
    }
  }

  const onCloseModal = () => {
    setIsShowModalApprocal(false)
  }

  const handleShowTableElectric = (isShow: boolean) => {
    setIsShowTableElectric(isShow)
  }

  const handleApprovalOrReject = async (message: string, typeModalAprovalParam: string) => {
    if (typeModalAprovalParam === statusApproval.APPROVAL) {
      const body = {
        id: overtimeTicketStore.editOvertimeRequest?.id,
        requestTypeId: ticketRequestTypeEnum.OVERTIME,
        statusId: ticketRequestStatusEnum.Approval,
        description: message
      }
      await overtimeTicketStore.sendApproval(body)
    } else {
      const body = {
        id: overtimeTicketStore.editOvertimeRequest?.id,
        requestTypeId: ticketRequestTypeEnum.OVERTIME,
        statusId: ticketRequestStatusEnum.Rejected,
        description: message
      }
      await overtimeTicketStore.sendApproval(body)
    }
    navigate(portalLayouts.ticketRequestOvertime.path)
  }

  const onSave = async (isSendApproval: boolean) => {
    const form = formRef.current

    form.validateFields().then(async (values: any) => {
      if (overtimeTicketStore.editOvertimeRequest?.id) {
        // this.isGranted(appPermissions.company.update) &&
        await overtimeTicketStore.update(
          {
            ...overtimeTicketStore.editOvertimeRequest,
            ...values,
            staffs: staffs.map((item) => ({
              ...item,
              id: typeof item.id !== 'number' ? 0 : item.id
            })),
            airConditioners: airConditioners.map((item) => ({
              ...item,
              id: typeof item.id !== 'number' ? 0 : item.id
            })),
            computers: computers.map((item) => ({
              ...item,
              id: typeof item.id !== 'number' ? 0 : item.id
            }))
          },
          files
        )
      } else {
        // this.isGranted(appPermissions.company.update) &&
        await overtimeTicketStore.create(
          {
            ...values,
            staffs: staffs.map((item) => ({
              ...item,
              id: typeof item.id !== 'number' ? 0 : item.id
            })),
            airConditioners: airConditioners.map((item) => ({
              ...item,
              id: typeof item.id !== 'number' ? 0 : item.id
            })),
            computers: computers.map((item) => ({
              ...item,
              id: typeof item.id !== 'number' ? 0 : item.id
            }))
          },
          files
        )
      }
      if (isSendApproval) {
        const body = {
          id: overtimeTicketStore.editOvertimeRequest?.id,
          requestTypeId: ticketRequestTypeEnum.OVERTIME,
          statusId: ticketRequestStatusEnum.Watting,
          description: ''
        }

        await overtimeTicketStore.sendApproval(body)
      }
      navigate(portalLayouts.ticketRequestOvertime.path)
    })
  }

  const onCancel = () => {
    confirm({
      title: LNotification('ARE_YOU_SURE'),
      okText: L('BTN_YES'),
      cancelText: L('BTN_NO'),
      onOk: () => {
        navigate(portalLayouts.ticketRequestOvertime.path)
      }
    })
    return
  }

  const renderActions = (isLoading?: boolean) => {
    const isDraft = overtimeTicketStore.editOvertimeRequest?.statusId === ticketRequestStatusEnum.Draft
    const isActionDisabled = uniqueId !== '' || uniqueAirConditioner !== '' || staffs.length < 1

    return (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end' }}>
        {allowApprovalOrReject && isGranted(appPermissions.overtime.update) && (
          <Button
            style={{ background: t.success, borderColor: t.success, color: '#fff' }}
            onClick={() => openModalApprovalOrReject(statusApproval.APPROVAL)}
            loading={isLoading}>
            {L('BTN_APPROVAL')}
          </Button>
        )}
        {allowApprovalOrReject && isGranted(appPermissions.overtime.update) && (
          <Button danger onClick={() => openModalApprovalOrReject(statusApproval.REJECT)} loading={isLoading}>
            {L('BTN_REJECT')}
          </Button>
        )}
        {isGranted(params?.id ? appPermissions.overtime.update : appPermissions.overtime.create) &&
          !isStaff &&
          isDraft && (
            <Button disabled={isActionDisabled} type="primary" onClick={() => onSave(true)} loading={isLoading}>
              {L('BTN_SEND_APPOVAL')}
            </Button>
          )}
        {isGranted(params?.id ? appPermissions.overtime.update : appPermissions.overtime.create) &&
          !isStaff &&
          isDraft && (
            <Button disabled={isActionDisabled} onClick={() => onSave(false)} type="primary" loading={isLoading}>
              {L('BTN_SAVE')}
            </Button>
          )}
        <Button onClick={onCancel}>{L('BTN_CANCEL')}</Button>
      </div>
    )
  }

  // useEffect hooks
  useEffect(() => {
    const initializeData = async () => {
      await handleCurrentFeePackage()
      getListCompanies()
      getlistStaff('')
      await handlePackageSearch('')
      await getDetail(params?.id)
      await feeTypeStore.getFeeConfigByFeeType(generateType.OvertimeElectricity)
    }

    initializeData()
  }, [])

  useEffect(() => {
    if (feePackageCurrent && Object.keys(feePackageCurrent).length > 0) {
      setPackages((prevPackages) => addItemToList(prevPackages, feePackageCurrent))
    }
  }, [feePackageCurrent])

  useEffect(() => {
    if (feePackageCurrent) {
      const day = dayjs(feePackageCurrent?.endDate)
      setLastDayOfPeriod(day)
    }
  }, [feePackageCurrent])

  const { isLoading } = overtimeTicketStore

  const columns = columnStaff(
    {
      title: L('FILE_DOCUMENT_ACTION'),
      dataIndex: 'action',
      key: 'action',
      fixed: align.right,
      align: align.center,
      width: '10%',
      render: (action: any, row: any) => {
        return uniqueId === row.id ? (
          <div className="d-flex justify-content-center w-100 ">
            <Button
              type="text"
              icon={<CheckCircleFilled style={{ color: appStatusColors.success }} />}
              onClick={() => saveRow(row.id)}
            />
            <Button
              type="text"
              icon={<CloseCircleFilled style={{ color: appStatusColors.error }} />}
              onClick={() => handleCancleRow(row.id)}
            />
          </div>
        ) : (
          <div className="d-flex justify-content-center w-100 ">
            {/* {isGrantedAny(appPermissions.contractor.update) && ( */}
            <Button
              disabled={
                isStaff ||
                overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft ||
                (visibleAction && uniqueId !== row.id)
              }
              size="small"
              shape="circle"
              className=" mr-1"
              icon={<EditFilled />}
              onClick={() => {
                formStaff.current.setFieldsValue({
                  ...row,
                  startTime: row?.startTime ? dayjs(row?.startTime) : null,
                  endTime: row?.endTime ? dayjs(row?.endTime) : null
                })
                setUniqueId(row?.id)
                setVisibleAction(true)
                setPreviousDataRow({ ...row })
              }}
            />
            <Button
              disabled={
                isStaff ||
                overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft ||
                (visibleAction && uniqueId !== row.id)
              }
              size="small"
              shape="circle"
              className=" mr-1"
              icon={<CopyOutlined />}
              onClick={() => copyRow(row)}
            />
            {/* )} */}

            {/* {isGrantedAny(appPermissions.contractor.update) && ( */}
            <Button
              disabled={
                isStaff ||
                overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft ||
                (visibleAction && uniqueId !== row.id)
              }
              size="small"
              shape="circle"
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteRow(row.id)}
            />
            {/* )} */}
          </div>
        )
      }
    },
    isEditing
  )

  const columsItemElectric = columnItemElectric(
    {
      title: L('FILE_DOCUMENT_ACTION'),
      dataIndex: 'action',
      key: 'action',
      fixed: align.right,
      align: align.center,
      width: '10%',
      render: (action: any, row: any) => {
        return uniqueAirConditioner === row.id ? (
          <div className="d-flex justify-content-center w-100 ">
            <Button
              type="text"
              icon={<CheckCircleFilled style={{ color: appStatusColors.success }} />}
              onClick={() => saveRowElectric(row.id)}
            />
            <Button
              type="text"
              icon={<CloseCircleFilled style={{ color: appStatusColors.error }} />}
              onClick={() => handleCancleRowAirCordi(row.id)}
            />
          </div>
        ) : (
          <div className="d-flex justify-content-center w-100 ">
            {/* {isGrantedAny(appPermissions.contractor.update) && ( */}
            <Button
              disabled={
                isStaff ||
                overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft ||
                (visibleActionAirConditioner && uniqueAirConditioner !== row.id)
              }
              size="small"
              shape="circle"
              className=" mr-1"
              icon={<EditFilled />}
              onClick={() => {
                formElectricItem.current.setFieldsValue({
                  ...row
                })
                setUniqueAirConditioner(row.id)
                setVisibleActionAirConditioner(true)
                setPreviousDataRowirConditioner({ ...row })
              }}
            />
            <Button
              disabled={
                isStaff ||
                overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft ||
                (visibleActionAirConditioner && uniqueAirConditioner !== row.id)
              }
              size="small"
              shape="circle"
              className=" mr-1"
              icon={<CopyOutlined />}
              onClick={() => copyRowElectric(row)}
            />
            {/* )} */}

            {/* {isGrantedAny(appPermissions.contractor.update) && ( */}
            <Button
              disabled={
                isStaff ||
                overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft ||
                (visibleAction && uniqueId !== row.id)
              }
              size="small"
              shape="circle"
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteRowAirConditioner(row.id)}
            />
            {/* )} */}
          </div>
        )
      }
    },
    isEditingElectric,
    listUnit,
    lastDayOfPeriod,
    // R12: phía khách thuê ẩn cột Đơn giá / Tổng tiền máy lạnh (BQL vẫn thấy)
    !isStaff
  )

  const isDraft = overtimeTicketStore.editOvertimeRequest?.statusId === ticketRequestStatusEnum.Draft

  return (
    <WrapPageScroll renderActions={() => renderActions(isLoading)}>
      {/* ─── Main info card ─────────────────────────────────────────── */}
      <Card bordered={false} style={styles.card}>
        <Form
          ref={formRef}
          layout="vertical"
          onFinish={onSave}
          onAbort={onCancel}
          validateMessages={validateMessages}
          size="middle">
          {/* ── Contract / package row ── */}
          <Row gutter={[16, 0]}>
            <Col xs={24} sm={8}>
              <FormSelect
                disabled={isStaff || !isDraft}
                rule={rules.type}
                name="companyId"
                label={L('CONTRACT_COMPANY')}
                selectProps={{
                  showSearch: true,
                  onChange: (value) => {
                    formRef.current.setFieldsValue({ leaseAgreementId: undefined })
                    setListUnit([])
                    getListLeaseAgreements(value)
                  }
                }}
                options={listCompany.map((item) => ({ id: item.id, value: item.id, label: item.name }))}
              />
            </Col>
            <Col xs={24} sm={8}>
              <FormSelect
                disabled={isStaff || !isDraft}
                rule={rules.type}
                name="leaseAgreementId"
                label={L('CONTRACT_REFERENCE_NUMBER')}
                selectProps={{
                  showSearch: true,
                  onSearch: (val) => getListLeaseAgreements(formRef.current?.getFieldValue('companyId'), val),
                  onChange: (value) => getListUnitFromLA(value)
                }}
                options={listLA.map((item) => ({ id: item.id, value: item.id, label: item.referenceNumber }))}
              />
            </Col>
            <Col xs={24} sm={8}>
              <FormSelect
                disabled={isStaff || !isDraft || visibleAction}
                rule={rules.type}
                name="feePackageId"
                label={L('FEE_PACKAGE')}
                selectProps={{
                  showSearch: true,
                  onSearch: (value) => handlePackageSearch(value),
                  onChange: (value) => {
                    const feePackage = packages?.find((item) => item?.id === value)
                    setFeePackageCurrent(feePackage)
                  }
                }}
                options={packages?.map((item) => ({ id: item?.id, value: item?.id, label: item?.name }))}
              />
            </Col>
          </Row>

          {/* ── Người quản lý (R12, bắt buộc) ── */}
          <Row gutter={[16, 0]}>
            <Col xs={24} sm={8}>
              <FormInput
                disabled={isStaff || !isDraft}
                rule={rules.managerName}
                name="managerName"
                label={LOrDefault('OVERTIME_MANAGER_NAME', 'Tên quản lý')}
              />
            </Col>
            <Col xs={24} sm={8}>
              <FormInput
                disabled={isStaff || !isDraft}
                rule={rules.managerPhone}
                name="managerPhone"
                label={LOrDefault('OVERTIME_MANAGER_PHONE', 'SĐT quản lý')}
              />
            </Col>
          </Row>

          {/* ── Staff section ── */}
          <SectionBlock title={L('OVERTIME_INFO_STAFFS')}>
            <Form ref={formStaff} layout="vertical" size="middle" validateMessages={validateMessages}>
              <TableBlock dataSource={staffs} columns={columns} scroll={{ x: 1000 }} />
            </Form>
            <Button style={styles.addRowBtn} onClick={handleAddRow} disabled={isStaff || !isDraft || visibleAction}>
              {L('ADD_NEW_ROW')}
            </Button>
          </SectionBlock>

          {/* ── Air conditioner section ── */}
          <SectionBlock
            title={L('AIR_CONDITIONER_ITEM_INFO')}
            extra={
              <FormSwitch
                name="isUseAirConditioner"
                label=""
                onChange={handleShowTableElectric}
                disabled={isStaff || !isDraft}
              />
            }>
            {isShowTableElectric && (
              <>
                <Form ref={formElectricItem} layout="vertical" size="middle" validateMessages={validateMessages}>
                  <TableBlock dataSource={airConditioners} columns={columsItemElectric} scroll={{ x: 'max-content' }} />
                </Form>
                <div className="flex space-between">
                  <Button
                    style={styles.addRowBtn}
                    onClick={handleAddRowElectric}
                    disabled={isStaff || !isDraft || visibleActionAirConditioner}>
                    {L('ADD_NEW_ROW')}
                  </Button>
                  {isStaff && (
                    <div style={styles.totalAmountRow}>
                      <span style={styles.totalAmountLabel}>{L('TOTAL_AMOUNT')}</span>
                      <span style={styles.totalAmountValue}>VNĐ {formatNumber(totalPrice)}</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </SectionBlock>

          {/* ── Attachments ── */}
          <SectionBlock title={L('TRANS_DOCUMENT')}>
            <FileUploadWrapV2
              multiple
              parentId={idDocument}
              fileStore={fileStore}
              onRemoveFile={onRemoveFile}
              beforeUploadFile={beforeUploadFile}
              acceptedFileTypes={fileTypeGroup.documentAndImage}
              totalSize={50}
              maxSize={25}
              disabled={isStaff || !isDraft}
            />
          </SectionBlock>

          {/* ── Technician / security guard ── */}
          <SectionBlock title={L('OVERTIME_STAFF_ACTION')}>
            <Row gutter={[16, 0]}>
              <Col xs={24} sm={8}>
                <FormSelect label={L('OVERTIME_TECHNICIAN')} name="technicianId" options={listStaffFilter} />
              </Col>
              <Col xs={24} sm={8}>
                <FormInput label={L('OVERTIME_SECURITY_GUARD_NAME')} name="securityGuardName" />
              </Col>
            </Row>
          </SectionBlock>
        </Form>
      </Card>

      {/* ─── Approval history card ──────────────────────────────────── */}
      <Form ref={formHistoryAppropval} layout="vertical" validateMessages={validateMessages} size="middle">
        {overtimeTicketStore.editOvertimeRequest?.statusId !== ticketRequestStatusEnum.Draft && (
          <Card bordered={false} style={{ ...styles.card, marginTop: 12 }}>
            <span style={styles.sectionLabel}>{L('TRANS_APPROVAL')}</span>
            <Form.List name="histories">
              {(fields) => (
                <div style={styles.historyList}>
                  {fields.map((field, index) => (
                    <div key={field.key} style={styles.historyItem}>
                      <span style={styles.historyBadge}>
                        {L('LEVER_APPROVAL')} {index + 1}
                      </span>
                      <Row gutter={[16, 0]} style={{ flex: 1 }}>
                        <Col xs={24} sm={4}>
                          <FormInput label={L('POSITION_APPROVAL')} name={[field.name, 'position', 'name']} disabled />
                        </Col>
                        <Col xs={24} sm={4}>
                          <FormInput
                            disabled
                            rule={rules.address}
                            label={L('USER_APPROVAL')}
                            name={[field.name, 'approvedUser', 'displayName']}
                          />
                        </Col>
                        <Col xs={24} sm={4}>
                          <FormInput
                            rule={rules.address}
                            disabled
                            label={L('STATUS_APPROVAL')}
                            name={[field.name, 'status', 'name']}
                          />
                        </Col>
                        <Col xs={24} sm={4}>
                          <FormDatePicker
                            dateTimeFormat={timeDateFormat}
                            disabled
                            label={L('DATE_APPROVAL')}
                            name={[field.name, 'lastModificationTime']}
                          />
                        </Col>
                        <Col xs={24} sm={8}>
                          <FormTextArea
                            disabled
                            rows={3}
                            label={L('DESCRIPTION_APPROVAL')}
                            name={[field.name, 'description']}
                          />
                        </Col>
                      </Row>
                    </div>
                  ))}
                </div>
              )}
            </Form.List>
          </Card>
        )}
      </Form>

      <ApprovalOrRejectModal
        visible={isShowModalApprocal}
        typeModalAproval={typeModalAproval}
        onCancel={onCloseModal}
        onOke={(message, typeModalAprovalParam) => handleApprovalOrReject(message, typeModalAprovalParam)}
      />
    </WrapPageScroll>
  )
})

export default OvertimeTicketDetail
