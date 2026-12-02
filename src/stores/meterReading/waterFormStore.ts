import { action, observable, makeObservable } from 'mobx'
import waterFormService from '@services/meterReading/waterFormService'
import * as pagedResultDto from '@services/dto/pagedResultDto'
import fileService from '@services/common/fileService'
import { moduleFile } from '@lib/appconst'
import { RequestHistoryModel } from '@models/ticketRequest/TicketRequestModel'

class WaterFormStore {
  @observable isLoading!: boolean
  @observable meters!: pagedResultDto.PagedResultDto<any>
  @observable meterDetail!: any
  @observable confirmMerters!: pagedResultDto.PagedResultDto<any>
  @observable confirmMeterDetail!: any
  @observable listRequestHistory!: RequestHistoryModel[]

  @observable listIdCompanyError!: number[]

  constructor() {
    makeObservable(this)
    this.meters = { items: [], totalCount: 0 }
    this.confirmMerters = { items: [], totalCount: 0 }
    this.listIdCompanyError = []
  }

  @action
  async initCreate() {
    this.meterDetail = {
      id: 0,
      waterDetails: []
    }
  }

  @action
  async create(body: any, files) {
    this.isLoading = true

    this.meterDetail = await waterFormService.create(body).finally(async () => {
      this.isLoading = !!(files && files.length)
    })
    const { uniqueId } = this.meterDetail
    if (files && files.length && uniqueId) {
      await fileService.upload(moduleFile.electricFormReading, uniqueId, files).finally(() => {
        this.isLoading = false
      })
    }
  }

  @action
  async update(body: any, files) {
    this.isLoading = true

    await waterFormService.update(body).finally(async () => {
      const { uniqueId } = this.meterDetail
      this.isLoading = !!(files && files.length && uniqueId)
      if (files && files.length && uniqueId) {
        await fileService.upload(moduleFile.electricFormReading, uniqueId, files).finally(() => {
          this.isLoading = false
        })
      }
    })
  }

  @action
  async getFormDraft(params: any) {
    this.isLoading = true
    const result = await waterFormService.getFormDraft(params).finally(() => (this.isLoading = false))
    this.meterDetail = result
  }

  @action
  async getAllFormDraft(params: any) {
    this.isLoading = true
    const result = await waterFormService.getAllFormDraft(params).finally(() => (this.isLoading = false))
    this.meters = result
  }

  @action
  async exportMeterOverview(param: any) {
    this.isLoading = true
    return waterFormService.exportWaterFormData(param).finally(() => (this.isLoading = false))
  }
  @action
  async downloadTemplate() {
    return waterFormService.downloadTemplate()
  }

  @action
  async deleteForm(body: any) {
    this.isLoading = true
    await waterFormService.delete(body).finally(async () => {
      this.isLoading = false
    })
  }

  //CONFIRM ELETRIC FORM
  @action
  async getAllWaterForm(params: any) {
    this.isLoading = true
    const result = await waterFormService.getAllWaterFrom(params).finally(() => (this.isLoading = false))
    this.confirmMerters = result
  }

  @action
  async getAllWaterForm4Tennt(params: any) {
    this.isLoading = true
    const result = await waterFormService.getAllWaterForm4Tennt(params).finally(() => (this.isLoading = false))
    this.confirmMerters = result
  }

  @action
  async createRequestWater(body: any) {
    this.isLoading = true

    this.meterDetail = await waterFormService.createRequestWater(body).finally(async () => {
      this.isLoading = false
    })
  }

  async checkRequestIsValid(body: any) {
    const numberCheck = await waterFormService.checkRequestIsValid(body).finally(async () => {
      this.isLoading = false
    })
    this.listIdCompanyError = numberCheck
  }

  @action
  async getConfirmWaterForm(params: any) {
    this.isLoading = true
    const result = await waterFormService.getConfirmWaterForm(params).finally(() => (this.isLoading = false))
    this.confirmMeterDetail = result
  }

  @action
  async getConfirmWaterForm4Tenant(params: any) {
    this.isLoading = true
    const result = await waterFormService
      .getConfirmWaterForm4Tenant(params)
      .finally(() => (this.isLoading = false))
    this.confirmMeterDetail = result
  }

  @action
  async getListRequestHistory(params: any) {
    this.isLoading = true
    const result = await waterFormService.getListRequestHistory(params).finally(() => (this.isLoading = false))
    this.listRequestHistory = result
  }

  @action
  async sendApproval(body: any) {
    this.isLoading = true
    await waterFormService.sendApproval(body).finally(async () => {
      this.isLoading = false
    })
  }
  @action
  async updateWaterForm(body: any) {
    this.isLoading = true
    await waterFormService.updateWaterForm(body).finally(async () => (this.isLoading = false))
  }
}

export default WaterFormStore
