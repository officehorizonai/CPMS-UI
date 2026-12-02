import { action, observable, makeObservable } from 'mobx'
import ipcService from '@services/project/ipcService'
import { IpcModel } from '@models/Project/IpcModel'

class IpcStore {
  @observable isLoading!: boolean
  @observable listData!: IpcModel[]
  @observable totalCount!: number
  @observable editData!: any
  @observable availableFeeDetails!: any[]
  @observable syncHistory: any[] = []

  constructor() {
    this.listData = []
    this.totalCount = 0
    this.editData = {}
    this.availableFeeDetails = []
    this.isLoading = false

    makeObservable(this)
  }

  @action
  async getAll(params: any) {
    this.isLoading = true
    try {
      const result = await ipcService.getAll(params)
      this.listData = result.items
      this.totalCount = result.totalCount
    } finally {
      this.isLoading = false
    }
  }
  @action
  async getDetail(params: any) {
    this.isLoading = true
    try {
      const result = await ipcService.getDetail(params)
      this.editData = result
    } finally {
      this.isLoading = false
    }
  }
  @action
  async CreateOrUpdate(body: any) {
    this.isLoading = true
    try {
      await ipcService.CreateOrUpdate(body)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async cancel(id: number, reasonCancel: string) {
    this.isLoading = true
    try {
      await ipcService.cancel(id, reasonCancel)
    } finally {
      this.isLoading = false
    }
  }
  @action
  async delete(id: number) {
    this.isLoading = true
    try {
      await ipcService.delete(id)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async syncCreateToSap(id: number) {
    this.isLoading = true
    try {
      await ipcService.syncCreateToSap(id)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async syncUpdateToSap(id: number) {
    this.isLoading = true
    try {
      await ipcService.syncUpdateToSap(id)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async syncCancelToSap(id: number) {
    this.isLoading = true
    try {
      await ipcService.syncCancelToSap(id)
    } finally {
      this.isLoading = false
    }
  }

  @action
  async getAvailableFeeDetailsForIpc(leaseAgreementId: number, packageId: number) {
    this.isLoading = true
    try {
      const items = await ipcService.getAvailableFeeDetailsForIpc(leaseAgreementId, packageId)
      this.availableFeeDetails = items
    } finally {
      this.isLoading = false
    }
  }

  @action
  clearFeeDetails() {
    this.availableFeeDetails = []
  }
  @action
  clearEditData() {
    this.editData = {}
  }
  @action
  async getSyncHistory(id: number) {
    this.syncHistory = await ipcService.getIpcSyncHistory(id)
  }
}

export default IpcStore
