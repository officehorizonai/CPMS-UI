import { action, observable, makeObservable } from 'mobx'

import type { PagedResultDto } from '../../services/dto/pagedResultDto'
import elevatorCardService from '@services/elevatorCard/elevatorCardService'
import companyService from '@services/project/companyService'
import { ElevatorCardModel } from '@models/elevatorCard/ElevatorCardModel'

class ElevatorCardStore {
  @observable isLoading!: boolean
  @observable elevatorCards!: PagedResultDto<ElevatorCardModel>
  @observable editElevatorCard!: ElevatorCardModel
  @observable listCompany!: any[]

  constructor() {
    this.elevatorCards = { items: [], totalCount: 0 }
    this.editElevatorCard = new ElevatorCardModel()
    this.listCompany = []
    makeObservable(this)
  }

  @action
  initData() {
    this.editElevatorCard = new ElevatorCardModel()
  }

  @action
  async getAll(params: any) {
    this.isLoading = true
    const result = await elevatorCardService.getAll(params).finally(() => (this.isLoading = false))
    this.elevatorCards = result
  }

  @action
  async getAllByResident(params: any) {
    this.isLoading = true
    const result = await elevatorCardService.getAllByResident(params).finally(() => (this.isLoading = false))
    this.elevatorCards = result
  }

  @action
  async get(id: number) {
    this.isLoading = true
    const result = await elevatorCardService.get(id).finally(() => (this.isLoading = false))
    this.editElevatorCard = result || new ElevatorCardModel()
  }

  @action
  async create(body: any) {
    this.isLoading = true
    const result = await elevatorCardService.create(body).finally(() => (this.isLoading = false))
    if (result) this.editElevatorCard = result
  }

  @action
  async update(body: any) {
    this.isLoading = true
    const result = await elevatorCardService.update(body).finally(() => (this.isLoading = false))
    if (result) this.editElevatorCard = result
  }

  @action
  async updateStatus(id: number, status: number, note?: string) {
    this.isLoading = true
    await elevatorCardService.updateStatus(id, status, note).finally(() => (this.isLoading = false))
  }

  @action
  async delete(id: number) {
    this.isLoading = true
    await elevatorCardService.delete(id).finally(() => (this.isLoading = false))
  }

  @action
  async exportExcel(filters: any) {
    await elevatorCardService.exportExcel(filters)
  }

  @action
  async getListCompany() {
    this.listCompany = await elevatorCardService.getCompanyOptions()
  }

  // Công ty thuộc dự án đang chọn - dùng cho form tạo/chi tiết.
  @action
  async getListCompanyByProject() {
    const list = await companyService.getListByProject()
    this.listCompany = list.map((item) => ({ id: item.id, value: item.id, label: item.name || item.companyCode }))
  }
}

export default ElevatorCardStore
