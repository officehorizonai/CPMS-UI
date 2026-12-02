

export class IpcModel {
  id: number
  projectId?: number
  companyId?: number
  packageId?: number
  leaseAgreementId?: number
  ipcNumber?: string
  sapIpcNumber?: string
  customerReference?: string
  customerRefDate?: string
  description?: string
  formHeader?: string
  permanentAddress?: string
  billingInformation?: string
  billingDate?: string
  syncStatus?: number
  totalAmount?: number
  totalVatAmount?: number
  totalAmountIncludeVat?: number
  errorMessage?: string
  sapSyncedTime?: string
  syncAttempt?: number
  isActive?: boolean
  reasonCancel?: string
  creationTime?: string
  creatorUserId?: number
  lastModificationTime?: string
  lastModifierUserId?: number
  details?: IpcDetailModel[]

  constructor() {
    this.id = 0
  }

  public static assign(obj: any): IpcModel | undefined {
    if (!obj) return undefined
    const newModel = Object.assign(new IpcModel(), obj)
    if (obj.details && Array.isArray(obj.details)) {
      newModel.details = IpcDetailModel.assigns(obj.details)
    }
    return newModel
  }

  public static assigns(objs: any[]): IpcModel[] {
    const results: IpcModel[] = []
    if (objs && Array.isArray(objs)) {
      objs.forEach((item) => {
        const assigned = this.assign(item)
        if (assigned) results.push(assigned)
      })
    }
    return results
  }
}

class IpcDetailModel {
  id: number
  ipcDocumentId?: number
  feeDetailId?: number
  feeGenerateId?: number
  feeGenerateFeeDetailId?: number
  feeGenerateFeeDetailLogId?: number
  packageId?: number
  companyId?: number
  unitId?: number
  feeTypeId?: number
  feeTypeDetailId?: number
  leaseAgreementId?: number
  leaseAgreementScheduleId?: number
  fromDate?: string
  toDate?: string
  dueDate?: string
  fromIndex?: number
  toIndex?: number
  totalUsed?: number
  unitPrice?: number
  amount?: number
  vatPercentage?: number
  vatAmount?: number
  totalAmountIncludeVat?: number
  debitAmount?: number
  sapItemNo?: string
  sapMaterialCode?: string
  sapConditionType?: string
  sapWbsElement?: string
  sapTaxClassification?: string
  itemDescription?: string
  description?: string
  materialSalesText?: string
  billingInformation?: string
  reasonForRejection?: string
  isActive?: boolean

  constructor() {
    this.id = 0
  }

  public static assign(obj: any): IpcDetailModel | undefined {
    if (!obj) return undefined
    return Object.assign(new IpcDetailModel(), obj)
  }

  public static assigns(objs: any[]): IpcDetailModel[] {
    const results: IpcDetailModel[] = []
    if (objs && Array.isArray(objs)) {
      objs.forEach((item) => {
        const assigned = this.assign(item)
        if (assigned) results.push(assigned)
      })
    }
    return results
  }
}
