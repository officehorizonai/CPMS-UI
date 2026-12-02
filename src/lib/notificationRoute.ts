import { portalLayouts } from '@components/Layout/Router/router.config'
import { moduleIds } from '@lib/appconst'

// Route chi tiết theo Type (moduleId) trong data.properties.Type của thông báo.
const detailRouteByModule: Record<number, string> = {
  [moduleIds.ModuleIn]: portalLayouts.transportInOutDetail.path,
  [moduleIds.ModuleOut]: portalLayouts.transportInOutDetail.path,
  [moduleIds.Renovation]: portalLayouts.ticketRequestRenovationDetail.path,
  [moduleIds.OverTime]: portalLayouts.ticketRequestOvertimeDetail.path,
  [moduleIds.EventPlanning]: portalLayouts.ticketRequestEventDetail.path,
  [moduleIds.ConstructionList]: portalLayouts.ticketRequestConstructionDetail.path,
  [moduleIds.OvertimeParkingForm]: portalLayouts.ticketParkingOvertimeDetail.path,
  [moduleIds.ConfirmElectric]: portalLayouts.confirmMeterElectricOfficeDetail.path,
  [moduleIds.ConfirmWater]: portalLayouts.confirmMeterWaterOfficeDetail.path,
  [moduleIds.ConfirmVehicle]: portalLayouts.confirmQualityVehicleDetail.path,
  [moduleIds.TicketRequestCard]: portalLayouts.cardRequestFormDetail.path,
  [moduleIds.workOrder]: portalLayouts.communicationWorkOrderDetail.path
}

// Route danh sách dùng khi thông báo không có id phiếu
const listRouteByModule: Record<number, string> = {
  [moduleIds.ConfirmVehicle]: portalLayouts.confirmQualityVehicle.path
}

/**
 * Đường dẫn chi tiết phiếu dựa vào Type (moduleId) + entityId của thông báo.
 * Không dùng Url do BE gửi. Trả về undefined nếu loại thông báo không có màn chi tiết.
 */
export function getNotificationRoute(userNotification: any): string | undefined {
  const notification = userNotification?.notification
  const properties = notification?.data?.properties
  const moduleId = Number(properties?.Type ?? userNotification?.moduleId)
  if (!moduleId) return undefined

  const entityId = notification?.entityId ?? properties?.Id ?? userNotification?.parentId
  const detailPath = detailRouteByModule[moduleId]
  if (detailPath && entityId !== undefined && entityId !== null && entityId !== '') {
    return detailPath.replace(':id', String(entityId))
  }
  return listRouteByModule[moduleId]
}
