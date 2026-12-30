import type { Origin, Edit, Snapshot, Client } from '../clients/model.ts'
import type { OrderCommand, OrderDetailsData } from './details/types.ts'
import { branches, type Branch } from '../branches/branches.ts'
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
  issue: string
  appearance: string
  accessories: string
  estimate: number | null
  notes: string
  message: string
  prints: (typeof documents[number])[]
  attachments: File[]
}

export const locations = [...branches, 'У мастера', 'У клиента'] as const
export type Location = typeof locations[number]

export interface Order extends Intake, OrderDetailsData {
  id: number
  clientId: number
  version?: number
  deviceId: number
  origin?: Origin
  intakeContact?: Contact
  created: number
  updated: number
  deadline: number
  history: { at: number; by: string; from: number; to: number; reason: string }[]
  status: Status
  total: number
  location: Location
  debt: number
  cost: number
  margin: number
}

export interface OrderSource {
  snapshot(): Snapshot
  subscribe(listener: () => void): () => void
  saveClient(edit: Edit, id?: number): Client
  list(): Promise<Order[]>
  create(data: Intake, request?: symbol): Promise<Order>
  apply(id: number, command: OrderCommand): Promise<Order>
  changeStatus(id: number, status: Status): Promise<Order>
}
