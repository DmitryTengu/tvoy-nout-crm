import type { Branch } from '../../branches/branches.ts'
import type { Contact, Equipment, Intake, Repair, Status } from '../model.ts'

export interface Item {
  id: number
  type: 'Работа' | 'Товар'
  name: string
  employee: string
  quantity: number
  months: number
  price: number
  discount: number
  unitCost: number
}
export interface Payment {
  amount: number
  method: Exclude<Intake['payment'], ''>
  at: number
  by: string
}

export const moves = ['Передано курьеру', 'Получено мастером', 'Возвращается от мастера', 'Получено в сервисе'] as const
export type Move = typeof moves[number]

export interface ComponentData {
  sentAt: number | null
  returnedAt: number | null
  partOnly: boolean
  masterDiagnosis: string
  agreedPrice: number | null
  preliminary: number | null
  finalCost: number | null
  result: string
  masterWarranty: string
  masterComment: string
}
export type EventDetails =
  | { kind: 'comment'; commentId: number }
  | { kind: 'file'; files: File[] }
  | { kind: 'move'; step?: Move }
  | { kind?: 'item' | 'money' | 'payment' | 'deadline' }

export type Activity = EventDetails & {
  at: number
  by: string
  text: string
  status?: Status
}
export interface OrderDetailsData extends ComponentData {
  acceptedBy: string
  items: Item[]
  payments: Payment[]
  activity: Activity[]
  pinnedCommentId: number | null
  diagnosis: string
  closedAt: number | null
  movement: Move | null
}

type Device = Equipment & Pick<Intake, 'issue' | 'appearance' | 'accessories' | 'estimate' | 'notes' | 'message'> & {
  diagnosis: string
}
type Additional = Pick<Intake, 'kind' | 'manager' | 'technician'> & {
  branch: Branch; repair: Repair; deadline: number; location: string
}
export type ComponentEdit = ComponentData & Pick<Intake, 'master' | 'task' | 'transfer'>
export type OrderCommand =
  | { type: 'status'; status: Status }
  | { type: 'comment'; text: string }
  | { type: 'pin'; commentId: number | null }
  | { type: 'files'; files: File[] }
  | { type: 'item'; item: Item }
  | { type: 'remove'; id: number }
  | { type: 'pay'; amount: number; method: Payment['method'] }
  | { type: 'move'; step: Move }
  | { type: 'component'; data: ComponentEdit }
  | { type: 'contact'; data: Contact }
  | { type: 'device'; data: Device }
  | { type: 'additional'; data: Additional }

export type Dispatch = (command: OrderCommand) => Promise<boolean>
