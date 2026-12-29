import { allBranches, type BranchFilter } from '../branches/branches.ts'
import { dateKey, phoneDigits } from '../shared/format.ts'
import { paymentRows } from '../orders/details/finance.ts'
import { closed, inProgress } from '../orders/query.ts'
import type { Order, Contact } from '../orders/model.ts'
import type { Snapshot } from './model.ts'

export function projectClients({ clients, orders }: Snapshot, branch: BranchFilter = allBranches) {
  const groups = new Map<number, Order[]>()
  for (const order of orders) {
    if (branch !== allBranches && order.branch !== branch) continue
    const list = groups.get(order.clientId) ?? []
    list.push(order)
    groups.set(order.clientId, list)
  }
  return clients.map(client => {
    const history = (groups.get(client.clientId) ?? []).sort((a,b) => b.created - a.created || b.id - a.id)
    const payments = history.flatMap(order => paymentRows(order).map(row => ({
      ...row, orderId: order.id, branch: order.branch,
    }))).sort((a,b) => b.at - a.at)
    const issued = history.filter(closed)
    return {
      ...client, history, payments, count: history.length, active: history.filter(inProgress).length,
      last: history[0]?.created ?? null, lastBranch: history[0]?.branch ?? '',
      paid: payments.reduce((sum, p) => sum + p.amount, 0),
      average: issued.length ? Math.round(issued.reduce((sum, o) => sum + o.total, 0) / issued.length) : null,
    }
  })
}
export type Profile = ReturnType<typeof projectClients>[number]

const fold = (s: string) => s.toLowerCase().replaceAll('ё', 'е').replace(/[\s()+.-]/g, '')
export function matchContact(client: Contact, query: string) {
  const term = fold(query)
  if (!term) return false
  if ([client.client, client.contact, client.email, client.unp].some(v => fold(v).includes(term))) return true
  if (!/^\d+$/.test(term)) return false
  // Маска добавляет +375 даже при поиске по последним цифрам.
  const digits = query.startsWith('+375') ? term.slice(3) : phoneDigits(query)
  return !!digits && [client.phone, client.extraPhone].some(v => phoneDigits(v).includes(digits))
}

export function duplicates(clients: Profile[], data: Contact, except?: number) {
  const numbers = [data.phone, data.extraPhone].map(phoneDigits).filter(v => /^375\d{9}$/.test(v))
  return clients.filter(c => c.clientId !== except && [c.phone,c.extraPhone].some(v => numbers.includes(phoneDigits(v))))
}

export function matchesClient(row: Profile, query: string) {
  if (!query.trim()) return true
  const term = fold(query.replace(/^[№#]/, ''))
  return !!term && (matchContact(row, query) || String(row.clientId).includes(term)
    || row.history.some(o => String(o.id).includes(term) || fold(o.serial).includes(term)
      || fold(o.brand + o.model).includes(term)))
}

export function warranties(order: Order, now: number) {
  const today = dateKey(now)
  return order.issues.flatMap(issue => issue.items).filter(item =>
    item.until && item.until.split('.').reverse().join('-') >= today)
}

export function coveredDevice(client: Profile, previousId: number | null, serial: string, now: number) {
  const device = client.history.find(o => o.id === previousId)?.deviceId
  return client.history.flatMap(o => {
    const sameSerial = !!serial.trim() && o.serial.trim().toLowerCase() === serial.trim().toLowerCase()
    const sameId = o.deviceId === device && (!serial.trim() || !o.serial || sameSerial)
    return sameId || sameSerial ? warranties(o, now) : []
  })
}
