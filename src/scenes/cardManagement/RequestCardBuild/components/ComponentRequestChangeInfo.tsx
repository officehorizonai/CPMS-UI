import { QuestionCircleOutlined } from '@ant-design/icons'
import FormInput from '@components/FormItem/FormInput'
import AppConsts from '@lib/appconst'
import cardbuidingService from '@services/cardbuilding/cardbuidingService'
import { Button, Col, Form, Input, Row, Select, Tooltip } from 'antd'
import { debounce } from 'lodash'
import AppComponentBase from '../../../../components/AppComponentBase'
import { L } from '../../../../lib/abpUtility'
import rules from './validation'
import UpdateVehiclesModal from './UpdateVehiclesModal'

const { formVerticalLayout, cardRequestStatusEnum } = AppConsts

interface IProps {
  isStaff: boolean
  formItem: any
  itemDetail: any
  requestType: number
  listVehicleType: any[]
  listParking: any[]
  onRefresh: () => void
}

class ComponentRequestChangeInfo extends AppComponentBase<IProps> {
  state = {
    listCardByCompany: [] as any,
    listCompany: [] as any,
    showPopup: false
  }

  componentDidMount() {
    this.getAllCardByCompany('')
  }

  getAllCardByCompany = debounce(async (keyword) => {
    if (!this.props.itemDetail?.id) {
      if (!this.props.isStaff) {
        const res = await cardbuidingService.getAllCardsByCompany({ keyword, maxResultCount: 400, skipCount: 0 })
        this.setState({ listCardByCompany: res?.items })
      } else {
        this.setState({ listCardByCompany: [this.props.itemDetail?.card] })
      }
    } else {
      const res = await cardbuidingService.getAllCardsByCompany({ keyword, maxResultCount: 400, skipCount: 0 })
      this.setState({ listCardByCompany: res?.items })
      this.setState({ listCompany: [this.props.itemDetail?.company] })
    }
  }, 300)

  onSelectCard = (value) => {
    const cardSelect = this.state.listCardByCompany.find((item) => item?.tenantName === value)

    if (cardSelect) {
      this.setState({ listCompany: [cardSelect?.company] })
      this.props.formItem?.current?.setFieldsValue({
        cardId: cardSelect?.id,
        companyId: cardSelect?.companyId,
        tenantName: cardSelect?.tenantName,
        departmentName: cardSelect?.departmentName,
        numberPlate: cardSelect?.vehicleAttachment?.numberPlate,
        tenantType: cardSelect?.vehicleAttachment?.tenantType,
        vehicleTypeId: cardSelect?.vehicleAttachment?.typeId,
        vehicleParkingType: cardSelect?.vehicleAttachment?.vehicleParkingType,
        parkingId: cardSelect?.vehicleAttachment?.parkingId
      })
    } else {
      this.props.formItem?.current?.setFieldsValue({
        cardId: undefined,
        tenantName: value
      })
    }
  }

  render() {
    const isInvalidToUpdateVehicle =
      this.props.formItem?.current?.getFieldValue('status') === cardRequestStatusEnum.IsCancelled ||
      this.props.formItem?.current?.getFieldValue('status') === cardRequestStatusEnum.IsDone

    return (
      <>
        {/* Section header with optional staff action button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16
          }}>
          <div className="section-label" style={{ marginBottom: 0, flex: 1 }}>
            {L('REQUEST_CARD_TENANT_NAME')}
          </div>
          {this.props.isStaff && (
            <Button
              size="small"
              type="primary"
              onClick={() => this.setState({ showPopup: !this.state.showPopup })}
              disabled={isInvalidToUpdateVehicle}
              style={{ marginLeft: 16, flexShrink: 0 }}>
              {L('BTN_UPDATE_CARD_REQUEST_CHANGE_INFO')}
            </Button>
          )}
        </div>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={6}>
            <Form.Item
              name="tenantName"
              label={L('REQUEST_CARD_TENANT_NAME')}
              {...formVerticalLayout}
              rules={rules.required}>
              <Select
                showArrow
                showSearch
                onSearch={this.getAllCardByCompany}
                onSelect={(idCard) => this.onSelectCard(idCard)}
                style={{ width: '100%' }}
                filterOption={false}
                disabled={!!this.props.isStaff}>
                {this.renderOptions(
                  (this.state.listCardByCompany ?? []).map((item) => ({
                    key: item?.id,
                    value: item?.tenantName,
                    label: (
                      <>
                        {item?.tenantName}
                        <br />
                        <span style={{ fontSize: 12, color: '#6b7280' }}>{item?.departmentName}</span>
                      </>
                    )
                  }))
                )}
              </Select>
            </Form.Item>
            <Form.Item name="cardId" noStyle>
              <Input type="hidden" />
            </Form.Item>
          </Col>

          <Col xs={24} sm={6}>
            <Form.Item
              name="departmentName"
              label={L('REQUEST_CARD_DEPARTMENT')}
              {...formVerticalLayout}
              rules={rules.required}>
              <Input disabled={!!this.props.isStaff || this.props.requestType === 3} />
            </Form.Item>
          </Col>

          <Col xs={24} sm={6}>
            <Form.Item
              name="numberPlate"
              label={L('BUILD_CARD_VEHICLE_NUMBER_PLATE')}
              {...formVerticalLayout}
              rules={rules.required}>
              <Input disabled={!!this.props.isStaff || this.props.requestType === 3} />
            </Form.Item>
          </Col>



          <Col xs={24} sm={6}>
            <Form.Item
              name="vehicleTypeId"
              label={L('BUILD_CARD_VEHICLE_TYPE')}
              {...formVerticalLayout}
              rules={rules.required}>
              <Select
                showArrow
                style={{ width: '100%' }}
                filterOption={false}
                disabled={!!this.props.isStaff || this.props.requestType === 3}>
                {this.renderOptions(this.props.listVehicleType)}
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} sm={6}>
            <Form.Item
              name="parkingId"
              label={
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {L('BUILD_CARD_VEHICLE_PARKING')}
                  <Tooltip title={L('NOTE_PARKING_ADMIN')}>
                    <QuestionCircleOutlined style={{ color: '#9ca3af', fontSize: 13 }} />
                  </Tooltip>
                </span>
              }
              {...formVerticalLayout}>
              <Select disabled showArrow style={{ width: '100%' }} filterOption={false}>
                {this.renderOptions(this.props.listParking)}
              </Select>
            </Form.Item>
          </Col>

          {!this.props.isStaff && (
            <Col xs={24}>
              <FormInput name="updateDescription" label={L('LAST_MODIFIER_USER_DESTIPTION')} />
            </Col>
          )}
        </Row>

        <UpdateVehiclesModal
          onRefresh={this.props.onRefresh}
          formItem={this.props.formItem}
          requestType={this.props.requestType}
          visible={this.state.showPopup}
          onCancel={() => this.setState({ showPopup: false })}
        />
      </>
    )
  }
}

export default ComponentRequestChangeInfo
