import type { Branch } from '../branches/branches.ts'
import type { Contact, Order } from '../orders/model.ts'
import { contactOf } from '../orders/demo/clients.ts'
import { currentUser } from '../app/user.ts'
import { validateContact } from '../orders/intake/validation.ts'

// Внешние ключи необязательны. Телефон не является ключом ни при импорте, ни при ручном вводе.
export interface Origin {
  source?: string
  clientKey?: string
  orderKey?: string
  createdAt?: number
  updatedAt?: number
  batch?: string
}
export interface Client extends Contact {
  version?: number
  clientId: number
  created: number
  updated: number
  origin?: Origin
  warning?: { active: boolean; note: string; at: number; by: string }
}
export interface Access { clients: boolean; orders: readonly Branch[] }
export type Snapshot = { clients: Client[]; orders: Order[] }
export type Edit = { contact: Contact; flagged: boolean; note: string }

export function revise(id: number, edit: Edit, now: number, current?: Client): Client {
  if (Object.keys(validateContact(edit.contact)).length) throw new Error('Проверьте контакты')
  const contact = contactOf(edit.contact)
  contact.client = contact.client.trim()
  if (contact.clientType === 'Физическое лицо') {
    Object.assign(contact, { unp: '', contact: '', legalAddress: '', requisites: '' })
  }
  const note = edit.flagged ? edit.note.trim() : ''
  let warning = current?.warning
  if (!!warning?.active !== edit.flagged || (warning?.note ?? '') !== note) {
    warning = { active: edit.flagged, note, at: now, by: currentUser }
  }
  return { ...current, ...contact, clientId: id, created: current?.created ?? now, updated: now, warning }
}
