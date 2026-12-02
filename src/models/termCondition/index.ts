export class TermConditionDetailModel {
  id?: number
  subject?: any
  content?: any
  constructor() {
    this.id = undefined
    this.subject = []
    this.content = []
  }

  public static assign(obj) {
    if (!obj) return undefined

    const newObj = Object.assign(new TermConditionDetailModel(), obj)
    newObj.subject = (obj.subject || []).reduce((result, item) => {
      result[item.languageName] = item.value
      return result
    }, {})
    newObj.content = (obj.content || []).reduce((result, item) => {
      result[item.languageName] = item.value
      return result
    }, {})
    return newObj
  }

  public static assigns(objs) {
    const results: any[] = []
    objs.forEach((item) => results.push(this.assign(item)))
    return results
  }
}
