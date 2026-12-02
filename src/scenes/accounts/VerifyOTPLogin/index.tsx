import './index.less'
import * as React from 'react'
import { Button, Col, Row, Form } from 'antd'
import AccountStore from '@stores/accountStore'
import AuthenticationStore from '@stores/authenticationStore'
import SessionStore from '@stores/sessionStore'
import { validateMessages } from '@lib/validation'
import { L } from '@lib/abpUtility'
import { LeftOutlined } from '@ant-design/icons'
import { maskEmail, notifySuccess } from '@lib/helper'
import OtpInput from '@components/Inputs/OtpInput'

interface ILoginProps {
  authenticationStore?: AuthenticationStore
  sessionStore?: SessionStore
  accountStore?: AccountStore
  email?: string
  code?: string
  location: any
  handleBack: () => void
  handleVerifyOtp: (values) => void
}

function VerifyOTPLogin(props: ILoginProps) {
  const [formRef] = Form.useForm()

  const [code, setCode] = React.useState(props.code || '')
  const [countdown, setCountdown] = React.useState(0) // <-- thêm state đếm ngược

  const handleResentOtp = async () => {
    // nếu đang đếm ngược thì không cho bấm
    if (countdown > 0) return
    await props.authenticationStore!.sendOtpAuthenticationViaEmail(props.email ?? '').then(() => {
      notifySuccess(L('Gửi thành công'), L('Gửi mã OTP đến email {0}', maskEmail(props.email)))
    })

    // bắt đầu đếm ngược 60 giây
    setCountdown(60)
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const submitFormValues = () => {
    const values = formRef.getFieldsValue()
    props.handleVerifyOtp(values)
  }

  return (
    <Form form={formRef} validateMessages={validateMessages} layout={'vertical'}>
      <Row className="mt-3">
        <Col span={24} style={{ display: 'flex', alignItems: 'start' }}>
          <Button
            className="rounded"
            size="middle"
            icon={<LeftOutlined style={{ fontSize: '16px', color: '#d3a429' }} />}
            onClick={() => props.handleBack()}
          />
          <div className="ml-2">
            <div
              style={{
                color: '#961212',
                fontWeight: 600,
                fontSize: 20,
                display: 'flex'
              }}>
              {L('Xác nhận OTP')}
            </div>
            <span className="d-flex">{L('Hệ thống đã gửi mã OTP đến Mail')}</span>
            <span style={{ fontWeight: 600, fontSize: 16, display: 'flex' }}>
              {props?.email ? maskEmail(props?.email) : ''}
            </span>
          </div>
        </Col>

        <Col span={24} className="my-3">
          <div>
            <span className="text-danger">*</span> {L('Vui lòng nhập OTP để truy cập hệ thống')}
          </div>
          {/* <Input.OTP value={code} onChange={(value) => setCode(value)} /> */}
          <Form.Item name={'code'}>
            <OtpInput value={code} onChange={(value) => setCode(value)} length={6} />
          </Form.Item>
        </Col>

        <Col span={24} className="mt-3 p-1">
          <Button
            className="w-100"
            type="primary"
            shape="round"
            onClick={submitFormValues}
            loading={props.authenticationStore?.isLoading || false}>
            {L('Xác minh mã OTP')}
          </Button>
        </Col>

        <Col span={24} className="mt-3 p-1">
          <span style={{ fontWeight: 600, color: '#961212' }}>{L('Bạn không nhận được OTP ?')} </span>

          {/* {isPending ? (
            <></>
          ) : ( */}
          <span
            onClick={() => handleResentOtp()}
            style={{
              fontWeight: 600,
              color: countdown > 0 ? '#999' : '#007AFF',
              cursor: countdown > 0 ? 'not-allowed' : 'pointer'
            }}>
            {countdown > 0 ? `${L('Gửi lại sau')} ${countdown}s` : L('Gửi lại')}
          </span>
          {/* )} */}
        </Col>
      </Row>
    </Form>
  )
}

export default VerifyOTPLogin
