import { LOrDefault } from '@lib/abpUtility'

// Trạng thái thẻ thang máy (R24). Tài liệu: docs/CPMS_DieuChinhTinhNang_2026-11-22_FE_API.md, mục 8.
export const elevatorCardStatus = {
  InUse: 1,
  Locked: 2,
  Lost: 3,
  Cancelled: 4
}

export const listElevatorCardStatus = [
  {
    id: elevatorCardStatus.InUse,
    value: elevatorCardStatus.InUse,
    color: 'green',
    get label() {
      return LOrDefault('ELEVATOR_CARD_STATUS_IN_USE', 'Đang sử dụng')
    }
  },
  {
    id: elevatorCardStatus.Locked,
    value: elevatorCardStatus.Locked,
    color: 'orange',
    get label() {
      return LOrDefault('ELEVATOR_CARD_STATUS_LOCKED', 'Tạm khóa')
    }
  },
  {
    id: elevatorCardStatus.Lost,
    value: elevatorCardStatus.Lost,
    color: 'red',
    get label() {
      return LOrDefault('ELEVATOR_CARD_STATUS_LOST', 'Báo mất')
    }
  },
  {
    id: elevatorCardStatus.Cancelled,
    value: elevatorCardStatus.Cancelled,
    color: 'default',
    get label() {
      return LOrDefault('ELEVATOR_CARD_STATUS_CANCELLED', 'Đã hủy')
    }
  }
]

export const getElevatorCardStatus = (status?: number) => listElevatorCardStatus.find((item) => item.value === status)

export class ElevatorCardModel {
  id: number
  companyId?: number
  companyName?: string
  companyCode?: string
  unitId?: number
  unitCode?: string
  cardNumber: string
  holderName?: string
  holderPhone?: string
  allowedFloors?: string
  issueDate?: string
  expiredDate?: string
  status: number
  statusName?: string
  cardRequestFormId?: number
  note?: string
  creatorName?: string
  creationTime?: string
  lastModificationTime?: string

  constructor() {
    this.id = 0
    this.cardNumber = ''
    this.status = elevatorCardStatus.InUse
  }

  public static assign(obj) {
    if (!obj) return undefined
    return Object.assign(new ElevatorCardModel(), obj)
  }

  public static assigns(objs) {
    return (objs || []).map((item) => this.assign(item))
  }
}
