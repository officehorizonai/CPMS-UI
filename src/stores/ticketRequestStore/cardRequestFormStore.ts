import { action, observable, makeObservable } from 'mobx'

import type { PagedResultDto } from '../../services/dto/pagedResultDto'
import fileService from '../../services/common/fileService'
import AppConsts, { moduleFile } from '@lib/appconst'
import { RequestHistoryModel } from '@models/ticketRequest/TicketRequestModel'
import cardRequestFormService from '@services/ticketRequest/cardRequestFormService'

const { ticketRequestStatusEnum } = AppConsts

class CardRequestFormStore {
  @observable isLoading!: boolean
  @observable cardRequestsForm!: PagedResultDto<any>
  @observable editCardRequestForm!: any
  @observable listRequestHistory!: RequestHistoryModel[]

  constructor() {
    this.cardRequestsForm = { items: [], totalCount: 0 }
    this.editCardRequestForm = {}
    makeObservable(this)
  }

  @action
  async initData(cardKind?) {
    this.editCardRequestForm = { id: 0, statusId: ticketRequestStatusEnum.Draft, cardKind }
  }

  @action
  async create(body: any, files) {
    this.isLoading = true
    this.editCardRequestForm = await cardRequestFormService.create(body).finally(async () => {
      this.isLoading = !!(files && files.length)
    })
    const { uniqueId } = this.editCardRequestForm
    if (files && files.length && uniqueId) {
      await fileService.upload(moduleFile.cardRequestFormDocument, uniqueId, files).finally(() => {
        this.isLoading = false
      })
    }
  }

  @action
  async update(body: any, files) {
    this.isLoading = true
    await cardRequestFormService.update(body).finally(async () => {
      const { uniqueId } = this.editCardRequestForm
      this.isLoading = !!(files && files.length && uniqueId)
      if (files && files.length && uniqueId) {
        await fileService.upload(moduleFile.cardRequestFormDocument, uniqueId, files).finally(() => {
          this.isLoading = false
        })
      }
    })
  }

  @action
  async sendApproval(body: any) {
    this.isLoading = true
    this.editCardRequestForm = await cardRequestFormService.sendApproval(body).finally(async () => {
      this.isLoading = false
    })
  }

  @action
  async get4Staff(id: number) {
    const result = await cardRequestFormService.get4Staff(id)
    this.editCardRequestForm = result
  }

  @action
  async get4Resident(id: number) {
    const result = await cardRequestFormService.get4Resident(id)
    this.editCardRequestForm = result
  }

  @action
  async getAll4Staff(params: any) {
    this.isLoading = true
    const result = await cardRequestFormService.getAll4Staff(params).finally(() => (this.isLoading = false))
    this.cardRequestsForm = result
  }

  @action
  async getAll4User(params: any) {
    this.isLoading = true
    const result = await cardRequestFormService.getAll4User(params).finally(() => (this.isLoading = false))
    this.cardRequestsForm = result
  }

  @action
  async getListRequestHistory(params: any) {
    this.isLoading = true
    const result = await cardRequestFormService.getListRequestHistory(params).finally(() => (this.isLoading = false))
    this.listRequestHistory = result
  }

  @action
  async deleteTicketRequest(id: number) {
    this.isLoading = true
    await cardRequestFormService.delete(id).finally(() => (this.isLoading = false))
  }
}

export default CardRequestFormStore
