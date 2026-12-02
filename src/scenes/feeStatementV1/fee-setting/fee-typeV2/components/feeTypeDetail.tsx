import React from 'react'

import { Form, Card, Row, Col, Button, Input, Switch, Radio } from 'antd'

import { inject, observer } from 'mobx-react'

import WrapPageScroll from '@components/WrapPageScroll'
import AppComponentBase from '@components/AppComponentBase'
import withRouter from '@components/Layout/Router/withRouter'
import { L, LError } from '@lib/abpUtility'
import FeeTypeStore from '@stores/fee/feeTypeStore'
import Stores from '@stores/storeIdentifier'
import AppConsts, { appPermissions } from '@lib/appconst'
import rules from './validation'
import MultiLanguageInput from '@components/Inputs/MultiLanguageInput'

import { validateMessages } from '@lib/validation'
// import GenFeeManagement from './GenFeeManagement'
import type { RadioChangeEvent } from 'antd'
// import GenFeElectricTable from './GenFeElectricTable'
import GenFeeParkingTable from './GenFeeParkingTable'
import NoRole from '@components/ComponentNoRole'
import GenOvertimeFeeElectricTable from './GenOvertimeFeeElectricTable'
// import GenFeeRent from './GenFeeRent'
const { formVerticalLayout, generateType, purposeUsing } = AppConsts
// const confirm = Modal.confirm
export interface IFeeTypeProps {
  navigate: any
  feeTypeStore: FeeTypeStore
  params: any
}

@inject(Stores.FeeTypeStore)
@observer
class FeeTypeDetail extends AppComponentBase<IFeeTypeProps> {
  formRef: any = React.createRef()

  formWaterResidential: any = React.createRef()
  formWaterCommercial: any = React.createRef()
  formWaterOther: any = React.createRef()

  formElectricResidential: any = React.createRef()
  formElectricCommercial: any = React.createRef()
  formElectricOther: any = React.createRef()

  formParkingConfig: any = React.createRef()

  formManagement: any = React.createRef()

  get languages() {
    return abp.localization.languages.filter((val: any) => {
      return !val.isDisabled
    })
  }

  state = {
    isShowGenType: false,
    typeChooseGen: undefined
  }

  async componentDidMount() {
    this.isGranted(appPermissions.feeType.detail) && this.getDetail(this.props.params?.id)
  }
  generateType = Object.keys(generateType).map((key) => {
    return { label: L(key.toUpperCase()), value: generateType[key] }
  })
  getDetail = async (id?) => {
    if (!id) {
      this.props.feeTypeStore.createFeeType()
      this.formRef.current.setFieldsValue({
        ...this.props.feeTypeStore.editFeeType
      })
    } else {
      await this.props.feeTypeStore.get(id)
      await this.formRef.current.setFieldsValue({
        ...this.props.feeTypeStore.editFeeType
      })

      this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration?.isActive === true
        ? this.setState({ isShowGenType: true })
        : this.setState({ isShowGenType: false })
    }
    this.setState({
      typeChooseGen: this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration?.generateType
    })
  }

  onSave = async () => {
    this.formRef.current?.validateFields().then(async (values: any) => {
      if (!this.props.feeTypeStore.editFeeType?.id) {
        //create feetype when turn off setup config
        if (
          values.feeGenerateConfiguration.isActive === false ||
          values.feeGenerateConfiguration.isActive === undefined
        ) {
          values.feeGenerateConfiguration = null
          await this.props.feeTypeStore.create(values)
          this.props.navigate(-1)
        }
        //create feetype when turn on setup config
        else {
          this.createOrUpdate(values)
        }
      } else {
        //update feetype when turn off the pre-existing configuration
        if (values.feeGenerateConfiguration.isActive === true) {
          this.createOrUpdate(values)
        }
        //Update when existing configuration
        else {
          delete values.feeGenerateConfiguration
          this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration
            ? await this.props.feeTypeStore.update({
              ...values,
              id: this.props.feeTypeStore.editFeeType?.id,
              feeGenerateConfiguration: {
                ...this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration,
                isActive: false
              }
            })
            : await this.props.feeTypeStore.update({
              ...values,
              id: this.props.feeTypeStore.editFeeType?.id
            })
          this.props.navigate(-1)
        }
      }
    })
  }

  // Build base feeGenerateConfiguration shared across all cases
  private buildFeeGenConfig = (values: any, extraConfig: Record<string, any>) => {
    const { editFeeType } = this.props.feeTypeStore
    return {
      description: values.description,
      ...(editFeeType?.feeGenerateConfiguration ?? {}),
      generateType: values.feeGenerateConfiguration.generateType,
      ...(editFeeType?.id ? { feeTypeid: editFeeType.id } : {}),
      isActive: true,
      ...extraConfig
    }
  }

  // Persist: update if id exists, otherwise create
  private saveAndNavigate = async (values: any, extraConfig: Record<string, any>) => {
    const { editFeeType } = this.props.feeTypeStore
    const feeGenerateConfiguration = this.buildFeeGenConfig(values, extraConfig)

    if (editFeeType?.id) {
      await this.props.feeTypeStore.update({
        ...values,
        id: editFeeType.id,
        feeGenerateConfiguration
      })
    } else {
      await this.props.feeTypeStore.create({ ...values, feeGenerateConfiguration })
    }
    this.props.navigate(-1)
  }

  // Save when the gen type has no config table rendered:
  // keep the configurations already stored on the server, default to an empty list on create
  private saveWithoutConfigTable = async (values: any, listField: string) => {
    const existing = this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration?.[listField]
    await this.saveAndNavigate(values, { [listField]: existing ?? [] })
  }

  // Validate a form ref and return its values, or null if invalid/empty
  private validateForm = async <T extends Record<string, any>>(
    formRef: React.RefObject<any>,
    listField: string
  ): Promise<T | null> => {
    try {
      const fieldValues: T = await formRef.current?.validateFields()
      if (!fieldValues || (fieldValues[listField] as any[])?.length < 1) {
        formRef.current?.setFields([{ name: 'isDuplicate', errors: [LError('FEE_TYPE_GEN_NEED_VALUES')] }])
        return null
      }
      return fieldValues
    } catch {
      return null
    }
  }

  // Attach description from parent form values to each config item
  private assignDescription = (items: any[], description: string) => {
    items.forEach((item) => {
      item.description = description
    })
  }

  // Case 1 — Management fee
  private handleManagementFee = async (values: any) => {
    // no config table rendered for this gen type -> save configuration only
    if (!this.formManagement.current) return this.saveWithoutConfigTable(values, 'feeManagementConfigurations')
    const formValues = await this.validateForm<any>(this.formManagement, 'feeManagementConfigurations')
    if (!formValues) return
    this.assignDescription(formValues.feeManagementConfigurations, formValues.description)
    await this.saveAndNavigate(values, { feeManagementConfigurations: formValues.feeManagementConfigurations })
  }

  // Case 2 — Electricity fee (other + residential + commercial tabs)
  private handleElectricFee = async (values: any) => {
    // no config table rendered for this gen type -> save configuration only
    if (!this.formElectricOther.current) return this.saveWithoutConfigTable(values, 'feeElectricityConfigurations')
    const configs: any[] = []

    const collectElectricForm = async (formRef: React.RefObject<any>) => {
      const formValues = await this.validateForm<any>(formRef, 'feeElectricityConfigurations')
      if (!formValues) return false
      this.assignDescription(formValues.feeElectricityConfigurations, formValues.description)
      configs.push(...formValues.feeElectricityConfigurations)
      return true
    }

    const passOther = await collectElectricForm(this.formElectricOther)
    if (!passOther) return
    await collectElectricForm(this.formElectricResidential)
    await collectElectricForm(this.formElectricCommercial)

    await this.saveAndNavigate(values, { feeElectricityConfigurations: configs })
  }

  // Case 3 — Water fee (other + residential + commercial tabs)
  private handleWaterFee = async (values: any) => {
    // no config table rendered for this gen type -> save configuration only
    if (!this.formWaterOther.current) return this.saveWithoutConfigTable(values, 'feeWaterConfigurations')
    const configs: any[] = []

    const collectWaterForm = async (formRef: React.RefObject<any>) => {
      const formValues = await this.validateForm<any>(formRef, 'feeWaterConfigurations')
      if (!formValues) return false
      this.assignDescription(formValues.feeWaterConfigurations, formValues.description)
      configs.push(...formValues.feeWaterConfigurations)
      return true
    }

    await collectWaterForm(this.formWaterOther)
    // if (!passOther) return
    await collectWaterForm(this.formWaterResidential)
    await collectWaterForm(this.formWaterCommercial)
    // if (!passResidential || !passCommercial) return

    await this.saveAndNavigate(values, { feeWaterConfigurations: configs })
  }

  // Cases 4, 5, 6, 7, 8 — Parking fee (same structure)
  private handleParkingFee = async (values: any) => {
    const formValues = await this.validateForm<any>(this.formParkingConfig, 'feeParkingConfigurations')
    if (!formValues) return
    this.assignDescription(formValues.feeParkingConfigurations, formValues.description)
    await this.saveAndNavigate(values, { feeParkingConfigurations: formValues.feeParkingConfigurations })
  }

  // Case 9 — Overtime electricity fee
  private handleOvertimeElectricFee = async (values: any) => {
    const formValues = await this.validateForm<any>(this.formElectricOther, 'feeOvertimeElectricityConfigurations')
    if (!formValues) return
    this.assignDescription(formValues.feeOvertimeElectricityConfigurations, formValues.description)
    await this.saveAndNavigate(values, {
      feeOvertimeElectricityConfigurations: formValues.feeOvertimeElectricityConfigurations
    })
  }

  // Case 10 — Rent fee
  private handleRentFee = async (values: any) => {
    // no config table rendered for this gen type -> save configuration only
    if (!this.formManagement.current) return this.saveWithoutConfigTable(values, 'feeRentConfigurations')
    const formValues = await this.validateForm<any>(this.formManagement, 'feeRentConfigurations')
    if (!formValues) return
    this.assignDescription(formValues.feeRentConfigurations, formValues.description)
    await this.saveAndNavigate(values, { feeRentConfigurations: formValues.feeRentConfigurations })
  }

  createOrUpdate = async (values: any) => {
    const generateType = values.feeGenerateConfiguration.generateType

    switch (generateType) {
      case 1:
        await this.handleManagementFee(values)
        break
      case 2:
        await this.handleElectricFee(values)
        break
      case 3:
        await this.handleWaterFee(values)
        break
      case 4:
        await this.handleParkingFee(values)
        break
      case 9:
        await this.handleOvertimeElectricFee(values)
        break
      case 10:
        await this.handleRentFee(values)
        break
      default:
        await this.saveAndNavigate(values, {})
        break
    }
  }
  onCancel = async () => {
    this.props.navigate(-1)
  }
  onChangeIsGen = (checked: boolean) => {
    this.setState({ isShowGenType: checked })
  }
  onSelectGenType = (e: RadioChangeEvent) => {
    this.setState({ typeChooseGen: e.target.value })
  }
  renderActions = (isLoading?) => {
    return (
      <Row>
        <Col sm={{ span: 24, offset: 0 }}>
          <Button className="mr-1" shape="round" onClick={this.onCancel}>
            {L('BTN_CANCEL')}
          </Button>

          {((!this.props.params?.id && this.isGranted(appPermissions.feeType.create)) ||
            (this.props.params?.id && this.isGranted(appPermissions.feeType.update))) && (
              <Button type="primary" onClick={this.onSave} loading={isLoading} shape="round">
                {L('BTN_SAVE')}
              </Button>
            )}
        </Col>
      </Row>
    )
  }

  public render() {
    const { isLoading } = this.props.feeTypeStore
    const genTypes = [{
      value: generateType.parking,
      label: L("FEE_TYPE_CONFIG_PARKING")
    }, {
      value: generateType.OvertimeElectricity,
      label: L("OVERTIME_ELECTRICITY")
    },
    {
      value: generateType.electric,
      label: L("FEE_TYPE_CONFIG_ELECTRIC")
    }, {
      value: generateType.water,
      label: L("FEE_TYPE_CONFIG_WATER")
    }, {
      value: generateType.rent,
      label: L("FEE_MANAGEMENT")
    }, {
      value: generateType.management,
      label: L("FEE_TYPE_CONFIG_MANAGEMENT")
    },
    ]

    return this.isGranted(appPermissions.feeType.detail) ? (
      <WrapPageScroll renderActions={() => this.renderActions(isLoading)}>
        <Card bordered={false}>
          <Form
            ref={this.formRef}
            layout={'vertical'}
            onValuesChange={() => this.setState({ isDirty: true })}
            validateMessages={validateMessages}
            size="middle">
            <Row gutter={[16, 0]}>
              <Col sm={{ span: 12, offset: 0 }}>
                <Form.Item label={L('FEE_TYPE_DETAIL_TYPE')} {...formVerticalLayout} name="names" rules={rules.name}>
                  <MultiLanguageInput />
                </Form.Item>
              </Col>
              <Col sm={{ span: 12, offset: 0 }}>
                <Form.Item name="code" label={L('FEE_TYPE_DETAIL_CODE')} rules={rules.code}>
                  <Input />
                </Form.Item>
              </Col>


              <Col sm={{ span: 24, offset: 0 }}>
                <Form.Item
                  label={L('FEE_TYPE_DETAIL_INPUT_DESCRIPTION')}
                  {...formVerticalLayout}
                  name="description"
                  rules={rules.description}>
                  <Input.TextArea rows={3} />
                </Form.Item>
              </Col>

              <Col sm={{ span: 3, offset: 0 }}>
                <Form.Item
                  label={L('FEE_TYPE_IS_NOTICE')}
                  {...formVerticalLayout}
                  name="isFeeNotification"
                  valuePropName="checked">
                  <Switch />
                </Form.Item>
              </Col>
              <Col sm={{ span: 3, offset: 0 }}>
                <Form.Item
                  label={L('FEE_TYPE_IS_GEN_FEE')}
                  {...formVerticalLayout}
                  name={['feeGenerateConfiguration', 'isActive']}
                  initialValue={false}
                  valuePropName="checked">
                  <Switch defaultChecked={false} onChange={this.onChangeIsGen} />
                </Form.Item>
              </Col>
              <Col
                sm={{ span: 24, offset: 0 }}
                style={{
                  display: this.state.isShowGenType === true ? '' : 'none'
                }}>
                <Form.Item
                  label={L('FEE_GEN_TYPE')}
                  name={['feeGenerateConfiguration', 'generateType']}
                  {...formVerticalLayout}
                  rules={[{ required: this.state.isShowGenType }]}>
                  <Radio.Group
                    onChange={this.onSelectGenType}
                    disabled={!this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration?.isActive ? false : true}>
                    {genTypes.map((option, index) => (
                      <Radio key={index} value={option.value}>
                        {option.label}
                      </Radio>
                    ))}
                  </Radio.Group>
                </Form.Item>
              </Col>
            </Row>
          </Form>
        </Card>
        {/* {this.state.isShowGenType === true && this.state.typeChooseGen === generateType.rent && (
          <Card style={{ marginTop: 10 }}>
            <Row>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_MANAGEMENT')}</label>
            </Row>
            <GenFeeRent
              formManagement={this.formManagement}
              dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
            />
          </Card>
        )} */}

        {/* {this.state.isShowGenType === true && this.state.typeChooseGen === generateType.management && (
          <Card style={{ marginTop: 10 }}>
            <Row>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_MANAGEMENT')}</label>
            </Row>
            <GenFeeManagement
              formManagement={this.formManagement}
              dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
            />
          </Card>
        )} */}
        {/* {this.state.isShowGenType === true && this.state.typeChooseGen === generateType.electric && (
          <>
            <Card style={{ marginTop: 10 }}>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_ELECTRIC_OTHER')}</label>
              <GenFeElectricTable
                formEletricConfig={this.formElectricOther}
                dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
                purposeUsing={purposeUsing.orther}
              />
            </Card>

          </>
        )} */}
        {/*   {this.state.isShowGenType === true && this.state.typeChooseGen === generateType.water && (
          <>
         <Card style={{ marginTop: 10 }}>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_WATER_OTHER')}</label>
              <GenFeeWaterTable
                formWaterConfig={this.formWaterOther}
                dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
                purposeUsing={purposeUsing.orther}
              />
            </Card>
            <Card style={{ marginTop: 10 }}>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_WATER_RESIDENTAL')}</label>
              <GenFeeWaterTable
                formWaterConfig={this.formWaterResidential}
                dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
                purposeUsing={purposeUsing.residential}
              />
            </Card>
            <Card style={{ marginTop: 10 }}>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_WATER_COMERCEAL')}</label>
              <GenFeeWaterTable
                formWaterConfig={this.formWaterCommercial}
                dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
                purposeUsing={purposeUsing.commercial}
              />
            </Card> 
          </>
        )}*/}
        {this.state.isShowGenType === true && this.state.typeChooseGen === generateType.parking && (
          <>
            <Card style={{ marginTop: 10 }}>
              <Row>
                <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_PARKING')}</label>
              </Row>
              <Row>
                {/* <label>
                    {L('GEN_FEE_PARKING_IS_ONLY_1_FEETYPE_1_CONFIG')}
                  </label> */}
              </Row>
              <GenFeeParkingTable
                formParkingConfig={this.formParkingConfig}
                dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
              />
            </Card>
          </>
        )}

        {this.state.isShowGenType === true && this.state.typeChooseGen === generateType.OvertimeElectricity && (
          <>
            <Card style={{ marginTop: 10 }}>
              <label style={{ fontSize: 14, fontWeight: 'bold' }}>{L('GEN_FEE_ELECTRIC_OTHER')}</label>
              <GenOvertimeFeeElectricTable
                formEletricConfig={this.formElectricOther}
                dataConfig={this.props.feeTypeStore.editFeeType?.feeGenerateConfiguration}
                purposeUsing={purposeUsing.orther}
              />
            </Card>
          </>
        )}
      </WrapPageScroll>
    ) : (
      <NoRole />
    )
  }
}

export default withRouter(FeeTypeDetail)
