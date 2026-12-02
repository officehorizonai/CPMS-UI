import React from 'react'
import { Form, Modal, Row, Col } from 'antd'
import TextArea from 'antd/es/input/TextArea'
import { L } from '../../../../lib/abpUtility'
import AppConsts from '../../../../lib/appconst'
import AppComponentBase from '../../../../components/AppComponentBase'
import { validateMessages } from '../../../../lib/validation'

const { formVerticalLayout } = AppConsts

interface IFeedbackCommentModalProps {
  visible: boolean
  title: string
  loading?: boolean
  onCancel: () => void
  onSubmit: (comment: string) => void
}

class FeedbackCommentModal extends AppComponentBase<IFeedbackCommentModalProps> {
  formRef: any = React.createRef()

  componentDidUpdate = (prevProps: Readonly<IFeedbackCommentModalProps>) => {
    if (!prevProps.visible && this.props.visible) {
      this.formRef.current?.resetFields()
    }
  }

  handleSubmit = () => {
    this.formRef.current.validateFields().then((values: any) => {
      this.props.onSubmit(values.comment)
    })
  }

  render() {
    const { visible, title, loading, onCancel } = this.props
    return (
      <Modal
        open={visible}
        title={title}
        okText={L('BTN_SAVE')}
        cancelText={L('BTN_CANCEL')}
        onCancel={onCancel}
        onOk={this.handleSubmit}
        confirmLoading={loading}
        destroyOnClose>
        <Form ref={this.formRef} layout="vertical" validateMessages={validateMessages} size="middle">
          <Row gutter={[16, 0]}>
            <Col sm={{ span: 24, offset: 0 }}>
              <Form.Item
                label={L('FEEDBACK_COMMENT')}
                {...formVerticalLayout}
                name="comment"
                rules={[{ required: true }, { max: 500 }]}>
                <TextArea autoSize={{ minRows: 3, maxRows: 5 }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    )
  }
}

export default FeedbackCommentModal
