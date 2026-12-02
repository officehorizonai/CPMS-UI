import { Form, Input, Modal, Col, Row, Button } from 'antd'
import { isGrantedAny, L } from '../../../../lib/abpUtility'
import AppConsts, { appPermissions } from '../../../../lib/appconst'
import { validateMessages } from '../../../../lib/validation'
import { useEffect } from 'react'

const { formVerticalLayout } = AppConsts

const statusApproval = {
  APPROVAL: 'APPROVAL',
  REJECT: 'REJECT'
}

interface IProps {
  visible: boolean
  onCancel: () => void
  typeModalAproval: string
  onOke: (message: string, typeModalAproval: string) => void
}

const ApprovalOrRejectModal = (props: IProps) => {
  const { visible, onCancel, typeModalAproval, onOke } = props
  const [formRef] = Form.useForm()

  useEffect(() => {
    if (visible) {
      formRef.resetFields()
    }
  }, [visible])

  const handleSubmit = () => {
    formRef.validateFields().then(async (values: any) => {
      onOke(values.description, typeModalAproval)
      onCancel()
      formRef.resetFields()
    })
  }

  return visible ? (
    <Modal
      open={visible}
      onCancel={onCancel}
      destroyOnClose
      title={
        <div className="d-flex justify-content-center w-100">
          {typeModalAproval === statusApproval.APPROVAL
            ? L('TITLE_TICKET_REQUEST_APPROVAL')
            : L('TITLE_TICKET_REQUEST_REJECT')}
        </div>
      }
      footer={[
        <>
          <Button onClick={onCancel}>{L('BTN_CANCEL')}</Button>
          <Button key="submit" type="primary" onClick={handleSubmit}>
            {L('BTN_SAVE')}
          </Button>
        </>
      ]}
      okButtonProps={{
        className: !isGrantedAny(appPermissions.building.create, appPermissions.building.update) ? 'd-none' : ''
      }}>
      <Form form={formRef} layout="vertical" validateMessages={validateMessages} size="middle">
        <Row gutter={[16, 0]}>
          <Col sm={{ span: 24, offset: 0 }}>
            <Form.Item
              label={L('BUILDING_DESCRIPTION')}
              {...formVerticalLayout}
              name="description"
              rules={[
                { required: typeModalAproval === statusApproval.APPROVAL ? false : true },
                { max: 500 }
              ]}>
              <Input.TextArea rows={2} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  ) : null
}

export default ApprovalOrRejectModal
