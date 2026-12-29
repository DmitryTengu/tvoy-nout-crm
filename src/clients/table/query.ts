import { dateKey } from '../../shared/format.ts'
import { matchesClient, type Profile } from '../history.ts'
import type { TableColumn } from '../../shared/TableHead.tsx'

export const fields = {
  client: ['Клиент', 238], phone: ['Основной телефон', 165], clientType: ['Тип клиента', 148],
  count: ['Заказов', 93], active: ['Активных', 102], last: ['Последнее обращение', 193], comment: ['Комментарий', 240],
  clientId: ['Номер клиента', 147], extraPhone: ['Дополнительный телефон', 213], email: ['Электронная почта', 234],
  referral: ['Откуда узнал', 180], address: ['Адрес', 216], paid: ['Всего оплачено, BYN', 195],
  average: ['Средний чек, BYN', 175], lastBranch: ['Последний филиал', 180],
  created: ['Дата создания', 150], updated: ['Дата обновления', 166],
} satisfies Partial<Record<keyof Profile, [string, number]>>
export type Key = keyof typeof fields
export const keys = Object.keys(fields) as Key[]
export const minWidth = (key: Key) => key === 'client' ? 160 : 82
export const defaults = keys.map((key,i) => ({ key, width: fields[key][1], visible: i < 7 }))
export type Column = TableColumn<Key>
export type Sort = { key: Key; ascending: boolean }
export const defaultSort: Sort = { key: 'last', ascending: false }
export function readSort(value: unknown): Sort {
  if (value && typeof value === 'object' && 'key' in value && 'ascending' in value && typeof value.ascending === 'boolean') {
    const key = keys.find(k => k === value.key)
    if (key) return { key, ascending: value.ascending }
  }
  return defaultSort
}
export function readColumns(value: unknown): Column[] {
  if (!Array.isArray(value) || value.length !== keys.length || value[0]?.key !== 'client' || !value[0]?.visible) return defaults
  const rest = new Set(keys)
  const columns: Column[] = []
  for (const c of value) {
    if (!c || !rest.delete(c.key) || typeof c.visible !== 'boolean' || !Number.isInteger(c.width)
      || c.width < minWidth(c.key) || c.width > 480) return defaults
    columns.push({ key: c.key, visible: c.visible, width: c.width })
  }
  return columns
}

export const tabs = ['Все клиенты','Повторные','С активными заказами'] as const
export type Tab = typeof tabs[number]
export const inTab = (row: Profile, tab: Tab) => tab === tabs[0] || (tab === tabs[1] ? row.count >= 2 : row.active > 0)

export const empty = { type: '', active: '', warning: '', referral: '', from: '', to: '', lastFrom: '', lastTo: '', min: '', max: '' }
export type Filters = typeof empty
function within(date: number | null, from: string, to: string) {
  if (!from && !to) return true
  return date !== null && (!from || dateKey(date) >= from) && (!to || dateKey(date) <= to)
}
export function filter(row: Profile, f: Filters, query: string) {
  return (!f.type || row.clientType === f.type) && (!f.referral || row.referral === f.referral)
    && (!f.active || (row.active > 0) === (f.active === 'Да'))
    && (!f.warning || !!row.warning?.active === (f.warning === 'Да'))
    && (!f.min || row.count >= Number(f.min)) && (!f.max || row.count <= Number(f.max))
    && within(row.created, f.from, f.to) && within(row.last, f.lastFrom, f.lastTo) && matchesClient(row, query)
}
const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' })
export function sortRows(rows: Profile[], sort: Sort) {
  return rows.toSorted((a,b) => {
    const x = a[sort.key], y = b[sort.key]
    if (x === null || y === null) return Number(x === null) - Number(y === null) || b.clientId - a.clientId
    const delta = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y))
    return (sort.ascending ? delta : -delta) || b.clientId - a.clientId
  })
}
