import AppComponentBase from '@components/AppComponentBase'
import { Form, Col, Row, Button, Input, Select } from 'antd'
import { inject, observer } from 'mobx-react'
import '@scenes/feeStatement/receipt/components/receipt.less'
import { validateMessages } from '@lib/validation'
import CurrencyInput from '@components/Inputs/CurrencyInput'
import PercentInput from '@components/Inputs/PercentInput'
import { L, LOrDefault } from '@lib/abpUtility'
import feeTypeService from '@services/fee/feeTypeService'
import { MinusCircleOutlined } from '@ant-design/icons'

interface State {
  listVehicelType: any[]
}

interface Props {
  formParkingConfig: any
  dataConfig: any
}

const LIST_NAME = 'feeParkingConfigurations'

// Row without vehicle type = default price, used by BE when the vehicle type has no price of its own
const typeKey = (vehicleTypeId?: number | null) =>
  vehicleTypeId === undefined || vehicleTypeId === null ? 'default' : String(vehicleTypeId)

@inject()
@observer
class GenFeeParkingTable extends AppComponentBase<Props, State> {
  maxResultCount = 10

  state = {
    listVehicelType: [] as any[]
  }

  async componentDidMount() {
    const configs = this.props.dataConfig?.feeParkingConfigurations || []
    this.props.formParkingConfig?.current?.setFieldsValue({
      description: configs[0]?.description,
      // null -> undefined so the Select shows the "default" placeholder
      [LIST_NAME]: configs.map((item) => ({ ...item, vehicleTypeId: item?.vehicleTypeId ?? undefined }))
    })

    // Vehicle types: Parking/GetListType (Xe đạp = 1, Xe máy = 2, Ô tô = 3)
    const listVehicelType = await feeTypeService.GetListVehicelType()
    this.setState({ listVehicelType: listVehicelType || [] })
  }

  getRows = (): any[] => this.props.formParkingConfig.current?.getFieldValue(LIST_NAME) || []

  // Re-validate the vehicle type of every row, so a duplicate error disappears from the other row once fixed
  revalidateVehicleTypes = () => {
    const form = this.props.formParkingConfig.current
    const names = this.getRows().map((_, index) => [LIST_NAME, index, 'vehicleTypeId'])
    form?.validateFields(names).catch(() => undefined)
  }

  vehicleTypeRule = (index: number) => ({
    validator: (_, value) => {
      const key = typeKey(value)
      const isDuplicate = this.getRows().some((row, i) => i !== index && typeKey(row?.vehicleTypeId) === key)
      if (!isDuplicate) {
        return Promise.resolve()
      }
      return Promise.reject(
        new Error(
          key === 'default'
            ? LOrDefault(
                'FEE_PARKING_CONFIG_DEFAULT_DUPLICATE',
                'Chỉ được có 1 dòng giá mặc định (không chọn loại xe).'
              )
            : LOrDefault('FEE_PARKING_CONFIG_VEHICLE_TYPE_DUPLICATE', 'Mỗi loại xe chỉ được có 1 dòng giá.')
        )
      )
    }
  })

  render() {
    const { formParkingConfig } = this.props
    const { listVehicelType } = this.state
    // One row per vehicle type + one default row
    const maxRows = listVehicelType.length + 1

    return (
      <>
        <Form validateMessages={validateMessages} ref={formParkingConfig} layout={'vertical'} size="middle">
          <Row gutter={[8, 8]}>
            <Col sm={{ span: 12, offset: 0 }}>
              <Form.Item
                name="description"
                label={L('FEE_TYPE_CONFIG_CONTENT')}
                rules={[{ required: true }, { max: 2000 }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="isDuplicate">
            <Input className="d-none" />
          </Form.Item>
          <Row style={{ marginBottom: 10 }}>
            <Col span={24}>
              <i>
                {LOrDefault(
                  'FEE_PARKING_CONFIG_VEHICLE_TYPE_HINT',
                  'Mỗi loại xe nhập 1 dòng giá. Loại xe không có giá riêng sẽ dùng dòng không chọn loại xe (giá mặc định).'
                )}
              </i>
            </Col>
          </Row>
          <Row gutter={[8, 8]} style={{ marginBottom: 10 }} className="custom-col-fee-config">
            <Col span={6}>{LOrDefault('FEE_CONFIG_VEHICEL_TYPE', 'Loại xe')}</Col>
            <Col span={6}>{L('FEE_CONFIG_VEHICEL_AMOUNT_NO_VAT')}</Col>
            <Col span={6}>{L('FEE_CONFIG_VAT')}</Col>
            <Col span={6}>{L('FEE_CONFIG_ACTION')}</Col>
          </Row>
          <Form.List name={LIST_NAME}>
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Row key={key} gutter={[8, 8]}>
                    <Col span={6}>
                      <Form.Item noStyle shouldUpdate>
                        {() => {
                          // Hide types already used by other rows
                          const rows = this.getRows()
                          const currentType = rows[name]?.vehicleTypeId
                          const usedTypes = rows.filter((_, i) => i !== name).map((row) => row?.vehicleTypeId)
                          return (
                            <Form.Item
                              {...restField}
                              name={[name, 'vehicleTypeId']}
                              rules={[this.vehicleTypeRule(name)]}>
                              <Select
                                allowClear
                                showArrow
                                style={{ width: '100%' }}
                                placeholder={LOrDefault(
                                  'FEE_PARKING_CONFIG_DEFAULT_VEHICLE_TYPE',
                                  'Mặc định (tất cả loại xe)'
                                )}
                                onChange={() => setTimeout(this.revalidateVehicleTypes)}>
                                {listVehicelType
                                  .filter((item) => item.id === currentType || !usedTypes.includes(item.id))
                                  .map((item) => (
                                    <Select.Option key={item.id} value={item.id}>
                                      {item.name || item.displayName || item.label || item.id}
                                    </Select.Option>
                                  ))}
                              </Select>
                            </Form.Item>
                          )
                        }}
                      </Form.Item>
                    </Col>

                    <Col span={6}>
                      <Form.Item
                        {...restField}
                        messageVariables={{
                          label: L('FEE_CONFIG_NAME_COL_AMOUNT')
                        }}
                        name={[name, 'amount']}
                        rules={[{ required: true }]}>
                        <CurrencyInput />
                      </Form.Item>
                    </Col>
                    <Col span={6}>
                      <Form.Item
                        {...restField}
                        messageVariables={{
                          label: L('FEE_CONFIG_VAT')
                        }}
                        name={[name, 'vatpercent']}
                        rules={[{ required: true }]}>
                        <PercentInput />
                      </Form.Item>
                    </Col>

                    <Col span={6}>
                      <MinusCircleOutlined
                        onClick={() => {
                          remove(name)
                          setTimeout(this.revalidateVehicleTypes)
                        }}
                      />
                    </Col>
                  </Row>
                ))}
                {fields.length < maxRows && (
                  <Form.Item>
                    <Button
                      size="middle"
                      style={{ marginTop: 40 }}
                      type="primary"
                      onClick={() => {
                        // Pre-select the first vehicle type not used yet; the last free slot is the default row
                        const usedKeys = this.getRows().map((row) => typeKey(row?.vehicleTypeId))
                        const freeType = listVehicelType.find((item) => !usedKeys.includes(typeKey(item.id)))
                        const hasDefault = usedKeys.includes('default')
                        add({ vehicleTypeId: hasDefault || fields.length > 0 ? freeType?.id : undefined })
                      }}>
                      {L('ADD_NEW')}
                    </Button>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>
        </Form>
      </>
    )
  }
}

export default GenFeeParkingTable
