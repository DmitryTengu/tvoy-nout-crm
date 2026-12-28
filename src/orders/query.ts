import { allBranches, type BranchFilter } from '../branches/branches.ts'
import { dateKey, phoneDigits } from '../shared/format.ts'
import type { Order, Repair, Status } from './model.ts'
import type { Sort } from './table/columns.ts'

export const tabs = ['Все заказы', 'В работе', 'У мастера', 'Ожидают запчасти', 'Готовы к выдаче', 'Просрочены', 'Закрытые'] as const
export type Tab = typeof tabs[number]
export interface Filters {
  status: Status | ''
  repair: Repair | ''
  from: string
  to: string
}
export const emptyFilters: Filters = { status: '', repair: '', from: '', to: '' }
const fold = (text: string) => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()

export function matches(order: Order, search: string) {
  const term = fold(search)
  if (!term) return true
  if (/^[#№]/.test(term)) return String(order.id).includes(term.slice(1).trim())
  if ([String(order.id), order.client, order.brand + ' ' + order.model, order.serial]
    .some(field => fold(field).includes(term))) return true
  if (!/^[\d ()+.-]+$/.test(term)) return false
  const digits = phoneDigits(term)
  return digits.length > 0 && phoneDigits(order.phone).includes(digits)
}

export function filterOrders(orders: Order[], branch: BranchFilter, filters: Filters, search: string) {
  return orders.filter(order => {
    if (branch !== allBranches && order.branch !== branch) return false
    if (filters.status && order.status !== filters.status) return false
    if (filters.repair && order.repair !== filters.repair) return false
    if (filters.from && dateKey(order.created) < filters.from) return false
    if (filters.to && dateKey(order.created) > filters.to) return false
    return matches(order, search)
  })
}

export const closed = (order: Order) => order.status === 'Выдан'
export const inProgress = (order: Order) =>
  !closed(order) && !['Готов к выдаче', 'Без ремонта', 'Отказ от ремонта'].includes(order.status)
export const overdue = (order: Order, now: number) => inProgress(order) && order.deadline < now

export function inTab(order: Order, tab: Tab, now: number) {
  switch (tab) {
    case 'В работе': return inProgress(order)
    case 'У мастера': return order.withMaster
    case 'Ожидают запчасти': return order.status === 'Ожидает запчасть'
    case 'Готовы к выдаче': return order.status === 'Готов к выдаче'
    case 'Просрочены': return overdue(order, now)
    case 'Закрытые': return closed(order)
    case 'Все заказы': return true
  }
}

const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' })
export function sortOrders(orders: Order[], { key, ascending }: Sort) {
  return orders.toSorted((a, b) => {
    const left = a[key]
    const right = b[key]
    const result = typeof left === 'number' && typeof right === 'number'
      ? left - right : collator.compare(String(left), String(right))
    return (ascending ? result : -result) || b.id - a.id
  })
}
