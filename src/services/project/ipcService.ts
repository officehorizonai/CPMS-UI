import { IpcModel } from '@models/Project/IpcModel'
import http from '@services/httpService'

class IpcService {
  public async getAll(params: any): Promise<{ totalCount: number; items: IpcModel[] }> {
    const res = await http.get('/api/services/app/Ipc/GetAll', { params })
    return {
      totalCount: res.data?.result?.totalCount || 0,
      items: IpcModel.assigns(res.data?.result?.items || [])
    }
  }
  public async getDetail(params: any): Promise<any> {
    const res = await http.get('/api/services/app/Ipc/GetDetail', { params })
    return res.data?.result
  }
  public async CreateOrUpdate(body: any): Promise<IpcModel | undefined> {
    if (body?.id) {
      const res = await http.put('/api/services/app/Ipc/Update', body)
      return IpcModel.assign(res.data?.result)
    } else {
      const res = await http.post('/api/services/app/Ipc/Create', body)
      return IpcModel.assign(res.data?.result)
    }
  }
  public async syncCreateToSap(id: number): Promise<any> {
    const res = await http.post('/api/services/app/Ipc/SyncCreateToSap', undefined, { params: { id } })
    return res.data?.result
  }
  public async getModelUpdateSyncSap(id: number): Promise<any> {
    const res = await http.get('/api/services/app/Ipc/GetModelUpdateSyncSap', { params: { id } })
    return res.data?.result
  }

  public async syncUpdateToSap(id: number): Promise<any> {
    const res = await http.post('/api/services/app/Ipc/SyncUpdateToSap', undefined, { params: { id } })
    return res.data?.result
  }

  public async cancel(id: number, reasonCancel: string): Promise<IpcModel | undefined> {
    const res = await http.post('/api/services/app/Ipc/Cancel', { id, reasonCancel })
    return IpcModel.assign(res.data?.result)
  }

  public async getModelCancelSyncSap(id: number): Promise<any> {
    const res = await http.get('/api/services/app/Ipc/GetModelCancelSyncSap', { params: { id } })
    return res.data?.result
  }

  public async syncCancelToSap(id: number): Promise<any> {
    const res = await http.post('/api/services/app/Ipc/SyncCancelToSap', undefined, { params: { id } })
    return res.data?.result
  }
  public async delete(id: number): Promise<void> {
    await http.delete('/api/services/app/Ipc/Delete', { params: { id } })
  }
  public async getIpcSyncHistory(entityId: number): Promise<any[]> {
    const res = await http.get('api/services/app/IntegrationConfig/GetIpcSyncHistory', {
      params: { EntityId: entityId, SkipCount: 0, MaxResultCount: 50 }
    })
    return res.data?.result?.items || []
  }

  public async getAvailableFeeDetailsForIpc(leaseAgreementId: number, packageId: number): Promise<any> {
    const res = await http.get('/api/services/app/Ipc/GetAvailableFeeDetailsForIpc', {
      params: { LeaseAgreementId: leaseAgreementId, PackageId: packageId }
    })
    return res.data?.result?.items || []
  }
}

export default new IpcService()
