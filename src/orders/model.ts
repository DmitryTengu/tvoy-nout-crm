import type { OrderCommand, OrderDetailsData } from './details/types.ts'
import type { Branch } from '../branches/branches.ts'
import type { clientTypes, documents, orderTypes, paymentMethods } from './demo/catalogs.ts'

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

export interface Contact {
  clientType: typeof clientTypes[number]
  client: string
  phone: string
  extraPhone: string
  email: string
  referral: string
  address: string
  comment: string
  unp: string
  contact: string
  legalAddress: string
  requisites: string
}

export interface Equipment {
  device: string
  serial: string
  brand: string
  model: string
}

export interface Intake extends Contact, Equipment {
  clientId: number | null
  previousId: number | null
  kind: typeof orderTypes[number]
  originalId: number | null
  branch: Branch
  advance: number
  payment: typeof paymentMethods[number] | ''
  manager: string
  technician: string
  customDeadline: number | null
  reason: string
  issue: string
  appearance: string
  accessories: string
  estimate: number | null
  notes: string
  message: string
  repair: Repair
  master: string
  task: string
  transfer: string
  prints: (typeof documents[number])[]
  attachments: File[]
}

export interface Order extends Intake, OrderDetailsData {
  id: number
  clientId: number
  deviceId: number
  created: number
  updated: number
  deadline: number
  history: { at: number; by: string; from: number; to: number; reason: string }[]
  status: Status
  total: number
  location: string
  withMaster: boolean
  debt: number
  cost: number
  margin: number
}

export interface OrderSource {
  list(): Promise<Order[]>
  create(data: Intake, request?: symbol): Promise<Order>
  apply(id: number, command: OrderCommand): Promise<Order>
  changeStatus(id: number, status: Status): Promise<Order>
}
