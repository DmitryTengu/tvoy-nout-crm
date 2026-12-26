import type { Branch } from '../branches/branches.ts'

export const statusColors = {
  'Новый': 'sky',
  'Диагностика': 'yellow',
  'Ожидает согласования': 'orange',
  'Согласован': 'mint',
  'В ремонте': 'blue',
  'Ожидает запчасть': 'purple',
  'Проверка': 'teal',
  'Готов к выдаче': 'green',
  'Выдан': 'gray',
  'Отказ от ремонта': 'red',
  'Без ремонта': 'gray',
} as const

export type Status = keyof typeof statusColors
export const statuses = Object.keys(statusColors) as Status[]
export const repairs = ['Не определён', 'Модульный', 'Компонентный'] as const
export type Repair = typeof repairs[number]

export interface Intake {
  branch: Branch
  client: string
  phone: string
  device: string
  brand: string
  model: string
  issue: string
  repair: Repair
}

export interface Order extends Intake {
  id: number
  created: number
  updated: number
  deadline: number
  status: Status
  manager: string
  technician: string
  total: number
  appearance: string
  serial: string
  accessories: string
  location: string
  withMaster: boolean
  master: string
  debt: number
  cost: number
  margin: number
}

export interface OrderSource {
  list(): Promise<Order[]>
  create(data: Intake): Promise<Order>
  changeStatus(id: number, status: Status): Promise<Order>
}
