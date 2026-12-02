import React from 'react'
import { Col, DatePicker, Form } from 'antd'
import type { ColProps } from 'antd'
import dayjs from 'dayjs'
import { L, LOrDefault } from '@lib/abpUtility'
import AppConsts, { dateFormat } from '@lib/appconst'

const { formVerticalLayout } = AppConsts

const FROM_DATE_PATH = ['vehicleAttachment', 'fromDate']
const TO_DATE_PATH = ['vehicleAttachment', 'toDate']

interface IProps {
  colProps?: ColProps
  /** The vehicle already has a start date on the server: the start date can be changed but not cleared,
   * because BE keeps the old value when `fromDate` is not sent. */
  hasSavedFromDate?: boolean
}

/**
 * Start / end date of parking ("Ngày bắt đầu / kết thúc gửi xe") for `vehicleAttachment` of Card/Create, Card/Update.
 * Must be rendered inside a Form whose values contain `vehicleAttachment`.
 */
const VehicleParkingDateFields: React.FC<IProps> = ({ colProps = { span: 6 }, hasSavedFromDate }) => (
  <>
    <Col {...colProps}>
      <Form.Item
        name={FROM_DATE_PATH}
        label={LOrDefault('VEHICLE_PARKING_FROM_DATE', 'Ngày bắt đầu gửi xe')}
        tooltip={
          hasSavedFromDate ? undefined : LOrDefault('VEHICLE_PARKING_FROM_DATE_HINT', 'Để trống sẽ lấy ngày hiện tại')
        }
        {...formVerticalLayout}>
        <DatePicker
          className="full-width"
          format={dateFormat}
          placeholder={L('SELECT_DATE')}
          allowClear={!hasSavedFromDate}
        />
      </Form.Item>
    </Col>
    <Col {...colProps}>
      <Form.Item
        name={TO_DATE_PATH}
        label={LOrDefault('VEHICLE_PARKING_TO_DATE', 'Ngày kết thúc gửi xe')}
        dependencies={[FROM_DATE_PATH]}
        rules={[
          ({ getFieldValue }) => ({
            validator(_, value) {
              const fromDate = getFieldValue(FROM_DATE_PATH)
              // Empty start date means "today" on BE
              const start = fromDate ? dayjs(fromDate) : hasSavedFromDate ? undefined : dayjs()
              if (!value || !start || !dayjs(value).isBefore(start, 'day')) {
                return Promise.resolve()
              }
              return Promise.reject(
                new Error(
                  LOrDefault(
                    'VEHICLE_PARKING_TO_DATE_INVALID',
                    'Ngày kết thúc gửi xe phải lớn hơn hoặc bằng ngày bắt đầu.'
                  )
                )
              )
            }
          })
        ]}
        {...formVerticalLayout}>
        <DatePicker className="full-width" format={dateFormat} placeholder={L('SELECT_DATE')} />
      </Form.Item>
    </Col>
  </>
)

export default VehicleParkingDateFields

/** Convert `vehicleAttachment` from the Card/Get response to form values (strings -> dayjs). */
export const toVehicleAttachmentFormValues = (vehicleAttachment?: any) => {
  if (!vehicleAttachment) {
    return vehicleAttachment
  }
  return {
    ...vehicleAttachment,
    fromDate: vehicleAttachment.fromDate ? dayjs(vehicleAttachment.fromDate) : undefined,
    toDate: vehicleAttachment.toDate ? dayjs(vehicleAttachment.toDate) : undefined
  }
}

/**
 * Convert `vehicleAttachment` form values to the Card/Create, Card/Update payload.
 * - `fromDate` is omitted when empty: BE keeps the old value, or uses today for a new vehicle.
 * - `toDate` is sent as null when empty, so clearing it removes the end date.
 * Same serialization as VehicleDetail (CardParkingDetail): start of day / end of day, ISO string.
 */
export const toVehicleAttachmentPayload = (vehicleAttachment?: any) => {
  if (!vehicleAttachment) {
    return vehicleAttachment
  }
  const { fromDate, toDate, ...rest } = vehicleAttachment
  return {
    ...rest,
    ...(fromDate ? { fromDate: dayjs(fromDate).startOf('day').toISOString() } : {}),
    toDate: toDate ? dayjs(toDate).endOf('day').toISOString() : null
  }
}
