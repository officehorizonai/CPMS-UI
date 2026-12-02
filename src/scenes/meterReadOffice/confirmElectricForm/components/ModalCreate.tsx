import { Form, Modal, Col, Row, Button, Select, Input } from 'antd'
import { L } from '../../../../lib/abpUtility'
import AppComponentBase from '../../../../components/AppComponentBase'
import { validateMessages } from '../../../../lib/validation'
import React from 'react'
import { debounce } from 'lodash'
import packageFeeService from '@services/fee/packageFeeService'
import AppConsts from '@lib/appconst'
import companyService from '@services/project/companyService'
import { addItemToList, filterOptions } from '@lib/helper'
import ElectricFormStore from '@stores/meterReading/electricFormStore'
import feeTypeService from '@services/fee/feeTypeService'

const { formVerticalLayout } = AppConsts

interface IProps {
  visible: boolean
  onCancel: (isReload: boolean) => void
  electricFormStore: ElectricFormStore
}

class ModalCreateRequestElectric extends AppComponentBase<IProps> {
  formRef: any = React.createRef()
  state = {
    packageOptions: [] as any,
    listCompany: [] as any,
    isAllowCompanyExist: false,
    totalCompany: 0,
    namePackageNotify: '',
    isSubmitting: false
  }

  componentDidUpdate = async (prevProps: Readonly<IProps>) => {
    if (!prevProps.visible && this.props.visible) {
      // Lấy kỳ hiện tại + danh sách kỳ rồi mới set options/giá trị,
      // tránh Select hiển thị id khi kỳ hiện tại chưa có trong options.
      const [current, packages, listCompany] = await Promise.all([
        feeTypeService.getCurrent(),
        packageFeeService.filter({ keyword: '' }),
        // R44: BQL tạo phiếu cho khách thuê → chỉ công ty có HĐ thuê đang hiệu lực trong dự án
        companyService.getListCompany({ onlyHasLeaseAgreementInProject: true })
      ])
      const packageOptions = [...(packages || [])]
      if (current?.id) addItemToList(packageOptions, current)

      this.setState({
        packageOptions,
        listCompany,
        isAllowCompanyExist: false,
        namePackageNotify: current?.name ?? ''
      })
      this.formRef.current?.resetFields()
      this.formRef.current?.setFieldsValue({ feePackageId: current?.id ?? undefined })
    }
  }

  handlePackageSearch = debounce(async (value) => {
    const packages = await packageFeeService.filter({
      keyword: value
    })
    // Giữ kỳ đang chọn trong options để không hiển thị id sau khi tìm kiếm
    const selectedId = this.formRef.current?.getFieldValue('feePackageId')
    const selected = this.state.packageOptions.find((item) => item?.id === selectedId)
    const packageOptions = [...(packages || [])]
    if (selected) addItemToList(packageOptions, selected)
    this.setState({ packageOptions })
  }, 300)

  handleSubmit = async () => {
    const values = await this.formRef.current?.validateFields().catch(() => undefined)
    if (!values) return
    this.setState({ totalCompany: values.companyId?.length, isSubmitting: true })
    try {
      await this.props.electricFormStore.checkRequestIsValid(values)
      if (this.props.electricFormStore.listIdCompanyError?.length > 0) {
        this.setState({ isAllowCompanyExist: true })
        return
      }
      this.setState({ isAllowCompanyExist: false })
      // Tạo xong mới đóng modal và load lại danh sách
      await this.props.electricFormStore.createRequestElectric(values)
      this.props.onCancel(true)
    } finally {
      this.setState({ isSubmitting: false })
    }
  }

  createRequestElectric = async () => {
    const values = await this.formRef.current?.validateFields().catch(() => undefined)
    if (!values) return
    this.setState({ isSubmitting: true })
    try {
      await this.props.electricFormStore.createRequestElectric(values)
      this.props.onCancel(true)
    } finally {
      this.setState({ isSubmitting: false })
    }
  }

  handleGetNameFeePackage = (id?) => {
    if (id) {
      const name = this.state.packageOptions.find((item) => item?.id === id)?.name

      this.setState({ namePackageNotify: name })
    } else {
      this.setState({ namePackageNotify: '' })
    }
  }

  render() {
    const { visible, onCancel } = this.props

    return (
      this.props.visible && (
        <Modal
          open={visible}
          onCancel={() => onCancel(false)}
          title={
            <div className="d-flex justify-content-center w-100">
              {!this.state.isAllowCompanyExist ? (
                L('TITLE_CREATE_REQUEST_ELECTRIC')
              ) : (
                <>
                  {L('TITLE_CREATE_REQUEST_ELECTRIC_MONTH')} {this.state.namePackageNotify}
                </>
              )}
            </div>
          }
          footer={[
            <>
              {!this.state.isAllowCompanyExist ? (
                <div className="d-flex justify-content-center">
                  <Button onClick={() => onCancel(false)}>{L('BTN_CANCEL')}</Button>
                  <Button key="submit" type="primary" loading={this.state.isSubmitting} onClick={this.handleSubmit}>
                    {L('BTN_SAVE')}
                  </Button>
                </div>
              ) : (
                <div className="d-flex justify-content-center">
                  <Button onClick={() => this.setState({ isAllowCompanyExist: false })}>{L('BTN_CANCEL')}</Button>
                  <Button key="submit" type="primary" loading={this.state.isSubmitting} onClick={this.createRequestElectric}>
                    {L('BTN_OK')}
                  </Button>
                </div>
              )}
            </>
          ]}>
          <div style={{ display: this.state.isAllowCompanyExist ? 'none' : 'block' }}>
            <Form ref={this.formRef} layout="vertical" validateMessages={validateMessages} size="middle">
              <Row gutter={[16, 0]}>
                <Col sm={{ span: 24, offset: 0 }}>
                  <Form.Item
                    label={L('CONTRACT_COMPANY')}
                    {...formVerticalLayout}
                    name="companyId"
                    rules={[{ required: true }]}>
                    <Select mode="multiple" showSearch allowClear filterOption={filterOptions} className="full-width">
                      {this.renderOptions(this.state.listCompany)}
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
                      onSearch={this.handlePackageSearch}
                      onChange={this.handleGetNameFeePackage}>
                      {this.renderOptions(this.state.packageOptions)}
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

          <Row gutter={[16, 0]} style={{ display: this.state.isAllowCompanyExist ? 'block' : 'none' }}>
            <Col sm={{ span: 24, offset: 0 }}>
              <p>
                {L(
                  'CHECK_TOTAL_{0}_ITEMS_HAVE_{1}_EXIST',
                  this.state.totalCompany,
                  this.props.electricFormStore.listIdCompanyError?.length
                )}
              </p>
            </Col>
          </Row>
        </Modal>
      )
    )
  }
}

export default ModalCreateRequestElectric
