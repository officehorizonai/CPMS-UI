import React from 'react'
import { MobXProviderContext } from 'mobx-react'
import OvertimeTicketStore from './ticketRequestStore/overtimeTicketStore'
import FileStore from './common/fileStore'
import SessionStore from './sessionStore'
import FeeTypeStore from './fee/feeTypeStore'

interface Stores {
  overtimeTicketStore: OvertimeTicketStore
  fileStore: FileStore
  sessionStore: SessionStore
  feeTypeStore: FeeTypeStore
  [key: string]: any
}

export const useStores = (): Stores => {
  return React.useContext(MobXProviderContext) as Stores
}
