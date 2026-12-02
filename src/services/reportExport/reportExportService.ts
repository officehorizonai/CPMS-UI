import dayjs from 'dayjs'
import http from '../httpService'
import { downloadFile } from '@lib/helperFile'

// Xuất Excel theo bộ lọc của API danh sách tương ứng (BE không phân trang, xuất toàn bộ kết quả).
// Tài liệu: docs/CPMS_DieuChinhTinhNang_2026-11-22_FE_API.md, mục 3.
export const reportExportPaths = {
  employees: 'api/ReportExport/Employees',
  contracts: 'api/ReportExport/Contracts',
  feedbacks: 'api/ReportExport/Feedbacks',
  inOutForms: 'api/ReportExport/InOutForms',
  renovationForms: 'api/ReportExport/RenovationForms',
  constructionListForms: 'api/ReportExport/ConstructionListForms',
  eventPlanningForms: 'api/ReportExport/EventPlanningForms',
  overTimeForms: 'api/ReportExport/OverTimeForms',
  cardRequestForms: 'api/ReportExport/CardRequestForms',
  vehicleRegistrationForms: 'api/ReportExport/VehicleRegistrationForms',
  electricForms: 'api/ReportExport/ElectricForms',
  waterForms: 'api/ReportExport/WaterForms',
  elevatorCards: 'api/ReportExport/ElevatorCards'
}

// Lấy tên file từ header Content-Disposition (ưu tiên filename* theo RFC 5987).
const getFileName = (headers: any, fallback: string) => {
  const disposition: string = headers?.['content-disposition'] || headers?.['Content-Disposition'] || ''
  const utf8Match = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^"|"$/g, ''))
    } catch {
      // bỏ qua, dùng filename thường
    }
  }
  const match = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition)
  return match?.[1]?.trim() || fallback
}

// Bỏ các field rỗng và tham số phân trang để BE xuất toàn bộ kết quả theo bộ lọc.
const cleanParams = (params: any = {}) => {
  const result: any = {}
  Object.keys(params).forEach((key) => {
    const value = params[key]
    if (['skipCount', 'maxResultCount'].includes(key)) return
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value) && value.length === 0) return
    result[key] = dayjs.isDayjs(value) ? value.toJSON() : value
  })
  return result
}

class ReportExportService {
  public async export(path: string, params: any = {}, fallbackName = 'Export') {
    const res = await http.get(path, {
      params: cleanParams(params),
      responseType: 'blob'
    })
    const fileName = getFileName(res.headers, `${fallbackName}_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`)
    downloadFile(res.data, fileName)
  }
}

export default new ReportExportService()
