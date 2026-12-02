import http from '../httpService'
import { notifyError, notifySuccess, renderDateTime } from '../../lib/helper'
import { L, LNotification } from '../../lib/abpUtility'
import { downloadFile } from '@lib/helperFile'
import dayjs from 'dayjs'


class WaterFormService {
  public async create(body) {
    const result = await http.post('/api/services/app/WaterForm/Create', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return result.data.result
  }
  public async update(body) {
    const result = await http.put('/api/services/app/WaterForm/Update', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return result.data.result
  }

  public async getFormDraft(id: number): Promise<any> {
    if (!id) {
      notifyError(L('ERROR'), L('ENTITY_NOT_FOUND'))
    }

    const res = await http.get('api/services/app/WaterForm/GetFormDraft', {
      params: { id }
    })

    const result = (res.data.result)

    return result
  }

  public async getAllFormDraft(params: any): Promise<any> {
    const res = await http.get('api/services/app/WaterForm/GetAllFormDraft', {
      params
    })
    const result = res.data.result
    return result
  }

  public async exportWaterFormData(params: any): Promise<any> {
    const response = await http.get('/api/MeterReading/ExportMeterOverview', {
      params,
      responseType: 'blob'
    })
    downloadFile(response.data, `MeterWater_${renderDateTime(dayjs())}.xlsx`)
  }

  public async downloadTemplate() {
    const response = await http.get('/api/MeterReading/ExportMeterTemplate', {
      responseType: 'blob'
    })
    downloadFile(response.data, 'MeterTemplate.xlsx')
  }

  public async delete(id: number) {
    const result = await http.delete('api/services/app/WaterForm/Delete', {
      params: { id }
    })
    return result.data
  }

  public async getAllWaterFrom(params: any): Promise<any> {
    const res = await http.get('api/services/app/WaterForm/GetAll', {
      params
    })
    const result = res.data.result
    return result
  }

  public async getAllWaterForm4Tennt(params: any): Promise<any> {
    const res = await http.get('/api/services/app/WaterForm/GetAllByResident', {
      params
    })
    const result = res.data.result
    return result
  }

  public async createRequestWater(body) {
    const result = await http.post('/api/services/app/WaterForm/CreateRequestWater', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return result.data.result
  }
  public async checkRequestIsValid(body) {
    const result = await http.post('api/services/app/WaterForm/CheckRequestIsValid', body)

    return result.data.result
  }

  public async getConfirmWaterForm(id: number): Promise<any> {
    if (!id) {
      notifyError(L('ERROR'), L('ENTITY_NOT_FOUND'))
    }

    const res = await http.get('/api/services/app/WaterForm/Get', {
      params: { id }
    })

    const result = (res.data.result)

    return result
  }

  public async getConfirmWaterForm4Tenant(id: number): Promise<any> {
    if (!id) {
      notifyError(L('ERROR'), L('ENTITY_NOT_FOUND'))
    }

    const res = await http.get('api/services/app/WaterForm/GetByResident', {
      params: { id }
    })

    const result = (res.data.result)

    return result
  }

  public async getListRequestHistory(params: any): Promise<any> {
    if (params.keyword) {
      params.keyword = encodeURIComponent(params.keyword)
    }

    const res = await http.get('api/services/app/Request/GetListRequestHistory', {
      params
    })
    return res.data.result
  }

  public async sendApproval(body: any) {
    await http.put('api/services/app/Request/UpdateStatus', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
  }

  public async updateWaterForm(body: any) {
    await http.put('api/services/app/WaterForm/UpdateAmount', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
  }
}

export default new WaterFormService()
