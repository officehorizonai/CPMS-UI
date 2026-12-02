import React, { useState, useEffect, useCallback } from 'react'
import { Card, Row, Col, Table, Button, Tag, Modal, Form, Input, InputNumber, Switch, Popconfirm, Space } from 'antd'
import { PlusOutlined, EditOutlined, PoweroffOutlined, ReloadOutlined } from '@ant-design/icons'
import { L } from '@lib/abpUtility'
import { formatNumber } from '@lib/helper'
import meterCatalogService, {
  ICreateOrUpdateElectricMeterInput,
  ICreateOrUpdateWaterMeterInput
} from '@services/meterReading/meterCatalogService'

interface IUnitMetersTabProps {
  unitId: number
  disabled?: boolean
}

const UnitMetersTab: React.FC<IUnitMetersTabProps> = ({ unitId, disabled }) => {
  const [loadingElectric, setLoadingElectric] = useState<boolean>(false)
  const [loadingWater, setLoadingWater] = useState<boolean>(false)
  const [electricMeters, setElectricMeters] = useState<any[]>([])
  const [waterMeters, setWaterMeters] = useState<any[]>([])

  // Modal state
  const [modalVisible, setModalVisible] = useState<boolean>(false)
  const [meterType, setMeterType] = useState<'electric' | 'water'>('electric')
  const [editingMeter, setEditingMeter] = useState<any>(null)
  const [form] = Form.useForm()

  const fetchElectricMeters = useCallback(async () => {
    if (!unitId) return
    setLoadingElectric(true)
    try {
      const data = await meterCatalogService.getElectricMeters({ unitId })
      setElectricMeters(data || [])
    } catch (error) {
      setElectricMeters([])
    } finally {
      setLoadingElectric(false)
    }
  }, [unitId])

  const fetchWaterMeters = useCallback(async () => {
    if (!unitId) return
    setLoadingWater(true)
    try {
      const data = await meterCatalogService.getWaterMeters({ unitId })
      setWaterMeters(data || [])
    } catch (error) {
      setWaterMeters([])
    } finally {
      setLoadingWater(false)
    }
  }, [unitId])

  useEffect(() => {
    fetchElectricMeters()
    fetchWaterMeters()
  }, [fetchElectricMeters, fetchWaterMeters])

  const handleOpenModal = (type: 'electric' | 'water', record?: any) => {
    setMeterType(type)
    setEditingMeter(record || null)
    if (record) {
      form.setFieldsValue({
        id: record.id,
        meterCode: record.meterCode,
        meterName: record.meterName,
        serialNumber: record.serialNumber,
        lastIndex: record.lastIndex,
        isActive: record.isActive ?? true
      })
    } else {
      form.resetFields()
      form.setFieldsValue({
        id: 0,
        isActive: true,
        lastIndex: 0
      })
    }
    setModalVisible(true)
  }

  const handleSaveModal = async () => {
    try {
      const values = await form.validateFields()
      if (meterType === 'electric') {
        const payload: ICreateOrUpdateElectricMeterInput = {
          id: editingMeter?.id || 0,
          unitId,
          meterCode: values.meterCode,
          meterName: values.meterName,
          serialNumber: values.serialNumber,
          lastIndex: values.lastIndex || 0,
          isActive: values.isActive ?? true
        }
        await meterCatalogService.createOrUpdateElectricMeter(payload)
        fetchElectricMeters()
      } else {
        const payload: ICreateOrUpdateWaterMeterInput = {
          id: editingMeter?.id || 0,
          unitId,
          meterCode: values.meterCode,
          meterName: values.meterName,
          serialNumber: values.serialNumber,
          lastIndex: values.lastIndex || 0,
          isActive: values.isActive ?? true
        }
        await meterCatalogService.createOrUpdateWaterMeter(payload)
        fetchWaterMeters()
      }
      setModalVisible(false)
    } catch (err) {
      // validation error
    }
  }

  const handleDeactivate = async (type: 'electric' | 'water', id: number) => {
    try {
      if (type === 'electric') {
        await meterCatalogService.deactivateElectricMeter(id)
        fetchElectricMeters()
      } else {
        await meterCatalogService.deactivateWaterMeter(id)
        fetchWaterMeters()
      }
    } catch (err) {
      // handled in service
    }
  }

  const electricColumns = [
    {
      title: L('METER_CODE') || 'Mã đồng hồ',
      dataIndex: 'meterCode',
      key: 'meterCode',
      render: (text: string) => <strong>{text}</strong>
    },
    {
      title: L('METER_NAME') || 'Tên đồng hồ',
      dataIndex: 'meterName',
      key: 'meterName'
    },
    {
      title: L('SERIAL_NUMBER') || 'Số Serial',
      dataIndex: 'serialNumber',
      key: 'serialNumber',
      render: (text: string) => text || '-'
    },
    {
      title: L('METER_LAST_INDEX') || 'Chỉ số gần nhất',
      dataIndex: 'lastIndex',
      key: 'lastIndex',
      render: (val: number) => (val != null ? formatNumber(val) : 0)
    },
    {
      title: L('STATUS') || 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'green' : 'red'}>
          {isActive ? L('ACTIVE') || 'Hoạt động' : L('INACTIVE') || 'Ngưng hoạt động'}
        </Tag>
      )
    },
    {
      title: L('ACTIONS') || 'Thao tác',
      key: 'action',
      width: 120,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button
            size="small"
            shape="circle"
            icon={<EditOutlined />}
            disabled={disabled}
            onClick={() => handleOpenModal('electric', record)}
          />
          {record.isActive && (
            <Popconfirm
              title={L('CONFIRM_DEACTIVATE_METER') || 'Xác nhận ngưng hoạt động đồng hồ này?'}
              onConfirm={() => handleDeactivate('electric', record.id)}
              okText={L('BTN_YES') || 'Có'}
              cancelText={L('BTN_NO') || 'Không'}>
              <Button size="small" shape="circle" danger icon={<PoweroffOutlined />} disabled={disabled} />
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  const waterColumns = [
    {
      title: L('METER_CODE') || 'Mã đồng hồ',
      dataIndex: 'meterCode',
      key: 'meterCode',
      render: (text: string) => <strong>{text}</strong>
    },
    {
      title: L('METER_NAME') || 'Tên đồng hồ',
      dataIndex: 'meterName',
      key: 'meterName'
    },
    {
      title: L('SERIAL_NUMBER') || 'Số Serial',
      dataIndex: 'serialNumber',
      key: 'serialNumber',
      render: (text: string) => text || '-'
    },
    {
      title: L('METER_LAST_INDEX') || 'Chỉ số gần nhất',
      dataIndex: 'lastIndex',
      key: 'lastIndex',
      render: (val: number) => (val != null ? formatNumber(val) : 0)
    },
    {
      title: L('STATUS') || 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'green' : 'red'}>
          {isActive ? L('ACTIVE') || 'Hoạt động' : L('INACTIVE') || 'Ngưng hoạt động'}
        </Tag>
      )
    },
    {
      title: L('ACTIONS') || 'Thao tác',
      key: 'action',
      width: 120,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button
            size="small"
            shape="circle"
            icon={<EditOutlined />}
            disabled={disabled}
            onClick={() => handleOpenModal('water', record)}
          />
          {record.isActive && (
            <Popconfirm
              title={L('CONFIRM_DEACTIVATE_METER') || 'Xác nhận ngưng hoạt động đồng hồ này?'}
              onConfirm={() => handleDeactivate('water', record.id)}
              okText={L('BTN_YES') || 'Có'}
              cancelText={L('BTN_NO') || 'Không'}>
              <Button size="small" shape="circle" danger icon={<PoweroffOutlined />} disabled={disabled} />
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <Row gutter={[16, 16]}>
        {/* Electric Meters */}
        <Col span={24}>
          <Card
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>⚡ {L('ELECTRIC_METERS') || 'Danh sách Đồng hồ Điện'}</span>
                <Space>
                  <Button icon={<ReloadOutlined />} onClick={fetchElectricMeters} size="small" />
                  {!disabled && (
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      size="small"
                      onClick={() => handleOpenModal('electric')}>
                      {L('ADD_ELECTRIC_METER') || 'Thêm đồng hồ điện'}
                    </Button>
                  )}
                </Space>
              </div>
            }
            bordered={false}>
            <Table
              columns={electricColumns}
              dataSource={electricMeters}
              rowKey={(record) => record.id}
              loading={loadingElectric}
              pagination={false}
              size="small"
              bordered
            />
          </Card>
        </Col>

        {/* Water Meters */}
        <Col span={24}>
          <Card
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>💧 {L('WATER_METERS') || 'Danh sách Đồng hồ Nước'}</span>
                <Space>
                  <Button icon={<ReloadOutlined />} onClick={fetchWaterMeters} size="small" />
                  {!disabled && (
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      size="small"
                      onClick={() => handleOpenModal('water')}>
                      {L('ADD_WATER_METER') || 'Thêm đồng hồ nước'}
                    </Button>
                  )}
                </Space>
              </div>
            }
            bordered={false}>
            <Table
              columns={waterColumns}
              dataSource={waterMeters}
              rowKey={(record) => record.id}
              loading={loadingWater}
              pagination={false}
              size="small"
              bordered
            />
          </Card>
        </Col>
      </Row>

      {/* Modal Add / Edit Meter */}
      <Modal
        visible={modalVisible}
        title={
          editingMeter
            ? meterType === 'electric'
              ? L('EDIT_ELECTRIC_METER') || 'Cập nhật đồng hồ điện'
              : L('EDIT_WATER_METER') || 'Cập nhật đồng hồ nước'
            : meterType === 'electric'
              ? L('ADD_ELECTRIC_METER') || 'Thêm mới đồng hồ điện'
              : L('ADD_WATER_METER') || 'Thêm mới đồng hồ nước'
        }
        onCancel={() => setModalVisible(false)}
        onOk={handleSaveModal}
        destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item
            label={L('METER_CODE') || 'Mã đồng hồ'}
            name="meterCode"
            rules={[{ required: true, message: L('PLEASE_ENTER_METER_CODE') || 'Vui lòng nhập mã đồng hồ' }]}>
            <Input placeholder="VD: E-D3013-01" />
          </Form.Item>
          <Form.Item
            label={L('METER_NAME') || 'Tên đồng hồ'}
            name="meterName"
            rules={[{ required: true, message: L('PLEASE_ENTER_METER_NAME') || 'Vui lòng nhập tên đồng hồ' }]}>
            <Input placeholder="VD: Đồng hồ điện 1" />
          </Form.Item>
          <Form.Item label={L('SERIAL_NUMBER') || 'Số Serial'} name="serialNumber">
            <Input placeholder="VD: EVN-00001" />
          </Form.Item>
          <Form.Item label={L('METER_LAST_INDEX') || 'Chỉ số đầu'} name="lastIndex">
            <InputNumber min={0} className="full-width" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label={L('STATUS') || 'Trạng thái hoạt động'} name="isActive" valuePropName="checked">
            <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default UnitMetersTab
