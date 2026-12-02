import type { PagedResultDto } from '../dto/pagedResultDto'
import http from '../httpService'
import { L, LNotification } from '@lib/abpUtility'
import { notifyError, notifySuccess } from '@lib/helper'
import unitService from '@services/project/unitService'
import reportExportService, { reportExportPaths } from '@services/reportExport/reportExportService'
import { ElevatorCardModel } from '@models/elevatorCard/ElevatorCardModel'

// Quản lý thẻ thang máy (R24). Tài liệu: docs/CPMS_DieuChinhTinhNang_2026-11-22_FE_API.md, mục 8.
const baseUrl = 'api/services/app/ElevatorCard'

// Không sửa object filters của màn hình; keyword được encode như các service danh sách khác
// (httpService chỉ tự encode khi keyword chứa '#').
const buildParams = (params: any = {}) => {
  const result = { ...params }
  if (result.keyword) {
    result.keyword = encodeURIComponent(result.keyword)
  }
  return result
}

const toOption = (id, label) => ({ id, value: id, label })

class ElevatorCardService {
  public async getAll(params: any): Promise<PagedResultDto<ElevatorCardModel>> {
    const res = await http.get(`${baseUrl}/GetAll`, { params: buildParams(params) })
    const { result } = res.data
    result.items = ElevatorCardModel.assigns(result.items)
    return result
  }

  // Phía khách thuê: BE tự lọc theo công ty của user.
  public async getAllByResident(params: any): Promise<PagedResultDto<ElevatorCardModel>> {
    const res = await http.get(`${baseUrl}/GetAllByResident`, { params: buildParams(params) })
    const { result } = res.data
    result.items = ElevatorCardModel.assigns(result.items)
    return result
  }

  public async get(id: number): Promise<ElevatorCardModel | undefined> {
    if (!id) {
      notifyError(L('ERROR'), L('ENTITY_NOT_FOUND'))
      return undefined
    }
    const res = await http.get(`${baseUrl}/Get`, { params: { id } })
    return ElevatorCardModel.assign(res.data.result)
  }

  public async create(body: any): Promise<ElevatorCardModel | undefined> {
    const res = await http.post(`${baseUrl}/Create`, body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return ElevatorCardModel.assign(res.data.result)
  }

  public async update(body: any): Promise<ElevatorCardModel | undefined> {
    const res = await http.put(`${baseUrl}/Update`, body)
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return ElevatorCardModel.assign(res.data.result)
  }

  public async updateStatus(id: number, status: number, note?: string) {
    const res = await http.put(`${baseUrl}/UpdateStatus`, null, { params: { id, status, note } })
    notifySuccess(LNotification('SUCCESS'), LNotification('SAVING_SUCCESSFULLY'))
    return res.data.result
  }

  // Xóa mềm
  public async delete(id: number) {
    const res = await http.delete(`${baseUrl}/Delete`, { params: { id } })
    notifySuccess(LNotification('SUCCESS'), LNotification('DELETE_SUCCESSFULLY'))
    return res.data
  }

  public async exportExcel(filters: any) {
    await reportExportService.export(reportExportPaths.elevatorCards, buildParams(filters), 'ElevatorCards')
  }

  // Công ty có HĐ thuê đang hiệu lực trong dự án (mục 9).
  public async getCompanyOptions(): Promise<any[]> {
    const res = await http.get('api/services/app/Company/GetList', {
      params: { onlyHasLeaseAgreementInProject: true }
    })
    return (res.data.result || []).map((item) => toOption(item.id, item.companyName || item.name || item.companyCode))
  }

  // Mặt bằng của dự án (Units/GetLists) - phía BQL.
  public async getUnitOptions(keyword?: string): Promise<any[]> {
    return unitService.filterAllOptions({ keyword, maxResultCount: 50 })
  }

  // Mặt bằng thuộc HĐ của khách thuê (Units/GetAllUnitByCurrentEmployee) - phía khách thuê.
  public async getUnitOptionsForResident(): Promise<any[]> {
    const companies = (await unitService.getListUnitByCurrentEmployee()) || []
    const options: any[] = []
    companies
      .flatMap((item: any) => item?.units || [])
      .forEach((unit: any) => {
        if (unit?.id && !options.some((option) => option.id === unit.id)) {
          options.push(toOption(unit.id, unit.fullUnitCode || unit.unitCode || unit.name))
        }
      })
    return options
  }
}

export default new ElevatorCardService()
