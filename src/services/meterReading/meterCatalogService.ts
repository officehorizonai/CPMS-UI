import http from '../httpService'
import { notifySuccess } from '../../lib/helper'
import { LNotification } from '../../lib/abpUtility'

export interface IGetMetersParams {
  unitId?: number
  isActive?: boolean
  culture?: string
}

export interface ICreateOrUpdateElectricMeterInput {
  id?: number
  unitId: number
  meterCode: string
  meterName: string
  serialNumber?: string
  unitMeterElectricityProfileId?: number
  lastIndex?: number
  isActive?: boolean
}

export interface ICreateOrUpdateWaterMeterInput {
  id?: number
  unitId: number
  meterCode: string
  meterName: string
  serialNumber?: string
  unitMeterWaterProfileId?: number
  lastIndex?: number
  isActive?: boolean
}

class MeterCatalogService {
  public async getElectricMeters(params: IGetMetersParams): Promise<any[]> {
    const res = await http.get('/api/services/app/MeterCatalog/GetElectricMeters', {
      params
    })
    return res.data.result || []
  }

  public async getWaterMeters(params: IGetMetersParams): Promise<any[]> {
    const res = await http.get('/api/services/app/MeterCatalog/GetWaterMeters', {
      params
    })
    return res.data.result || []
  }

  public async createOrUpdateElectricMeter(body: ICreateOrUpdateElectricMeterInput): Promise<any> {
    const res = await http.post('/api/services/app/MeterCatalog/CreateOrUpdateElectricMeter', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return res.data.result
  }

  public async createOrUpdateWaterMeter(body: ICreateOrUpdateWaterMeterInput): Promise<any> {
    const res = await http.post('/api/services/app/MeterCatalog/CreateOrUpdateWaterMeter', body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return res.data.result
  }

  public async deactivateElectricMeter(id: number): Promise<any> {
    const res = await http.post('/api/services/app/MeterCatalog/DeactivateElectricMeter', null, {
      params: { id }
    })
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return res.data.result
  }

  public async deactivateWaterMeter(id: number): Promise<any> {
    const res = await http.post('/api/services/app/MeterCatalog/DeactivateWaterMeter', null, {
      params: { id }
    })
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return res.data.result
  }
}

export default new MeterCatalogService()
