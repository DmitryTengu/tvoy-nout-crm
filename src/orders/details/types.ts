import type { Branch } from '../../branches/branches.ts'
import type { Contact, Equipment, Intake, Location, Status } from '../model.ts'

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

export type MasterTerms = { master: string | null; masterCost: number | null }

export interface Issue {
  at: number
  by: string
  // Неизменные условия только для впервые выданных строк.
  items: { id: number; name: string; months: number; until: string | null }[]
}

export type EventDetails =
  | { kind: 'comment'; commentId: number }
  | { kind: 'file'; files: File[] }
  | { kind: 'master'; before: MasterTerms; after: MasterTerms }
  | { kind: 'reopen'; from: 'Выдан'; status: Status; reason: string }
  | { kind: 'move' }
  | { kind?: 'item' | 'money' | 'payment' | 'deadline' }

export type Activity = EventDetails & {
  at: number
  by: string
  text: string
  status?: Status
}
export interface OrderDetailsData extends MasterTerms {
  acceptedBy: string
  items: Item[]
  payments: Payment[]
  activity: Activity[]
  pinnedCommentId: number | null
  diagnosis: string
  closedAt: number | null
  issues: Issue[]
}

type Device = Equipment & Pick<Intake, 'issue' | 'appearance' | 'accessories' | 'estimate' | 'notes' | 'message'> & {
  diagnosis: string
}
export type Additional = Pick<Intake, 'kind' | 'manager' | 'technician'> & MasterTerms & {
  branch: Branch; deadline: number; location: Location; reason?: string
}

export type OrderCommand =
  | { type: 'status'; status: Status }
  | { type: 'comment'; text: string }
  | { type: 'pin'; commentId: number | null }
  | { type: 'files'; files: File[] }
  | { type: 'item'; item: Item }
  | { type: 'remove'; id: number }
  | { type: 'pay'; amount: number; method: Payment['method'] }
  | { type: 'reopen'; status: Status; reason?: string }
  | { type: 'contact'; data: Contact }
  | { type: 'device'; data: Device }
  | { type: 'additional'; data: Additional }

export type Dispatch = (command: OrderCommand) => Promise<boolean>
