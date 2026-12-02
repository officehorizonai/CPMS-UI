import { Form, Modal, Col, Row, Button, Select, Input } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { L } from '../../../../lib/abpUtility'
import { validateMessages } from '../../../../lib/validation'
import React, { useState, useEffect, useCallback } from 'react'
import { observer } from 'mobx-react'
import packageFeeService from '@services/fee/packageFeeService'
import AppConsts from '@lib/appconst'
import companyService from '@services/project/companyService'
import contractOfficeService from '@services/project/contractOfficeService'
import { addItemToList, filterOptions } from '@lib/helper'
import VehicleRegistrationFormStore from '@stores/parking/VehicleRegistrationFormStore'
import feeTypeService from '@services/fee/feeTypeService'

const { formVerticalLayout } = AppConsts

interface IProps {
  visible: boolean
  onRefresh?: () => void
  onCancel: (isReload: boolean) => void
  vehicleRegistrationFormStore: VehicleRegistrationFormStore
}

const renderOptions = (options: any[], log?: boolean) => {
  if (log) {
    console.log(options)
  }

  return (options || []).map((option, index) => (
    <Select.Option key={index} value={option?.value || option?.id}>
      {L(option?.displayName || option?.label || option?.name)}
    </Select.Option>
  ))
}

const ModalCreateRequest: React.FC<IProps> = observer(({
  visible,
  onCancel,
  vehicleRegistrationFormStore
}) => {
  const [form] = Form.useForm()
  const [packageOptions, setPackageOptions] = useState<any[]>([])
  const [listCompany, setListCompany] = useState<any[]>([])
  const [leaseAgreementMap, setLeaseAgreementMap] = useState<Record<number, any[]>>({})
  const [isAllowCompanyExist, setIsAllowCompanyExist] = useState(false)
  const [totalCompany, setTotalCompany] = useState(0)
  const [namePackageNotify, setNamePackageNotify] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (visible) {
      const initData = async () => {
        const packages = await packageFeeService.filter({ keyword: '' })
        const feePackageCurrentVal = await feeTypeService.getCurrent()
        const listCompanyVal = await companyService.getListCompany({ onlyHasLeaseAgreementInProject: true })

        const updatedPackages = [...packages]
        addItemToList(updatedPackages, feePackageCurrentVal)

        setPackageOptions(updatedPackages)
        setListCompany(listCompanyVal)
        setLeaseAgreementMap({})
        setIsAllowCompanyExist(false)

        form.resetFields()
        form.setFieldsValue({
          feePackageId: feePackageCurrentVal?.id ?? undefined,
          items: [{}]
        })
      }
      initData()
    }
  }, [visible, form])

  const handlePackageSearch = async (value: string) => {
    const packages = await packageFeeService.filter({ keyword: value })
    setPackageOptions(packages)
  }

  const getLeaseAgreements = useCallback(async (companyId: number, keyword?: string) => {
    const result = await contractOfficeService.getAll({
      keyword,
      companyId,
      isCurrent: true,
      isActive: true,
      maxResultCount: 1000
    })
    setLeaseAgreementMap((prev) => ({ ...prev, [companyId]: result.items }))
  }, [])

  const handleCompanyChange = (companyId: number, fieldName: number) => {
    // Reset leaseAgreementId when company changes
    const items = form.getFieldValue('items') || []
    items[fieldName] = { ...items[fieldName], companyId, leaseAgreementId: undefined }
    form.setFieldsValue({ items })

    if (companyId) {
      getLeaseAgreements(companyId)
    }
  }

  const buildBody = (values: any) => {
    return {
      items: (values.items || []).map((item: any) => ({
        companyId: item.companyId,
        leaseAgreementId: item.leaseAgreementId
      })),
      feePackageId: values.feePackageId,
      note: values.note
    }
  }

  const handleSubmit = async () => {
    const values = await form.validateFields().catch(() => undefined)
    if (!values) return
    setTotalCompany(values.items?.length ?? 0)
    const body = buildBody(values)
    setIsSubmitting(true)
    try {
      await vehicleRegistrationFormStore.checkRequestIsValid(body)
      if (vehicleRegistrationFormStore.listIdCompanyError?.length > 0) {
        setIsAllowCompanyExist(true)
        return
      }
      setIsAllowCompanyExist(false)
      // Tạo xong mới đóng modal; onCancel(true) sẽ load lại danh sách
      await vehicleRegistrationFormStore.createRequest(body)
      onCancel(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const createRequest = async () => {
    const values = await form.validateFields().catch(() => undefined)
    if (!values) return
    setIsSubmitting(true)
    try {
      await vehicleRegistrationFormStore.createRequest(buildBody(values))
      onCancel(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGetNameFeePackage = (id?: number) => {
    if (id) {
      const name = packageOptions.find((item) => item?.id === id)?.name
      setNamePackageNotify(name || '')
    } else {
      setNamePackageNotify('')
    }
  }

  return visible ? (
    <Modal
      open={visible}
      onCancel={() => onCancel(false)}
      width={700}
      title={
        <div className="d-flex justify-content-center w-100">
          {!isAllowCompanyExist ? (
            L('TITLE_CREATE_REQUEST_VEHICE')
          ) : (
            <>
              {L('TITLE_CREATE_REQUEST_VEHICE')} {namePackageNotify}
            </>
          )}
        </div>
      }
      footer={[
        <React.Fragment key="footer">
          {!isAllowCompanyExist ? (
            <div className="d-flex justify-content-center">
              <Button onClick={() => onCancel(false)}>{L('BTN_CANCEL')}</Button>
              <Button key="submit" type="primary" loading={isSubmitting} onClick={handleSubmit}>
                {L('BTN_SAVE')}
              </Button>
            </div>
          ) : (
            <div className="d-flex justify-content-center">
              <Button onClick={() => setIsAllowCompanyExist(false)}>{L('BTN_CANCEL')}</Button>
              <Button key="submit" type="primary" loading={isSubmitting} onClick={createRequest}>
                {L('BTN_OK')}
              </Button>
            </div>
          )}
        </React.Fragment>
      ]}>
      <div style={{ display: isAllowCompanyExist ? 'none' : 'block' }}>
        <Form
          form={form}
          layout="vertical"
          validateMessages={validateMessages}
          size="middle"
          initialValues={{ items: [{}] }}>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => {
                  const companyId = form.getFieldValue(['items', name, 'companyId'])
                  const leaseOptions = companyId ? (leaseAgreementMap[companyId] || []) : []

                  return (
                    <Row key={key} gutter={[16, 0]} align="middle">
                      <Col sm={{ span: 11, offset: 0 }}>
                        <Form.Item
                          {...restField}
                          label={name === 0 ? L('CONTRACT_COMPANY') : undefined}
                          name={[name, 'companyId']}
                          rules={[{ required: true }]}>
                          <Select
                            showSearch
                            allowClear
                            filterOption={filterOptions}
                            className="full-width"
                            placeholder={L('CONTRACT_COMPANY')}
                            onChange={(value) => handleCompanyChange(value, name)}>
                            {renderOptions(listCompany)}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col sm={{ span: 11, offset: 0 }}>
                        <Form.Item
                          {...restField}
                          label={name === 0 ? L('CONTRACT_REFERENCE_NUMBER') : undefined}
                          name={[name, 'leaseAgreementId']}
                          rules={[{ required: true }]}>
                          <Select
                            showSearch
                            allowClear
                            filterOption={false}
                            className="full-width"
                            placeholder={L('CONTRACT_REFERENCE_NUMBER')}
                            onSearch={(val) => companyId && getLeaseAgreements(companyId, val)}>
                            {leaseOptions.map((la: any) => (
                              <Select.Option key={la.id} value={la.id}>
                                {la.referenceNumber}
                              </Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col sm={{ span: 2, offset: 0 }}>
                        <Form.Item label={name === 0 ? ' ' : undefined}>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => remove(name)}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                  )
                })}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                    {L('BTN_ADD')}
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Row gutter={[16, 0]}>
            <Col sm={{ span: 24, offset: 0 }}>
              <Form.Item
                label={L('METER_READING_PACKAGE')}
                name="feePackageId"
                rules={[{ required: true }]}>
                <Select
                  showSearch
                  allowClear
                  filterOption={false}
                  className="full-width"
                  onSearch={handlePackageSearch}
                  onChange={handleGetNameFeePackage}>
                  {renderOptions(packageOptions)}
                </Select>
              </Form.Item>
            </Col>
            <Col sm={{ span: 24, offset: 0 }}>
              <Form.Item label={L('METER_NOTE')} {...formVerticalLayout} name="note">
                <Input.TextArea rows={4} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </div>

      <Row gutter={[16, 0]} style={{ display: isAllowCompanyExist ? 'block' : 'none' }}>
        <Col sm={{ span: 24, offset: 0 }}>
          <p>
            {L(
              'CHECK_TOTAL_{0}_ITEMS_HAVE_{1}_EXIST',
              totalCompany,
              vehicleRegistrationFormStore.listIdCompanyError?.length
            )}
          </p>
        </Col>
      </Row>
    </Modal>
  ) : null
})

export default ModalCreateRequest
