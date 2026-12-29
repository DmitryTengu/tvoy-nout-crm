import type { BranchFilter } from '../branches/branches.ts'
import type { Order } from '../orders/model.ts'
import { contactOf, deviceOf, emptyContact, emptyDevice } from '../orders/demo/clients.ts'
import { initialDraft, type Draft } from '../orders/intake/validation.ts'
import type { Client } from './model.ts'

export function selection(client: Client, previous?: Order) {
  if (previous && client.clientId !== previous.clientId) throw new Error('Проверьте клиента устройства')
  return { ...contactOf(client), clientId: client.clientId, originalId: null, previousId: null,
    ...(previous && deviceOf(previous)) }
}

export function startDraft(branch: BranchFilter, client?: Client, previous?: Order): Draft {
  return { ...initialDraft(branch), ...(client && selection(client, previous)) }
}

export function clearSelection(data: Draft, previous?: Order, manual = emptyDevice): Partial<Draft> {
  const patch: Partial<Draft> = { ...emptyContact, clientId: null, originalId: null, previousId: null }
  if (previous) {
    for (const key of ['device','brand','model','serial'] as const) {
      if (data[key] === previous[key]) patch[key] = manual[key]
    }
  }
  return patch
}
