import { AppComponentListBase } from '@components/AppComponentBase'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import WrapPageScroll from '@components/WrapPageScroll'
import { L } from '@lib/abpUtility'
import AppConsts, { dateFormat } from '@lib/appconst'
import ParkingStore from '@stores/parking/parkingStore'
import { Button, Card, Col, DatePicker, Form, Input, Row, Select } from 'antd'
import dayjs from 'dayjs'
import { inject, observer } from 'mobx-react'
import React from 'react'
import { validateMessages } from '@lib/validation'
import rules from './validation'
import Stores from '@stores/storeIdentifier'
import { debounce } from 'lodash'
import { filterOptions } from '@lib/helper'
import SessionStore from '@stores/sessionStore'
import CardbuidingStore from '@stores/cardBuilding/cardbuidingStore'

const { formVerticalLayout, typeAccount } = AppConsts

export interface IVehicleProps {
  parkingStore: ParkingStore
  sessionStore: SessionStore
  cardbuidingStore: CardbuidingStore
  navigate: any
  params: any
}

@inject(Stores.ParkingStore, Stores.SessionStore, Stores.CardbuidingStore)
@observer
class CardParkingDetailPage extends AppComponentListBase<IVehicleProps> {
  formRef: any = React.createRef()

  state = {
    isAllowOperator: false
  }

  isStaff =
    this.props.sessionStore.userAccountType === typeAccount.Develop ||
      this.props.sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  async componentDidMount() {
    await Promise.all([
      this.findParkingLot(''),
      this.props.parkingStore.getType(),
      this.props.parkingStore.getStatus(),
      this.props.cardbuidingStore.getListCompanyByProject(),
      this.getDetail(this.props.params?.id)
    ])
  }

  getDetail = async (id?) => {
    if (!id) {
      await this.props.parkingStore.add()
    } else {
      if (this.isStaff) {
        await this.props.parkingStore.get(id)
      } else {
        await this.props.parkingStore.getByResident(id)
      }
    }

    const editCard = this.props.parkingStore.editParkingCard || {}
    this.formRef.current?.setFieldsValue({
      id: editCard.id,
      serialNumber: editCard.serialNumber,
      companyId: editCard.companyId || editCard.company?.id,
      departmentName: editCard.departmentName,
      tenantName: editCard.tenantName,
      numberPlate: editCard.vehicle?.numberPlate,
      model: editCard.vehicle?.typeId,
      parkingId: editCard.vehicle?.parkingId,
      vehicleStatusId: editCard.vehicleStatusId,
      color: editCard.vehicle?.color,
      description: editCard.vehicle?.description,
      fromDate: editCard.fromDate ? dayjs(editCard.fromDate) : undefined,
      toDate: editCard.toDate ? dayjs(editCard.toDate) : undefined
    })
  }

  findParkingLot = debounce(async (keyword) => {
    await this.props.parkingStore.getAllParking({ keyword })
  }, 300)

  onSave = () => {
    const form = this.formRef.current
    form.validateFields().then(async (values: any) => {
      const editCard = this.props.parkingStore.editParkingCard || {}
      const selectedType = (this.props.parkingStore.vehicleTypes || []).find((t) => t.id === Number(values.model))
      const typeName = selectedType?.name || selectedType?.displayName || selectedType?.label || selectedType?.code || ""

      const body = {
        id: this.props.params?.id ? Number(this.props.params.id) : 0,
        isGranted: editCard.isGranted !== undefined ? editCard.isGranted : true,
        companyId: values.companyId,
        tenantName: values.tenantName,
        departmentName: values.departmentName,
        tenantType: editCard.tenantType !== undefined ? editCard.tenantType : 0,
        description: values.description || "",
        fromDate: values.fromDate ? dayjs(values.fromDate).startOf('day').toISOString() : null,
        toDate: values.toDate ? dayjs(values.toDate).endOf('day').toISOString() : null,
        vehicleInput: {
          serialNumber: values.serialNumber || editCard.serialNumber || "",
          numberPlate: values.numberPlate,
          model: typeName,
          description: values.description || "",
          color: values.color || "",
          typeId: Number(values.model) || editCard.vehicle?.typeId || 0,
          vehicleStatusId: values.vehicleStatusId,
          parkingId: values.parkingId
        }
      }

      if (this.props.params?.id) {
        await this.props.parkingStore.update(body)
      } else {
        await this.props.parkingStore.create(body)
      }

      this.onCancel()
    })
  }

  onCancel = () => {
    this.props.navigate(portalLayouts.cardParkingManagement.path)
  }

  renderActions = (isLoading?) => {
    return (
      <Row>
        <Col sm={{ span: 24, offset: 0 }}>
          <Button className="mr-1" onClick={this.onCancel} shape="round">
            {L('BTN_CANCEL')}
          </Button>
          {this.isStaff && (
            <Button type="primary" onClick={this.onSave} loading={isLoading} shape="round">
              {L('BTN_SAVE')}
            </Button>
          )}
        </Col>
      </Row>
    )
  }

  public render() {
    const { vehicleTypes, vehicleStatus } = this.props.parkingStore
    return (
      <WrapPageScroll renderActions={() => this.renderActions(this.props.parkingStore.isLoading)}>
        <Card bordered={false}>
          <Form
            ref={this.formRef}
            layout={'vertical'}
            onAbort={this.onCancel}
            onValuesChange={() => this.setState({ isDirty: true })}
            validateMessages={validateMessages}
            size="middle">
            <Row gutter={[16, 0]}>

              <Col span={6}>
                <Form.Item
                  name="serialNumber"
                  label={L('REQUEST_CARD_CARD_ID')}
                  rules={rules.required}>
                  <Input maxLength={50} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item
                  name="companyId"
                  label={L('BUILD_CARD_COMPANY')}
                  {...formVerticalLayout}
                  rules={rules.required}>
                  <Select
                    showArrow
                    className="full-width"
                    style={{ width: '100%' }}
                    filterOption={filterOptions}
                    showSearch>
                    {this.renderOptions(
                      (this.props.cardbuidingStore.listCompany || []).map((c) => ({
                        id: c.id,
                        value: c.id,
                        label: c.companyName || c.name || c.displayName
                      }))
                    )}
                  </Select>
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item label={L('VEHICLE_DEPARTMENT')} {...formVerticalLayout} name="departmentName">
                  <Input maxLength={200} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item label={L('VEHICLE_NAME_REGISTER')} {...formVerticalLayout} name="tenantName">
                  <Input maxLength={200} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  label={L('VEHICLE_BKS')}
                  {...formVerticalLayout}
                  name="numberPlate"
                  rules={rules.required}>
                  <Input maxLength={50} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  label={L('PARKING_TYPE_VEHICEL')}
                  {...formVerticalLayout}
                  name="model"
                  rules={rules.required}>
                  <Select
                    filterOption={filterOptions}
                    placeholder={L('PARKING_SELECT_TYPE_VEHICEL')}
                    showSearch
                    allowClear
                    className="full-width">
                    {this.renderOptions(vehicleTypes)}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item
                  name="color"
                  label={L('VEHICLE_COLOR')}
                  rules={rules.required}>
                  <Input maxLength={50} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  label={L('PARKING_LOT')}
                  name="parkingId"
                  rules={rules.required}>
                  <Select
                    onSearch={this.findParkingLot}
                    placeholder={L('PARKING_LOT')}
                    showSearch
                    filterOption={false}
                    allowClear
                    className="full-width">
                    {this.renderOptions(this.props.parkingStore.parkingLot.items)}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item
                  name="vehicleStatusId"
                  label={L('PARKING_CARD_STATUS')}
                  {...formVerticalLayout}
                  rules={rules.required}>
                  <Select showArrow className="full-width" style={{ width: '100%' }} filterOption={false}>
                    {this.renderOptions(vehicleStatus)}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="fromDate" label={L('FROM_DATE')}>
                  <DatePicker
                    className="full-width"
                    format={dateFormat}
                    placeholder={L('SELECT_DATE')}
                    disabledDate={(current) => {
                      const toDate = this.formRef.current?.getFieldValue('toDate')
                      return !!current && !!toDate && current.isAfter(toDate, 'day')
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="toDate" label={L('TO_DATE')}>
                  <DatePicker
                    className="full-width"
                    format={dateFormat}
                    placeholder={L('SELECT_DATE')}
                    disabledDate={(current) => {
                      const fromDate = this.formRef.current?.getFieldValue('fromDate')
                      return !!current && !!fromDate && current.isBefore(fromDate, 'day')
                    }}
                  />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  name="description"
                  label={L('DESCRIPTION')}
                  rules={rules.required}>
                  <Input.TextArea rows={4} maxLength={2000} />
                </Form.Item>
              </Col>
            </Row>
          </Form>
        </Card>
      </WrapPageScroll>
    )
  }
}

export default withRouter(CardParkingDetailPage)
