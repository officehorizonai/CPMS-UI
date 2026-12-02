export interface IMeterReadingModel {
  type: number | undefined
  unitId: number | undefined
  code: string
  numOfPopulation: number | undefined
}

export class MeterReadingModel implements IMeterReadingModel {
  type: number | undefined
  unitId: number | undefined
  code: string
  numOfPopulation: number | undefined

  constructor() {
    this.type = undefined
    this.unitId = undefined
    this.code = ''
    this.numOfPopulation = undefined
  }

  public static assign(obj) {
    if (!obj) return undefined

    return Object.assign(new MeterReadingModel(), obj)
  }
}

export interface IMeterReading {
  type: number
  unitId: number
  code: string
  numOfPopulation: number
}
