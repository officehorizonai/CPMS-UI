import { Form, Modal, Col, Row, Button, Select, Input } from 'antd'
import { L } from '../../../../lib/abpUtility'
import { validateMessages } from '../../../../lib/validation'
import { useState, useEffect, useMemo } from 'react'
import { debounce } from 'lodash'
import packageFeeService from '@services/fee/packageFeeService'
import AppConsts from '@lib/appconst'
import companyService from '@services/project/companyService'
import { addItemToList, filterOptions } from '@lib/helper'
import WaterFormStore from '@stores/meterReading/waterFormStore'
import feeTypeService from '@services/fee/feeTypeService'

const { formVerticalLayout } = AppConsts

interface IProps {
  visible: boolean
  onCancel: (isReload: boolean) => void
  waterFormStore: WaterFormStore
}

const ModalCreateRequestWater = (props: IProps) => {
  const { visible, onCancel, waterFormStore } = props
  const [formRef] = Form.useForm()

  const [packageOptions, setPackageOptions] = useState<any[]>([])
  const [listCompany, setListCompany] = useState<any[]>([])
  const [isAllowCompanyExist, setIsAllowCompanyExist] = useState<boolean>(false)
  const [totalCompany, setTotalCompany] = useState<number>(0)
  const [namePackageNotify, setNamePackageNotify] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  useEffect(() => {
    if (visible) {
      const init = async () => {
        // Lấy kỳ hiện tại + danh sách kỳ rồi mới set options/giá trị,
        // tránh Select hiển thị id khi kỳ hiện tại chưa có trong options.
        const [current, packages, companies] = await Promise.all([
          feeTypeService.getCurrent(),
          packageFeeService.filter({ keyword: '' }),
          companyService.getListCompany({ onlyHasLeaseAgreementInProject: true })
        ])
        const options = [...(packages || [])]
        if (current?.id) addItemToList(options, current)
        setPackageOptions(options)
        // R44: BQL tạo phiếu cho khách thuê → chỉ công ty có HĐ thuê đang hiệu lực trong dự án
        setListCompany(companies)
        formRef.resetFields()
        formRef.setFieldsValue({ feePackageId: current?.id ?? undefined })
        setNamePackageNotify(current?.name ?? '')
        setIsAllowCompanyExist(false)
      }
      init()
    }
  }, [visible])

  const handlePackageSearch = useMemo(
    () =>
      debounce(async (value) => {
        const packages = await packageFeeService.filter({ keyword: value })
        // Giữ kỳ đang chọn trong options để không hiển thị id sau khi tìm kiếm
        const selectedId = formRef.getFieldValue('feePackageId')
        setPackageOptions((prev) => {
          const options = [...(packages || [])]
          const selected = prev.find((item) => item?.id === selectedId)
          if (selected) addItemToList(options, selected)
          return options
        })
      }, 300),
    [formRef]
  )

  const handleSubmit = async () => {
    const values = await formRef.validateFields().catch(() => undefined)
    if (!values) return
    setTotalCompany(values.companyId?.length)
    setIsSubmitting(true)
    try {
      await waterFormStore.checkRequestIsValid(values)
      if (waterFormStore.listIdCompanyError?.length > 0) {
        setIsAllowCompanyExist(true)
        return
      }
      setIsAllowCompanyExist(false)
      // Tạo xong mới đóng modal và load lại danh sách
      await waterFormStore.createRequestWater(values)
      onCancel(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const createRequestWater = async () => {
    const values = await formRef.validateFields().catch(() => undefined)
    if (!values) return
    setIsSubmitting(true)
    try {
      await waterFormStore.createRequestWater(values)
      onCancel(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGetNameFeePackage = (id?) => {
    if (id) {
      const name = packageOptions.find((item) => item?.id === id)?.name
      setNamePackageNotify(name)
    } else {
      setNamePackageNotify('')
    }
  }

  return visible ? (
    <Modal
      open={visible}
      onCancel={() => onCancel(false)}
      title={
        <div className="d-flex justify-content-center w-100">
          {!isAllowCompanyExist ? (
            L('TITLE_CREATE_REQUEST_ELECTRIC')
          ) : (
            <>
              {L('TITLE_CREATE_REQUEST_ELECTRIC_MONTH')} {namePackageNotify}
            </>
          )}
        </div>
      }
      footer={[
        <>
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
              <Button key="submit" type="primary" loading={isSubmitting} onClick={createRequestWater}>
                {L('BTN_OK')}
              </Button>
            </div>
          )}
        </>
      ]}>
      <div style={{ display: isAllowCompanyExist ? 'none' : 'block' }}>
        <Form form={formRef} layout="vertical" validateMessages={validateMessages} size="middle">
          <Row gutter={[16, 0]}>
            <Col sm={{ span: 24, offset: 0 }}>
              <Form.Item
                label={L('CONTRACT_COMPANY')}
                {...formVerticalLayout}
                name="companyId"
                rules={[{ required: true }]}>
                <Select mode="multiple" showSearch allowClear filterOption={filterOptions} className="full-width">
                  {listCompany.map((item) => (
                    <Select.Option key={item.id} value={item.id}>
                      {item.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col sm={{ span: 24, offset: 0 }}>
              <Form.Item
                label={L('METER_READING_PACKAGE')}
                {...formVerticalLayout}
                name="feePackageId"
                rules={[{ required: true }]}>
                <Select
                  showSearch
                  allowClear
                  filterOption={false}
                  className="full-width"
                  onSearch={handlePackageSearch}
                  onChange={handleGetNameFeePackage}>
                  {packageOptions.map((item) => (
                    <Select.Option key={item.id} value={item.id}>
                      {item.name}
                    </Select.Option>
                  ))}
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
              waterFormStore.listIdCompanyError?.length
            )}
          </p>
        </Col>
      </Row>
    </Modal>
  ) : null
}

export default ModalCreateRequestWater
