import { useState, useEffect } from 'react'
import { Col, Form, Row, Card, Button, Modal, Select, Input, Table, Divider } from 'antd'
import { validateMessages } from '@lib/validation'
import { L, LNotification } from '@lib/abpUtility'
import WrapPageScroll from '@components/WrapPageScroll'
import FileStore from '@stores/common/fileStore'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import Stores from '@stores/storeIdentifier'
import WaterFormStore from '@stores/meterReading/waterFormStore'
import { filterOptions, notifyInfo } from '@lib/helper'
import AppConsts, { appStatusColors, fileTypeGroup } from '@lib/appconst'
import rules from './validation'
import companyService from '@services/project/companyService'
import packageFeeService from '@services/fee/packageFeeService'
import { EditableCell } from '@components/DataTableV2/EditableCell'
import { CheckCircleFilled, CloseCircleFilled, EditFilled } from '@ant-design/icons'
import columnsWaterReading from './columnsWaterReading'
import { v4 as uuid } from 'uuid'
import FileUploadWrapV2 from '@components/FileUploadV2'
import feeTypeService from '@services/fee/feeTypeService'
import { inject, observer } from 'mobx-react'
import contractOfficeService from '@services/project/contractOfficeService'
import meterCatalogService from '@services/meterReading/meterCatalogService'
import React from 'react'

const { align } = AppConsts
const confirm = Modal.confirm

export interface IWaterFormProps {
  navigate: any
  params: any
  location: any
  fileStore: FileStore
  waterFormStore: WaterFormStore
}

// ─── Design tokens ────────────────────────────────────────────────────────────
const t = {
  textMuted: '#6B7280',
  border: '#E5E7EB',
  radiusMd: 8,
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  card: {
    borderRadius: t.radiusMd,
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  sectionLabel: {
    display: 'inline-block',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: t.textMuted,
    marginBottom: 12,
  },
  divider: {
    margin: '20px 0 16px',
    borderColor: t.border,
  },
}

// ─── Reusable section block ───────────────────────────────────────────────────
interface SectionBlockProps {
  title: string
  children: React.ReactNode
  noDivider?: boolean
}
const SectionBlock: React.FC<SectionBlockProps> = ({ title, children, noDivider }) => (
  <>
    {!noDivider && <Divider style={s.divider} />}
    <span style={s.sectionLabel}>{title}</span>
    {children}
  </>
)

// ─── Component ────────────────────────────────────────────────────────────────
const WaterFormDetail = inject(Stores.WaterFormStore, Stores.FileStore)(
  observer((props: IWaterFormProps) => {
    const { navigate, params, location, fileStore, waterFormStore } = props

    const [formRef] = Form.useForm()
    const [formItemWaterReading] = Form.useForm()

    const [files, setFiles] = useState<any[]>([])
    const [idDocument, setIdDocument] = useState<any>(undefined)
    const [listCompany, setListCompany] = useState<any[]>([])
    const [listLA, setListLA] = useState<any[]>([])
    const [listPeriod, setListPeriod] = useState<any[]>([])
    const [selectedPeriod, setSelectedPeriod] = useState<any>(undefined)
    const [uniqueId, setUniqueId] = useState<string>('')
    const [previousDataRow, setPreviousDataRow] = useState<any>(undefined)
    const [visibleAction, setVisibleAction] = useState<boolean>(false)
    const [itemWaterReading, setItemWaterReading] = useState<any[]>([])
    const watchCompanyId = Form.useWatch('companyId', formRef)

    const isEditing = (record: any) => record.id === uniqueId

    useEffect(() => {
      const init = async () => {
        const [, currentFeePackage] = await Promise.all([
          getistCompanies(),
          handleCurrentFeePackage(),
          getLsitPeriod('')
        ])
        await getDetail(params?.id, currentFeePackage)
      }
      init()
    }, [])

    useEffect(() => {
      getListLeaseAgreements()
    }, [watchCompanyId])

    const handleCurrentFeePackage = () => feeTypeService.getCurrent()

    const getDetail = async (id?: any, currentFeePackage?: any) => {
      if (id) {
        await waterFormStore.getFormDraft(id)
        formRef.setFieldsValue({ ...waterFormStore.meterDetail })
        setIdDocument(waterFormStore.meterDetail?.uniqueId)
        setItemWaterReading(waterFormStore.meterDetail?.waterDetails)
        await loadSelectedPeriod(waterFormStore.meterDetail)
      } else if (location.state?.copyId) {
        await waterFormStore.getFormDraft(location.state.copyId)
        const clearedDetails = waterFormStore.meterDetail?.waterDetails?.map((item: any) => ({
          ...item,
          previousReading: item.newReading,
          newReading: null,
          quantityConsumption: null,
          quantity: null
        }))
        formRef.setFieldsValue({
          companyId: waterFormStore.meterDetail.companyId,
          waterDetails: clearedDetails
        })
        setIdDocument(waterFormStore.meterDetail?.uniqueId)
        setItemWaterReading(clearedDetails)
      } else {
        await waterFormStore.initCreate()
        setItemWaterReading([])
        formRef.setFieldsValue({
          ...waterFormStore.meterDetail,
          feePackageId: currentFeePackage?.id ?? undefined
        })
        await loadSelectedPeriod({ feePackageId: currentFeePackage?.id, feePackage: currentFeePackage })
      }
    }

    const checkValidListWater = (listItemWater: any[]) => {
      const isValid = listItemWater.every(
        (item) => item.previousReading !== null && item.newReading !== null
      )
      if (!isValid) {
        notifyInfo(LNotification('WARNING'), LNotification('TABLE_INDEX_NOT_NULL'))
      }
      return isValid
    }

    const onSave = () => {
      if (!checkValidListWater(itemWaterReading)) return
      formRef.validateFields().then(async (values: any) => {
        const body = {
          ...values,
          waterDetails: itemWaterReading.map((item: any) => ({
            id: typeof item.id !== 'number' ? 0 : item.id,
            unitMeterWaterId: item.unitMeterWaterId || (typeof item.id === 'number' ? item.id : 0),
            newReading: item.newReading != null ? Number(item.newReading) : 0
          }))
        }
        if (params?.id) {
          await waterFormStore.update({ ...body, id: waterFormStore?.meterDetail?.id }, files)
        } else {
          delete body.id
          // Truyền thẳng File gốc: spread { ...file } làm mất binary → FormData gửi "[object Object]"
          await waterFormStore.create({ ...body }, files)
        }
        navigate(portalLayouts.meterWaterOffice.path)
      })
    }

    const getistCompanies = async () => {
      const list = await companyService.getListByProject()
      setListCompany(list)
    }

    // Đổi công ty: bỏ hợp đồng đã chọn và bảng chỉ số sinh ra từ hợp đồng đó.
    const onChangeCompany = () => {
      formRef.setFieldsValue({ leaseAgreementId: undefined })
      setItemWaterReading([])
      setUniqueId('')
      setVisibleAction(false)
    }

    const getListLeaseAgreements = async (keyword?: string) => {
      const list = await contractOfficeService.getAll({
        keyword,
        companyId: watchCompanyId,
        isCurrent: true,
        isActive: true,
        maxResultCount: 1000
      })
      setListLA(list.items)
    }

    const getListUnit = async () => {
      const LaId = formRef.getFieldValue('leaseAgreementId')
      const companyId = formRef.getFieldValue('companyId')
      const leaseData = listLA.find((item: any) => item.id === LaId)
      setUniqueId('')
      setVisibleAction(false)
      if (companyId && leaseData) {
        const listUnitFromLA = leaseData?.leaseAgreementUnit?.map((item: any) => item.unit) || []
        const meterPromises = listUnitFromLA.map(async (unit: any) => {
          try {
            const meters = await meterCatalogService.getWaterMeters({ unitId: unit.id, isActive: true })
            if (meters && meters.length) {
              return meters.map((m: any) => ({
                id: uuid(),
                unitMeterWaterId: m.id,
                meterCode: m.meterCode,
                meterName: m.meterName,
                serialNumber: m.serialNumber,
                unitId: m.unitId,
                fullUnitCode: unit?.fullUnitCode,
                unit: { id: unit.id, fullUnitCode: unit?.fullUnitCode },
                previousReading: m.lastIndex ?? 0,
                newReading: m.newIndex ?? null,
                quantityConsumption: null
              }))
            }
          } catch (e) {
            // fallback if backend endpoint is not ready
          }
          return [{
            id: uuid(),
            unitMeterWaterId: undefined,
            fullUnitCode: unit?.fullUnitCode,
            unitId: unit?.id,
            unit: { id: unit.id, fullUnitCode: unit?.fullUnitCode },
            previousReading: null,
            newReading: null,
            quantityConsumption: null
          }]
        })
        const metersPerUnit = await Promise.all(meterPromises)
        setItemWaterReading([].concat(...metersPerUnit))
      } else {
        setItemWaterReading([])
      }
    }

    const getLsitPeriod = async (keyword: string) => {
      const list = await packageFeeService.getList({ keyword, isClosed: false })
      setListPeriod(list)
    }

    // Kỳ phí của phiếu có thể đã đóng nên không nằm trong listPeriod (isClosed: false)
    // → giữ riêng để Select hiển thị tên kỳ thay vì id.
    const loadSelectedPeriod = async (detail: any) => {
      const feePackageId = detail?.feePackageId
      if (!feePackageId) return
      const period = detail?.feePackage?.name
        ? detail.feePackage
        : await packageFeeService.get(feePackageId).catch(() => undefined)
      if (period?.name) setSelectedPeriod({ id: feePackageId, name: period.name })
    }

    const periodOptions =
      selectedPeriod && !(listPeriod ?? []).some((item: any) => item.id === selectedPeriod.id)
        ? [selectedPeriod, ...(listPeriod ?? [])]
        : listPeriod ?? []

    const onCancel = () => {
      confirm({
        title: LNotification('ARE_YOU_SURE'),
        okText: L('BTN_YES'),
        cancelText: L('BTN_NO'),
        onOk: () => navigate(portalLayouts.meterWaterOffice.path)
      })
    }

    const beforeUploadFile = (file: any) => {
      setFiles((prev) => [...prev, file])
      return false
    }

    const onRemoveFile = (file: any) => {
      setFiles((prev) => {
        const index = prev.indexOf(file)
        const newFileList = [...prev]
        newFileList.splice(index, 1)
        return newFileList
      })
    }

    const saveRow = async (id: any) => {
      const values = await formItemWaterReading.validateFields()
      const foundItem = itemWaterReading.find((item: any) => item.id === uniqueId)
      if (foundItem) {
        values.quantityConsumption = Number(values?.newReading) - Number(foundItem?.previousReading || 0)
        values.quantity = values?.quantityConsumption > 0 ? values?.quantityConsumption : 0

        if (id !== undefined) values.id = id
        Object.assign(foundItem, { ...foundItem, ...values })
      }
      setVisibleAction(false)
      setUniqueId('')
      setPreviousDataRow(undefined)
      formItemWaterReading?.resetFields()
    }

    const handleCancleRow = async (id: any) => {
      if (previousDataRow === undefined) {
        setItemWaterReading((prev) => prev.filter((item: any) => item.id !== id))
      }
      setVisibleAction(false)
      setUniqueId('')
      setPreviousDataRow(undefined)
    }

    const renderActions = (isLoading?: boolean) => (
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button onClick={onCancel}>{L('BTN_CANCEL')}</Button>
        <Button disabled={visibleAction} type="primary" onClick={onSave} loading={isLoading}>
          {L('BTN_SAVE')}
        </Button>
      </div>
    )

    const { isLoading } = waterFormStore

    const columns = columnsWaterReading(
      {
        title: L('FILE_DOCUMENT_ACTION'),
        dataIndex: 'action',
        key: 'action',
        fixed: align.right,
        align: align.center,
        width: 50,
        render: (_: any, row: any) =>
          uniqueId === row.id ? (
            <div className="d-flex justify-content-center w-100">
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
            <div className="d-flex justify-content-center w-100">
              <Button
                disabled={visibleAction && uniqueId !== row.id}
                size="small"
                shape="circle"
                icon={<EditFilled />}
                onClick={() => {
                  formItemWaterReading.setFieldsValue({ ...row })
                  setUniqueId(row?.id)
                  setVisibleAction(true)
                  setPreviousDataRow({ ...row })
                }}
              />
            </div>
          )
      },
      isEditing
    )

    return (
      <WrapPageScroll renderActions={() => renderActions(isLoading)}>
        <Card bordered={false} style={s.card}>
          <Form
            form={formRef}
            layout="vertical"
            onFinish={onSave}
            onAbort={onCancel}
            validateMessages={validateMessages}
            size="middle">

            {/* ── Contract / period ── */}
            <Row gutter={[16, 0]}>
              <Col xs={24} sm={8}>
                <Form.Item label={L('CONTRACT_COMPANY')} name="companyId" rules={rules.required}>
                  <Select
                    showSearch
                    allowClear
                    disabled={location?.state?.copyId}
                    filterOption={filterOptions}
                    onChange={onChangeCompany}
                    className="full-width">
                    {listCompany.map((item: any) => (
                      <Select.Option key={item.id} value={item.id}>
                        {item.name}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item label={L('CONTRACT_REFERENCE_NUMBER')} name="leaseAgreementId" rules={rules.required}>
                  <Select
                    showSearch
                    allowClear
                    onChange={() => getListUnit()}
                    disabled={location?.state?.copyId}
                    filterOption={filterOptions}
                    className="full-width"
                    onSearch={(val) => getListLeaseAgreements(val)}>
                    {listLA.map((item: any) => (
                      <Select.Option key={item.id} value={item.id}>
                        {item.referenceNumber}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item label={L('METER_PERIOD')} name="feePackageId" rules={rules.required}>
                  <Select
                    showSearch
                    allowClear
                    filterOption={filterOptions}
                    className="full-width"
                    onSearch={getLsitPeriod}>
                    {periodOptions.map((item: any) => (
                      <Select.Option key={item.id} value={item.id}>
                        {item.name}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item label={L('METER_NOTE')} name="note">
                  <Input.TextArea rows={3} />
                </Form.Item>
              </Col>
            </Row>

            {/* ── Water reading table ── */}
            <SectionBlock title={L('METER_WATER_READING')}>
              <Form form={formItemWaterReading} layout="vertical" size="middle" validateMessages={validateMessages}>
                <style>{`.ant-table-wrapper { margin-bottom: 0 }`}</style>
                <Table
                  pagination={false}
                  size="small"
                  components={{ body: { cell: EditableCell } }}
                  bordered
                  dataSource={itemWaterReading}
                  columns={columns}
                  rowKey={(record) => record.id}
                  scroll={{ x: 1000, scrollToFirstRowOnChange: true }}
                />
              </Form>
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
              />
            </SectionBlock>
          </Form>
        </Card>
      </WrapPageScroll>
    )
  })
)

export default withRouter(WaterFormDetail)
