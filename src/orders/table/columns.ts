import type { TableColumn } from '../../shared/TableHead.tsx'
import type { Order } from '../model.ts'

export const fields = {
  id: ['Заказ', 111],
  updated: ['Обновлён', 115],
  status: ['Статус', 224],
  client: ['Клиент', 167],
  deadline: ['Срок', 127],
  manager: ['Менеджер', 139],
  technician: ['Исполнитель', 146],
  total: ['Итого, BYN', 122],
  issue: ['Причина обращения', 235],
  appearance: ['Внешний вид', 190],
  device: ['Тип устройства', 157],
  serial: ['IMEI / SN', 168],
  brand: ['Бренд', 125],
  model: ['Модель', 165],
  accessories: ['Комплектация', 178],
  branch: ['Филиал', 149],
  location: ['Местонахождение', 264],
  master: ['Внешний мастер', 160],
  debt: ['Задолженность', 155],
  cost: ['Себестоимость', 148],
  margin: ['Маржа', 120],
} satisfies Partial<Record<keyof Order, [string, number]>>

export type Field = keyof typeof fields
export type Column = TableColumn<Field>
export interface Sort { key: Field; ascending: boolean }

export const keys = Object.keys(fields) as Field[]
export const isMoney = (key: Field) => ['total', 'debt', 'cost', 'margin'].includes(key)
export const minWidth = (key: Field) => key === 'id' ? 106 : key === 'status' ? 135 : 88
export const maxWidth = 480
export const defaults: Column[] = keys.map((key, index) => ({
  key, width: fields[key][1], visible: index < 16,
}))
export const defaultSort: Sort = { key: 'id', ascending: false }
export const pageSizes = [10, 20, 50, 100]

// Восстанавливаем только разрешённые поля, без произвольного содержимого из хранилища.
export function readColumns(value: unknown): Column[] {
  if (!Array.isArray(value)) return defaults
  // В v0.3.1 сохранялся ещё и тип ремонта. Остальные настройки оставляем на своих местах.
  const columns = value.filter(item => item?.key !== 'repair')
  if (columns.length !== keys.length) return defaults
  const result: Column[] = []
  const remaining = new Set(keys)
  for (const item of columns) {
    if (!item || !remaining.delete(item.key) || typeof item.visible !== 'boolean'
      || !Number.isInteger(item.width) || item.width < minWidth(item.key) || item.width > maxWidth) return defaults
    result.push({ key: item.key, width: item.width, visible: item.visible })
  }
  return result[0].key === 'id' && result[0].visible ? result : defaults
}

export function readSort(value: unknown): Sort {
  if (value && typeof value === 'object' && 'key' in value && 'ascending' in value
    && typeof value.ascending === 'boolean') {
    const key = keys.find(k => k === value.key)
    if (key) return { key, ascending: value.ascending }
  }
  return defaultSort
}
