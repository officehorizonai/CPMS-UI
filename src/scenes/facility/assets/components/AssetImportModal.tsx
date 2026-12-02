import React from 'react'
import { Button, Col, Modal, Row } from 'antd'
import Dragger from 'antd/es/upload/Dragger'
import { DownloadOutlined, InboxOutlined } from '@ant-design/icons'
import last from 'lodash/last'
import { inject } from 'mobx-react'
import { L } from '@lib/abpUtility'
import { notifyError } from '@lib/helper'
import { AppComponentListBase } from '@components/AppComponentBase'
import withRouter from '@components/Layout/Router/withRouter'
import Stores from '@stores/storeIdentifier'
import AssetStore from '@stores/facility/assetStore'

interface Props {
  assetStore: AssetStore
  visible: boolean
  onClose: () => void
  onOk: (file: any) => Promise<any>
}

interface State {
  file?: any
  fileName?: string
  uploading?: boolean
}

@inject(Stores.AssetStore)
class AssetImportModal extends AppComponentListBase<Props, State> {
  constructor(props) {
    super(props)
    this.state = {
      file: null,
      fileName: '',
      uploading: false
    }
  }

  handleFileChange = (fileUpload) => {
    const { fileList, file } = fileUpload
    const latestFile: any = last(fileList) || {}
    this.setState({ file: latestFile.originFileObj, fileName: file.name })
  }

  handleDownloadTemplate = async () => {
    await this.props.assetStore.downloadTemplate()
  }

  handleUpload = async () => {
    const { file } = this.state
    if (!file) {
      return notifyError(L('ERROR'), L('FEE_IMPORT_FILE_REQUIRED'))
    }

    try {
      this.setState({ uploading: true })
      await this.props.onOk(file)
      this.setState({ uploading: false, file: null, fileName: '' })
    } catch (e) {
      this.setState({ uploading: false })
      throw e
    }
  }

  handleCancel = () => {
    this.setState({ file: null, fileName: '' })
    this.props.onClose()
  }

  render(): React.ReactNode {
    const { visible } = this.props

    return (
      <Modal
        open={visible}
        destroyOnClose
        title={L('FEE_IMPORT_MODAL_TITLE')}
        cancelText={L('BTN_CANCEL')}
        okText={L('BTN_IMPORT')}
        onCancel={this.handleCancel}
        onOk={this.handleUpload}
        confirmLoading={this.state.uploading}>
        <Row gutter={[8, 16]}>
          <Col span={24}>
            <div className="mt-3">
              <Dragger
                name="file"
                accept=".xls, .xlsx"
                beforeUpload={() => false}
                onChange={this.handleFileChange}
                showUploadList={false}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="ant-upload-text">{L('RESIDENT_IMPORT_DESCRIPTION')}</p>
              </Dragger>
            </div>

            {this.state.fileName && (
              <span style={{ lineHeight: 2 }}>
                <b>{this.state.fileName}</b>
              </span>
            )}
          </Col>
          <Col span={24} className="mb-2 mt-1">
            <Button type="primary" style={{ width: '100%' }} shape="round" onClick={this.handleDownloadTemplate}>
              {L('DOWNLOAD_TEMPLATE')}
              <DownloadOutlined style={{ fontSize: '130%' }} />
            </Button>
          </Col>
        </Row>
      </Modal>
    )
  }
}

export default withRouter(AssetImportModal)
