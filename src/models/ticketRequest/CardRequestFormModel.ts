import dayjs from 'dayjs'

export class RowCardRequestFormModel {
  public static assign(obj) {
    if (!obj) return undefined

    const newObj = Object.assign(new RowCardRequestFormModel(), obj)

    return newObj
  }

  public static assigns(objs) {
    const results: any[] = []
    ;(objs || []).forEach((item) => results.push(this.assign(item)))
    return results
  }
}

export class CardRequestFormModel {
  id: number
  cardKind?: number
  actionType?: number
  startDate?: string
  endDate?: string
  content?: string

  constructor() {
    this.id = 0
  }

  public static assign(obj) {
    if (!obj) return undefined

    const newObj = Object.assign(new CardRequestFormModel(), obj)
    newObj.startDate = obj.startDate ? dayjs(obj.startDate) : null
    newObj.endDate = obj.endDate ? dayjs(obj.endDate) : null

    return newObj
  }
}
