import dayjs from 'dayjs'
import { LOrDefault } from '@lib/abpUtility'

const rules = {
  required: [{ required: true }],
  cardNumber: [{ required: true, whitespace: true }, { max: 50 }],
  holderPhone: [
    {
      pattern: /^[0-9+\-().\s]{8,20}$/,
      get message() {
        return LOrDefault('ELEVATOR_CARD_INVALID_PHONE', 'Số điện thoại không hợp lệ')
      }
    }
  ],
  // Ngày hết hạn phải >= ngày cấp
  expiredDate: [
    ({ getFieldValue }) => ({
      validator(_, value) {
        const issueDate = getFieldValue('issueDate')
        if (!value || !issueDate || !dayjs(value).isBefore(dayjs(issueDate), 'day')) {
          return Promise.resolve()
        }
        return Promise.reject(
          new Error(LOrDefault('ELEVATOR_CARD_EXPIRED_DATE_INVALID', 'Ngày hết hạn phải lớn hơn hoặc bằng ngày cấp.'))
        )
      }
    })
  ]
}

export default rules
