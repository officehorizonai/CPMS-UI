import { action, observable, makeObservable } from 'mobx'
import meterCatalogService, { IGetMetersParams, ICreateOrUpdateElectricMeterInput, ICreateOrUpdateWaterMeterInput } from '@services/meterReading/meterCatalogService'

class MeterCatalogStore {
  @observable isLoading!: boolean
  @observable electricMeters: any[] = []
  @observable waterMeters: any[] = []

  constructor() {
    makeObservable(this)
    this.electricMeters = []
    this.waterMeters = []
  }

  @action
  async getElectricMeters(params: IGetMetersParams) {
    this.isLoading = true
    try {
      const result = await meterCatalogService.getElectricMeters(params)
      this.electricMeters = result
      return result
    } finally {
      this.isLoading = false
    }
  }

  @action
  async getWaterMeters(params: IGetMetersParams) {
    this.isLoading = true
    try {
      const result = await meterCatalogService.getWaterMeters(params)
      this.waterMeters = result
      return result
    } finally {
      this.isLoading = false
    }
  }

  @action
  async createOrUpdateElectricMeter(body: ICreateOrUpdateElectricMeterInput) {
    this.isLoading = true
    try {
      return await meterCatalogService.createOrUpdateElectricMeter(body)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async createOrUpdateWaterMeter(body: ICreateOrUpdateWaterMeterInput) {
    this.isLoading = true
    try {
      return await meterCatalogService.createOrUpdateWaterMeter(body)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async deactivateElectricMeter(id: number) {
    this.isLoading = true
    try {
      return await meterCatalogService.deactivateElectricMeter(id)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async deactivateWaterMeter(id: number) {
    this.isLoading = true
    try {
      return await meterCatalogService.deactivateWaterMeter(id)
    } finally {
      this.isLoading = false
    }
  }
}

export default MeterCatalogStore
