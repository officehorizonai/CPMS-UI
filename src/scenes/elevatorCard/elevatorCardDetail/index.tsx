import React from 'react'
import { Button, Card, Col, DatePicker, Form, Input, Row, Select } from 'antd'
import dayjs from 'dayjs'
import debounce from 'lodash/debounce'
import { inject, observer } from 'mobx-react'
import { AppComponentListBase } from '@components/AppComponentBase'
import { portalLayouts } from '@components/Layout/Router/router.config'
import withRouter from '@components/Layout/Router/withRouter'
import WrapPageScroll from '@components/WrapPageScroll'
import { L, LOrDefault } from '@lib/abpUtility'
import AppConsts, { appPermissions, dateFormat } from '@lib/appconst'
import { filterOptions, renderDateTime } from '@lib/helper'
import { validateMessages } from '@lib/validation'
import Stores from '@stores/storeIdentifier'
import SessionStore from '@stores/sessionStore'
import ElevatorCardStore from '@stores/elevatorCard/elevatorCardStore'
import elevatorCardService from '@services/elevatorCard/elevatorCardService'
import { elevatorCardStatus, listElevatorCardStatus } from '@models/elevatorCard/ElevatorCardModel'
import { renderElevatorCardStatus } from '../columns'
import rules from './validation'

const { typeAccount } = AppConsts
const apiDateFormat = 'YYYY-MM-DD'

export interface IElevatorCardDetailProps {
  elevatorCardStore: ElevatorCardStore
  sessionStore: SessionStore
  navigate: any
  params: any
}

export interface IElevatorCardDetailState {
  listUnit: any[]
}

@inject(Stores.ElevatorCardStore, Stores.SessionStore)
@observer
class ElevatorCardDetailPage extends AppComponentListBase<IElevatorCardDetailProps, IElevatorCardDetailState> {
  formRef: any = React.createRef()

  state = {
    listUnit: [] as any[]
  }

  isStaff =
    this.props.sessionStore.userAccountType === typeAccount.Develop ||
    this.props.sessionStore.userAccountType === typeAccount.Resident
      ? false
      : true

  get cardId() {
    return this.props.params?.id ? Number(this.props.params.id) : 0
  }

  // Khách thuê chỉ xem. BQL sửa khi có quyền Update (sửa) / Create (tạo mới).
  get canEdit() {
    if (!this.isStaff) return false
    return this.isGranted(this.cardId ? appPermissions.cardRequestForm.update : appPermissions.cardRequestForm.create)
  }

  async componentDidMount() {
    await Promise.all([
      this.isStaff ? this.props.elevatorCardStore.getListCompanyByProject() : Promise.resolve(),
      this.getDetail()
    ])
  }

  getDetail = async () => {
    const { elevatorCardStore } = this.props
    if (this.cardId) {
      await elevatorCardStore.get(this.cardId)
    } else {
      elevatorCardStore.initData()
    }

    const card: any = elevatorCardStore.editElevatorCard || {}
    await this.initUnitOptions(card)
    this.formRef.current?.setFieldsValue({
      cardNumber: card.cardNumber,
      companyId: card.companyId,
      unitId: card.unitId,
      holderName: card.holderName,
      holderPhone: card.holderPhone,
      allowedFloors: card.allowedFloors,
      issueDate: card.issueDate ? dayjs(card.issueDate) : this.cardId ? undefined : dayjs(),
      expiredDate: card.expiredDate ? dayjs(card.expiredDate) : undefined,
      status: card.status || elevatorCardStatus.InUse,
      note: card.note
    })
  }

  // Giữ mặt bằng hiện tại của thẻ trong danh sách để Select hiển thị đúng mã.
  initUnitOptions = async (card) => {
    const listUnit = this.isStaff
      ? await elevatorCardService.getUnitOptions('')
      : await elevatorCardService.getUnitOptionsForResident()
    if (card?.unitId && !listUnit.some((unit) => unit.id === card.unitId)) {
      listUnit.unshift({ id: card.unitId, value: card.unitId, label: card.unitCode || `${card.unitId}` })
    }
    this.setState({ listUnit })
  }

  findUnits = debounce(async (keyword) => {
    const listUnit = await elevatorCardService.getUnitOptions(keyword)
    this.setState({ listUnit })
  }, 300)

  onSave = () => {
    const form = this.formRef.current
    form.validateFields().then(async (values: any) => {
      const { elevatorCardStore } = this.props
      const card: any = elevatorCardStore.editElevatorCard || {}
      const body = {
        companyId: values.companyId,
        unitId: values.unitId ?? null,
        cardNumber: values.cardNumber?.trim(),
        holderName: values.holderName,
        holderPhone: values.holderPhone,
        allowedFloors: values.allowedFloors,
        issueDate: values.issueDate ? dayjs(values.issueDate).format(apiDateFormat) : null,
        expiredDate: values.expiredDate ? dayjs(values.expiredDate).format(apiDateFormat) : null,
        status: values.status,
        cardRequestFormId: card.cardRequestFormId ?? null,
        note: values.note ?? ''
      }

      if (this.cardId) {
        await elevatorCardStore.update({ ...body, id: this.cardId })
      } else {
        await elevatorCardStore.create(body)
      }
      this.onCancel()
    })
  }

  onCancel = () => {
    this.props.navigate(portalLayouts.elevatorCardManagement.path)
  }

  renderActions = () => {
    const { isLoading } = this.props.elevatorCardStore
    return (
      <Row>
        <Col sm={{ span: 24, offset: 0 }}>
          <Button className="mr-1" onClick={this.onCancel} shape="round">
            {this.canEdit ? L('BTN_CANCEL') : L('BTN_CLOSE')}
          </Button>
          {this.canEdit && (
            <Button type="primary" onClick={this.onSave} loading={isLoading} shape="round">
              {L('BTN_SAVE')}
            </Button>
          )}
        </Col>
      </Row>
    )
  }

  renderSystemInfo = () => {
    const card: any = this.props.elevatorCardStore.editElevatorCard || {}
    if (!this.cardId || !card.id) return null
    return (
      <Row gutter={[16, 8]} className="mb-3">
        <Col sm={{ span: 6, offset: 0 }}>
          <label className="text-muted small">{LOrDefault('ELEVATOR_CARD_STATUS', 'Trạng thái')}</label>
          <div>{renderElevatorCardStatus(card.status, card.statusName)}</div>
        </Col>
        {card.cardRequestFormId && (
          <Col sm={{ span: 6, offset: 0 }}>
            <label className="text-muted small">{LOrDefault('ELEVATOR_CARD_REQUEST_FORM', 'Phiếu yêu cầu thẻ')}</label>
            <div>
              <a
                className="link-text-table"
                href={portalLayouts.cardRequestFormDetail?.path?.replace(':id', card.cardRequestFormId)}
                target="_blank"
                rel="noreferrer">
                #{card.cardRequestFormId}
              </a>
            </div>
          </Col>
        )}
        <Col sm={{ span: 6, offset: 0 }}>
          <label className="text-muted small">{LOrDefault('ELEVATOR_CARD_CREATED', 'Người tạo')}</label>
          <div>
            {card.creatorName ?? '--'}
            {card.creationTime ? ` - ${renderDateTime(card.creationTime)}` : ''}
          </div>
        </Col>
      </Row>
    )
  }

  public render() {
    const { listCompany } = this.props.elevatorCardStore
    const { listUnit } = this.state
    const disabled = !this.canEdit

    return (
      <WrapPageScroll renderActions={this.renderActions}>
        <Card bordered={false}>
          {this.renderSystemInfo()}
          <Form
            ref={this.formRef}
            layout="vertical"
            disabled={disabled}
            validateMessages={validateMessages}
            size="middle">
            <Row gutter={[16, 0]}>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  name="cardNumber"
                  label={LOrDefault('ELEVATOR_CARD_NUMBER', 'Số thẻ')}
                  rules={rules.cardNumber}>
                  <Input maxLength={50} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  name="companyId"
                  label={LOrDefault('ELEVATOR_CARD_COMPANY', 'Công ty')}
                  rules={this.isStaff ? rules.required : undefined}>
                  {this.isStaff ? (
                    <Select showSearch showArrow allowClear filterOption={filterOptions} className="full-width">
                      {this.renderOptions(listCompany)}
                    </Select>
                  ) : (
                    <Select className="full-width">
                      {this.renderOptions([
                        {
                          id: this.props.elevatorCardStore.editElevatorCard?.companyId,
                          label: this.props.elevatorCardStore.editElevatorCard?.companyName
                        }
                      ])}
                    </Select>
                  )}
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item name="unitId" label={LOrDefault('ELEVATOR_CARD_UNIT', 'Mặt bằng')}>
                  <Select
                    showSearch
                    showArrow
                    allowClear
                    filterOption={this.isStaff ? false : filterOptions}
                    onSearch={this.isStaff ? this.findUnits : undefined}
                    className="full-width">
                    {this.renderOptions(listUnit)}
                  </Select>
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  name="status"
                  label={LOrDefault('ELEVATOR_CARD_STATUS', 'Trạng thái')}
                  rules={rules.required}>
                  <Select showArrow className="full-width">
                    {this.renderOptions(listElevatorCardStatus)}
                  </Select>
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item name="holderName" label={LOrDefault('ELEVATOR_CARD_HOLDER', 'Người sử dụng')}>
                  <Input maxLength={200} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  name="holderPhone"
                  label={LOrDefault('ELEVATOR_CARD_HOLDER_PHONE', 'SĐT người sử dụng')}
                  rules={rules.holderPhone}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item name="issueDate" label={LOrDefault('ELEVATOR_CARD_ISSUE_DATE', 'Ngày cấp')}>
                  <DatePicker
                    className="full-width"
                    format={dateFormat}
                    placeholder={L('SELECT_DATE')}
                    onChange={() => this.formRef.current?.validateFields(['expiredDate']).catch(() => undefined)}
                  />
                </Form.Item>
              </Col>
              <Col sm={{ span: 6, offset: 0 }}>
                <Form.Item
                  name="expiredDate"
                  label={LOrDefault('ELEVATOR_CARD_EXPIRED_DATE', 'Ngày hết hạn')}
                  dependencies={['issueDate']}
                  rules={rules.expiredDate}>
                  <DatePicker
                    className="full-width"
                    format={dateFormat}
                    placeholder={L('SELECT_DATE')}
                    disabledDate={(current) => {
                      const issueDate = this.formRef.current?.getFieldValue('issueDate')
                      return !!current && !!issueDate && current.isBefore(issueDate, 'day')
                    }}
                  />
                </Form.Item>
              </Col>
              <Col sm={{ span: 12, offset: 0 }}>
                <Form.Item
                  name="allowedFloors"
                  label={LOrDefault('ELEVATOR_CARD_ALLOWED_FLOORS', 'Tầng được phép')}
                  tooltip={LOrDefault('ELEVATOR_CARD_ALLOWED_FLOORS_HINT', 'Ví dụ: B1, 1, 5-7')}>
                  <Input maxLength={500} placeholder="B1, 1, 5-7" />
                </Form.Item>
              </Col>
              <Col sm={{ span: 24, offset: 0 }}>
                <Form.Item name="note" label={LOrDefault('ELEVATOR_CARD_NOTE', 'Ghi chú')}>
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

export default withRouter(ElevatorCardDetailPage)
