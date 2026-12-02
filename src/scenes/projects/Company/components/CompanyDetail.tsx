import { useEffect, useState } from 'react'
import { Col, Form, Row, Card, Modal, Button, Input, Select, Tabs, Table, Tag, Typography } from 'antd'
import { SyncOutlined } from '@ant-design/icons'
import { isGranted, isGrantedAny, L, LNotification } from '../../../../lib/abpUtility'
import { validateMessages } from '../../../../lib/validation'
import AppConsts, { appPermissions, fileTypeGroup } from '../../../../lib/appconst'
import { inject, observer } from 'mobx-react'
import Stores from '../../../../stores/storeIdentifier'
import CompanyStore from '../../../../stores/project/companyStore'
import SalesOrganizationStore from '../../../../stores/project/salesOrganizationStore'
import WrapPageScroll from '../../../../components/WrapPageScroll'
import ProjectStore from '../../../../stores/project/projectStore'
import { portalLayouts } from '../../../../components/Layout/Router/router.config'
import { UnitUserModel } from '../../../../models/User/IUserModel'
import FileStore from '../../../../stores/common/fileStore'
import SessionStore from '../../../../stores/sessionStore'
import rules from './validation'
import withRouter from '@components/Layout/Router/withRouter'
import FileUploadWrapV2 from '@components/FileUploadV2'
import NoRole from '@components/ComponentNoRole'
import FormInput from '@components/FormItem/FormInput'
import FormDatePicker from '@components/FormItem/FormDatePicker'
import { BpType } from '../../../../models/Project/Company/CompanyModel'
import { notifyError, notifySuccess } from '../../../../lib/helper'
import { renderDateTime } from '../../../../lib/helper'
import dayjs from 'dayjs'
import FormSelect from '@components/FormItem/FormSelect'
import CustomerGroupStore from '@stores/project/customerGroupStore'
import { countryOptionEnum } from '@lib/enum'

const { companyType } = AppConsts
const { confirm } = Modal
const { Option } = Select

const tabKeys = {
  tabInfo: 'tabInfo',
  tabSyncHistory: 'tabSyncHistory'
}

export interface ICompanyFormProps {
  navigate: any
  params: any
  companyStore: CompanyStore
  projectStore: ProjectStore
  fileStore: FileStore
  sessionStore: SessionStore
  salesOrganizationStore: SalesOrganizationStore
  customerGroupStore: CustomerGroupStore
}

const CompanyDetail = inject(
  Stores.CompanyStore,
  Stores.ProjectStore,
  Stores.FileStore,
  Stores.SessionStore,
  Stores.CustomerGroupStore,
  Stores.SalesOrganizationStore
)(
  observer((props: ICompanyFormProps) => {
    const { companyStore, projectStore, fileStore, navigate, params, salesOrganizationStore, customerGroupStore } =
      props
    const [isDirty, setIsDirty] = useState(false)
    const [tabActiveKey, setTabActiveKey] = useState(tabKeys.tabInfo)
    const [files, setFiles] = useState<any[]>([])
    const [idDocument, setIdDocument] = useState<any>(undefined)
    const [bpType, setBpType] = useState<number | undefined>(undefined)
    const [syncHistoryModalData, setSyncHistoryModalData] = useState<any>(null)
    const [formcontactCountryId, setFormcontactCountryId] = useState<number | undefined>(undefined)
    const [formcontactProvinceId, setFormcontactProvinceId] = useState<number | undefined>(undefined)
    const [formcontactDistrictId, setFormcontactDistrictId] = useState<number | undefined>(undefined)
    const [formpermanentCountryId, setFormpermanentCountryId] = useState<number | undefined>(undefined)
    const [formpermanentProvinceId, setFormpermanentProvinceId] = useState<number | undefined>(undefined)
    const [formpermanentDistrictId, setFormpermanentDistrictId] = useState<number | undefined>(undefined)
    const [form] = Form.useForm()

    const initDefault = async () => {
      const { editCompany } = companyStore
      if (editCompany?.id) {
        projectStore.unitUserOptions = [UnitUserModel.assign(companyStore.editCompany)]
      }
    }

    const getDetail = async (id?) => {
      if (!id) {
        fileStore.currentFiles = []
        await companyStore.createCompany()
        // Set default salesOrganizationId nếu có item với salesOrg = 3070
        const defaultSalesOrg = salesOrganizationStore.salesOrganizations.find(
          (item) => String(item?.salesOrg) === '3070'
        )
        if (defaultSalesOrg) {
          form.setFieldsValue({ ...companyStore.editCompany, salesOrganizationId: defaultSalesOrg.id })
        } else {
          form.setFieldsValue({ ...companyStore.editCompany })
        }
      } else {
        await companyStore.get(id)
        setIdDocument(companyStore.editCompany?.documentFileId)
        setBpType(companyStore.editCompany?.bpType)
        form.setFieldsValue({ ...companyStore.editCompany })
      }
      syncAddressStateFromForm()
    }

    const toTitleCase = (str: string) => str.toLowerCase().replace(/(^|\s)\S/gu, (char) => char.toUpperCase())
    const getName = (arr: any[], id: any) =>
      arr.find((x) => (x.value ?? x.id) === id)?.name || arr.find((x) => (x.value ?? x.id) === id)?.label || ''
    //TODO: Anh Tiến bảo thêm logic: nếu districtId > 1000 thì ko show
    const computeFullPrimaryAddress = () => {
      const contactDistrictId = form.getFieldValue('contactDistrictId')
      const districtName =
        contactDistrictId > 1000 ? '' : toTitleCase(getName(projectStore.districtOptions, contactDistrictId))
      const provinceName = toTitleCase(getName(projectStore.provinceOptions, form.getFieldValue('contactProvinceId')))
      const full = [
        form.getFieldValue('primaryAddress') || '',
        toTitleCase(getName(projectStore.communeOptions, form.getFieldValue('contactCommuneId'))),
        districtName,
        districtName && provinceName && districtName === provinceName ? '' : provinceName,
        toTitleCase(getName(projectStore.countryOptions, form.getFieldValue('contactCountryId')))
      ]
        .filter(Boolean)
        .join(', ')
      form.setFieldValue('fullPrimaryAddress', full)
    }

    const computeFullPermanentAddress = () => {
      const permanentAddress = form.getFieldValue('permanentAddress')
      const permanentDistrictId = form.getFieldValue('permanentDistrictId')
      const districtName =
        permanentDistrictId > 1000 ? '' : toTitleCase(getName(projectStore.districtOptions, permanentDistrictId))
      const provinceName = toTitleCase(getName(projectStore.provinceOptions, form.getFieldValue('permanentProvinceId')))
      const full = [
        permanentAddress || '',
        toTitleCase(getName(projectStore.communeOptions, form.getFieldValue('permanentCommuneId'))),
        districtName,
        districtName && provinceName && districtName === provinceName ? '' : provinceName,
        toTitleCase(getName(projectStore.countryOptions, form.getFieldValue('permanentCountryId')))
      ]
        .filter(Boolean)
        .join(', ')

      if (permanentAddress) {
        form.setFieldValue('fullPermanentAddress', full)
      } else {
        form.setFieldValue('fullPermanentAddress', null)
      }
    }

    const syncAddressStateFromForm = () => {
      setFormcontactCountryId(form.getFieldValue('contactCountryId'))
      setFormcontactProvinceId(form.getFieldValue('contactProvinceId'))
      setFormcontactDistrictId(form.getFieldValue('contactDistrictId'))
      setFormpermanentCountryId(form.getFieldValue('permanentCountryId'))
      setFormpermanentProvinceId(form.getFieldValue('permanentProvinceId'))
      setFormpermanentDistrictId(form.getFieldValue('permanentDistrictId'))
      computeFullPrimaryAddress()
      computeFullPermanentAddress()
    }

    useEffect(() => {
      if (isGranted(appPermissions.company.detail)) {
        const initPage = async () => {
          await salesOrganizationStore.getAll(true)
          await customerGroupStore.getAll(true)
          await getDetail(params?.id)
          await initDefault()

          companyStore.getListLegalEntity()
          companyStore.getListTitle()
          projectStore.getListCountry({})
          projectStore.getListProvince({})
          projectStore.getListDistrict({})
          projectStore.getListCommune({})
        }
        initPage()
      }
    }, [])

    const beforeUploadFile = (file) => {
      setFiles((prev) => [...prev, file])
      return false
    }

    const onRemoveFile = (file) => {
      setFiles((prev) => {
        const newList = [...prev]
        newList.splice(newList.indexOf(file), 1)
        return newList
      })
    }

    const onSave = (notify = true) => {
      form.validateFields().then(async (values: any) => {
        const companyName =
          values.bpType !== BpType.Personal
            ? values.companyName?.trim()?.toUpperCase()
            : values.firstName + ' ' + values.lastName
        const companyLegalName =
          values.bpType !== BpType.Personal
            ? values.companyLegalName?.trim()?.toUpperCase()
            : values.firstName + ' ' + values.lastName
        if (companyStore.editCompany?.id) {
          isGranted(appPermissions.company.update) &&
            (await companyStore.update(
              {
                ...companyStore.editCompany,
                ...values,
                companyTypeId: companyType.tenant,
                companyName,
                companyLegalName
              },
              files,
              notify
            ))
        } else {
          isGranted(appPermissions.company.create) &&
            (await companyStore.create(
              { ...values, companyTypeId: companyType.tenant, companyName, companyLegalName },
              files
            ))
          navigate(portalLayouts.companies.path)
        }
      })
    }

    const onCancel = () => {
      if (isDirty) {
        confirm({
          title: LNotification('ARE_YOU_SURE'),
          okText: L('BTN_YES'),
          cancelText: L('BTN_NO'),
          onOk: () => navigate(portalLayouts.companies.path)
        })
        return
      }
      navigate(portalLayouts.companies.path)
    }
    const onSyncToSap = async () => {
      Modal.confirm({
        title: LNotification('CONFIRM_SYNC_SAP'),
        okText: L('BTN_CONFIRM'),
        cancelText: L('_NO'),
        onOk: async () => {
          await onSave(false)
          const id = companyStore.editCompany?.id
          if (!id) return
          const result = await companyStore.syncToSap(id)
          if (result?.success) {
            notifySuccess(LNotification('SUCCESS'), result.sapPartnerNumber || '')
            await getDetail(id)
          } else {
            notifyError(L('ERROR'), result?.errorMessage || L('SYNC_FAILED'))
          }
        }
      })
    }

    const onOpenSyncHistory = async () => {
      const id = companyStore.editCompany?.id
      if (!id) return
      await companyStore.getSyncHistory(id)
    }

    const renderSapStatus = () => {
      const { editCompany } = companyStore
      if (!editCompany?.id) return null
      return (
        <Row gutter={[16, 8]} style={{ marginBottom: 8 }}>
          <Col>
            {editCompany.isSyncedToSap ? (
              <Tag color="success">
                {L('COMPANY_SAP_SYNCED')} — {editCompany.sapPartnerNumber}
              </Tag>
            ) : (
              <Tag color="default">{L('COMPANY_SAP_NOT_SYNCED')}</Tag>
            )}
          </Col>
          {isGranted(appPermissions.company.syncSap) && (
            <Col>
              <Button
                icon={<SyncOutlined />}
                size="small"
                loading={companyStore.isSyncing}
                onClick={onSyncToSap}
                shape="round">
                {L('COMPANY_BTN_SYNC_SAP')}
              </Button>
            </Col>
          )}
        </Row>
      )
    }

    const syncHistoryColumns = [
      {
        title: L('COMPANY_SYNC_TIME'),
        dataIndex: 'createdTime',
        render: (v) => renderDateTime(dayjs(v))
      },
      {
        title: L('COMPANY_SYNC_STATUS'),
        dataIndex: 'status',
        render: (v) => <Tag color="success">{v}</Tag>
      },
      {
        title: L('COMPANY_SAP_PARTNER_NUMBER'),
        dataIndex: 'responsePayload'
      },
      {
        title: L('COMPANY_SYNC_ATTEMPT'),
        dataIndex: 'attemptNumber'
      },
      {
        title: '',
        render: (_, record) => (
          <Button size="small" onClick={() => setSyncHistoryModalData(record)}>
            {L('BTN_VIEW')}
          </Button>
        )
      }
    ]

    const renderActions = (isLoading?) => (
      <Row>
        <Col sm={{ span: 24 }}>
          <Button className="mr-1" onClick={onCancel} shape="round">
            {L('BTN_CANCEL')}
          </Button>
          {tabActiveKey === tabKeys.tabInfo &&
            isGranted(companyStore.editCompany?.id ? appPermissions.company.update : appPermissions.company.create) && (
              <Button
                type="primary"
                disabled={companyStore.editCompany?.id && !isGrantedAny(appPermissions.company.update)}
                onClick={() => onSave()}
                loading={isLoading}
                shape="round">
                {L('BTN_SAVE')}
              </Button>
            )}
        </Col>
      </Row>
    )

    if (!isGranted(appPermissions.company.detail)) return <NoRole />

    const isOrg = bpType === BpType.Organization || bpType === BpType.Internal
    const isInternal = bpType === BpType.Internal
    const isPersonal = bpType === BpType.Personal
    const { countryOptions, provinceOptions, districtOptions, communeOptions } = projectStore
    const { listLegalEntity, listTitle } = companyStore

    return (
      <WrapPageScroll renderActions={() => renderActions(companyStore.isLoading)}>
        <Card bordered={false} style={{ minHeight: 750 }}>
          {renderSapStatus()}
          <Tabs
            activeKey={tabActiveKey}
            onChange={async (key) => {
              setTabActiveKey(key)
              if (key === tabKeys.tabSyncHistory) await onOpenSyncHistory()
            }}>
            <Tabs.TabPane tab={L('COMPANY_TAB_INFO')} key={tabKeys.tabInfo}>
              <Form
                form={form}
                layout="vertical"
                onFinish={onSave}
                onValuesChange={(changed) => {
                  setIsDirty(true)
                  if (changed.bpType !== undefined) setBpType(changed.bpType)
                }}
                validateMessages={validateMessages}
                size="middle">
                {/* ── Thông tin chung ── */}
                <Row gutter={[16, 0]}>
                  <Col sm={{ span: 6 }}>
                    <Form.Item label={L('COMPANY_BP_TYPE')} name="bpType" rules={rules.bpType}>
                      <Select placeholder={L('COMPANY_BP_TYPE')} disabled={companyStore.editCompany?.isSyncedToSap}>
                        <Option value={BpType.Personal}>{L('COMPANY_BP_PERSONAL')}</Option>
                        <Option value={BpType.Organization}>{L('COMPANY_BP_ORGANIZATION')}</Option>
                        <Option value={BpType.Internal}>{L('COMPANY_BP_INTERNAL')}</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <Form.Item label={L('COMPANY_CUSTOMER_GROUP')} name="bpKind">
                      <Select
                        showSearch
                        optionFilterProp="label"
                        placeholder={L('COMPANY_CUSTOMER_GROUP')}
                        loading={customerGroupStore.isLoading}
                        options={customerGroupStore.customerGroups.map((s) => ({
                          value: s.code,
                          label: `${s.code} - ${s.name}`
                        }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <Form.Item label={L('COMPANY_SALES_ORG')} name="salesOrganizationId" rules={rules.required}>
                      <Select
                        disabled={companyStore.editCompany?.isSyncedToSap}
                        showSearch
                        optionFilterProp="label"
                        placeholder={L('COMPANY_SALES_ORG')}
                        loading={salesOrganizationStore.isLoading}
                        options={salesOrganizationStore.salesOrganizations.map((s) => ({
                          value: s.id,
                          label: `${s.salesOrg} - ${s.name}`
                        }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <Form.Item
                      label={L(isOrg ? 'COMPANY_TAX' : 'CUSTOMER_TAX_ID')}
                      name="companyTax"
                      rules={[...rules.required, ...rules.maxText35]}>
                      <Input />
                    </Form.Item>
                  </Col>
                  {isOrg && (
                    <>
                      <Col sm={{ span: 6 }}>
                        <Form.Item
                          label={L('COMPANY_SHORT_NAME')}
                          name="companyName"
                          getValueFromEvent={(e) => e.target.value?.toUpperCase()}
                          normalize={(value) => value?.toUpperCase()}
                          rules={[...rules.maxText35, ...rules.required]}>
                          <Input style={{ textTransform: 'uppercase' }} />
                        </Form.Item>
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <Form.Item
                          label={L('COMPANY_LEGAL_NAME')}
                          name="companyLegalName"
                          getValueFromEvent={(e) => e.target.value?.toUpperCase()}
                          normalize={(value) => value?.toUpperCase()}
                          rules={[...rules.maxText140, ...rules.required]}>
                          <Input style={{ textTransform: 'uppercase' }} />
                        </Form.Item>
                      </Col>
                    </>
                  )}

                  {isInternal && (
                    <Col sm={{ span: 6 }}>
                      <Form.Item
                        label={L('COMPANY_CODE')}
                        name="tradingPartnerNo"
                        rules={[...rules.maxText35, ...rules.required]}>
                        <Input />
                      </Form.Item>
                    </Col>
                  )}
                  <Col sm={{ span: 6 }}>
                    <Form.Item label={L('COMPANY_EMAIL')} name="primaryEmail" rules={rules.emailAddress}>
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <Form.Item label={L('COMPANY_MOBILE')} name="primaryPhone" rules={rules.phoneNumber2}>
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <Form.Item label={L('COMPANY_CONTACT_ADDRESS')} name="primaryAddress" rules={[...rules.maxText200]}>
                      <Input.TextArea rows={1} onChange={computeFullPrimaryAddress} />
                    </Form.Item>
                  </Col>
                </Row>

                {/* ── Địa chỉ liên lạc ── */}

                <Row gutter={[16, 0]}>
                  <Col sm={{ span: 6 }}>
                    <FormSelect
                      label={L('COMPANY_CONTACT_COUNTRY')}
                      name="contactCountryId"
                      options={countryOptions}
                      initialValue={countryOptionEnum.Vietnam}
                      // rule={rules.required}
                      onChange={(value) => {
                        setFormcontactCountryId(value)
                        form.resetFields(['contactProvinceId', 'contactDistrictId', 'contactCommuneId'])
                        setFormcontactProvinceId(undefined)
                        setFormcontactDistrictId(undefined)
                        computeFullPrimaryAddress()
                      }}
                    />
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <FormSelect
                      label={L('COMPANY_CONTACT_PROVINCE')}
                      name="contactProvinceId"
                      // rule={rules.required}
                      onChange={(value) => {
                        setFormcontactProvinceId(value)
                        form.resetFields(['contactDistrictId', 'contactCommuneId'])
                        setFormcontactDistrictId(undefined)
                        computeFullPrimaryAddress()
                      }}
                      options={provinceOptions.filter((p) => p.countryId === formcontactCountryId)}
                    />
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <FormSelect
                      label={L('COMPANY_CONTACT_DISTRICT')}
                      name="contactDistrictId"
                      // rule={rules.required}
                      onChange={(value) => {
                        setFormcontactDistrictId(value)
                        form.resetFields(['contactCommuneId'])
                        computeFullPrimaryAddress()
                      }}
                      options={districtOptions.filter((d) => d.provinceId === formcontactProvinceId)}
                    />
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <FormSelect
                      label={L('COMPANY_CONTACT_COMMUNE')}
                      name="contactCommuneId"
                      // rule={rules.required}
                      onChange={computeFullPrimaryAddress}
                      options={communeOptions.filter((c) => c.districtId === formcontactDistrictId)}
                    />
                  </Col>
                  <Col sm={{ span: 24 }}>
                    <FormInput name="fullPrimaryAddress" label={L('COMPANY_FULL_CONTACT_ADDRESS')} disabled />
                  </Col>
                </Row>

                {/* ── Thông tin cá nhân / ĐDPL ── */}

                <Row gutter={[16, 0]} className="mt-2">
                  <Col sm={{ span: 24 }}>
                    <Typography.Text strong>
                      {isPersonal ? L('COMPANY_SECTION_PERSONAL') : L('COMPANY_SECTION_ORGANIZATION')}
                    </Typography.Text>
                  </Col>

                  <Col sm={{ span: 6 }}>
                    <FormInput
                      name="firstName"
                      label={L(isOrg ? 'REPRESENTATIVE_FIRST_NAME' : 'COMPANY_FIRST_NAME')}
                      rule={[...(isPersonal ? rules.required : []), ...rules.maxText35]}
                    />
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <FormInput
                      name="lastName"
                      label={L(isOrg ? 'REPRESENTATIVE_LAST_NAME' : 'COMPANY_LAST_NAME')}
                      rule={[...(isPersonal ? rules.required : []), ...rules.maxText35]}
                    />
                  </Col>
                  <Col sm={{ span: 6 }}>
                    <FormSelect
                      name="titleId"
                      label={L('CUSTOMER_DETAIL_TITLE')}
                      options={listTitle?.map((i) => ({ value: i.id ?? i.key, label: i.name ?? i.title }))}
                    />
                  </Col>
                  {/* ── Thông tin doanh nghiệp ── */}
                  {isOrg && (
                    <>
                      <Col sm={{ span: 6 }}>
                        <FormInput
                          name="businessLicense"
                          label={L('COMPANY_BUSINESS_LICENSE')}
                          rule={rules.maxText200}
                        />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormDatePicker name="licenseIssueDate" label={L('COMPANY_LICENSE_ISSUE_DATE')} />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormInput
                          name="licenseIssuePlace"
                          label={L('COMPANY_LICENSE_ISSUE_PLACE')}
                          rule={rules.maxText200}
                        />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormDatePicker name="licenseReissueDate" label={L('COMPANY_LICENSE_REISSUE_DATE')} />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormSelect
                          label={L('COMPANY_CONTACT_LEGAL_ENTITY')}
                          name="legalEntityId"
                          // rule={rules.required}
                          options={listLegalEntity}
                        />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormInput name="companyPhone" label={L('COMPANY_COMPANY_PHONE')} rule={rules.phoneNumber2} />
                      </Col>

                      <Col sm={{ span: 6 }}>
                        <FormInput name="companyFax" label={L('COMPANY_FAX')} rule={rules.maxText35} />
                      </Col>
                    </>
                  )}

                  <Col sm={{ span: 6 }}>
                    <FormInput
                      name="permanentAddress"
                      label={L(isOrg ? 'COMPANY_HEADQUARTERS_ADDRESS' : 'CUSTOMER_PERMANENT_ADDRESS')}
                      rule={[...rules.maxText200, ...rules.required]}
                      onChange={computeFullPermanentAddress}
                    />
                  </Col>

                  <Col sm={{ span: 24 }}>
                    <Row gutter={[16, 0]}>
                      <Col sm={{ span: 6 }}>
                        <FormSelect
                          label={L('COMPANY_PERMANENT_COUNTRY')}
                          name="permanentCountryId"
                          options={countryOptions}
                          rule={rules.required}
                          initialValue={countryOptionEnum.Vietnam}
                          onChange={(value) => {
                            setFormpermanentCountryId(value)
                            form.resetFields(['permanentProvinceId', 'permanentDistrictId', 'permanentCommuneId'])
                            setFormpermanentProvinceId(undefined)
                            setFormpermanentDistrictId(undefined)
                            computeFullPermanentAddress()
                          }}
                        />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormSelect
                          label={L('COMPANY_PERMANENT_PROVINCE')}
                          name="permanentProvinceId"
                          rule={rules.required}
                          onChange={(value) => {
                            setFormpermanentProvinceId(value)
                            form.resetFields(['permanentDistrictId', 'permanentCommuneId'])
                            setFormpermanentDistrictId(undefined)
                            computeFullPermanentAddress()
                          }}
                          options={provinceOptions.filter((p) => p.countryId === formpermanentCountryId)}
                        />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormSelect
                          label={L('COMPANY_PERMANENT_DISTRICT')}
                          name="permanentDistrictId"
                          rule={rules.required}
                          onChange={(value) => {
                            setFormpermanentDistrictId(value)
                            form.resetFields(['permanentCommuneId'])
                            computeFullPermanentAddress()
                          }}
                          options={districtOptions.filter((d) => d.provinceId === formpermanentProvinceId)}
                        />
                      </Col>
                      <Col sm={{ span: 6 }}>
                        <FormSelect
                          label={L('COMPANY_PERMANENT_COMMUNE')}
                          name="permanentCommuneId"
                          rule={rules.required}
                          onChange={computeFullPermanentAddress}
                          options={communeOptions.filter((c) => c.districtId === formpermanentDistrictId)}
                        />
                      </Col>
                      <Col sm={{ span: 24 }}>
                        <FormInput name="fullPermanentAddress" label={L('COMPANY_FULL_PERMANENT_ADDRESS')} disabled />
                      </Col>
                    </Row>
                  </Col>
                </Row>

                <Row gutter={[16, 0]}>
                  <Col sm={{ span: 24 }}>
                    <Form.Item label={L('BUILDING_DESCRIPTION')} name="description" rules={rules.description}>
                      <Input.TextArea rows={2} />
                    </Form.Item>
                  </Col>
                  <Col sm={{ span: 24 }}>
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
                  </Col>
                </Row>
              </Form>
            </Tabs.TabPane>

            {isGranted(appPermissions.company.detail) && companyStore.editCompany?.id && (
              <Tabs.TabPane tab={L('COMPANY_TAB_SYNC_HISTORY')} key={tabKeys.tabSyncHistory}>
                <Table
                  rowKey="id"
                  size="small"
                  dataSource={companyStore.syncHistory}
                  columns={syncHistoryColumns}
                  pagination={false}
                />
              </Tabs.TabPane>
            )}
          </Tabs>
        </Card>

        <Modal
          open={!!syncHistoryModalData}
          title={L('COMPANY_SYNC_PAYLOAD')}
          onCancel={() => setSyncHistoryModalData(null)}
          footer={null}
          width={700}>
          <Typography.Text strong>{L('COMPANY_SYNC_REQUEST')}</Typography.Text>
          <pre style={{ maxHeight: 300, overflow: 'auto', background: '#f5f5f5', padding: 8 }}>
            {syncHistoryModalData
              ? JSON.stringify(JSON.parse(syncHistoryModalData.requestPayload || '{}'), null, 2)
              : ''}
          </pre>
          <Typography.Text strong>{L('COMPANY_SYNC_RESPONSE')}</Typography.Text>
          <pre style={{ maxHeight: 200, overflow: 'auto', background: '#f5f5f5', padding: 8 }}>
            {syncHistoryModalData?.responsePayload}
          </pre>
        </Modal>
      </WrapPageScroll>
    )
  })
)

export default withRouter(CompanyDetail)
