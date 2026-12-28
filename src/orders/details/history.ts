import { exact } from '../deadline.ts'
import { money } from '../../shared/format.ts'
import type { Order } from '../model.ts'
import type { Activity, OrderDetailsData } from './types.ts'

export function initialDetails(created: number, manager: string, technician: string, acceptedBy = manager): OrderDetailsData {
  const activity: Activity[] = [
    { at: created, by: acceptedBy, text: 'Назначен менеджер · ' + manager },
    { at: created, by: acceptedBy, text: 'Создан заказ', status: 'Новый' },
  ]
  if (technician) activity.unshift({ at: created, by: acceptedBy, text: 'Назначен исполнитель · ' + technician })
  return {
    acceptedBy, items: [], payments: [], activity, diagnosis: '', closedAt: null, movement: null,
    sentAt: null, returnedAt: null, partOnly: false, masterDiagnosis: '', preliminary: null, finalCost: null,
    result: '', masterWarranty: '', masterComment: '',
  }
}

export function timeline(order: Order): Activity[] {
  const records: Activity[] = []
  for (const { at, by, from, to, reason } of order.history) {
    records.push({ at, by, text: 'Изменён срок · ' + exact(from) + ' → ' + exact(to) + (reason ? ' · ' + reason : '') })
  }
  if (order.advance) records.push({
    at: order.created, by: order.acceptedBy, kind: 'money',
    text: 'Предоплата · ' + money(order.advance) + ' BYN · ' + order.payment,
  })
  for (const p of order.payments) {
    records.push({ at: p.at, by: p.by, kind: 'money', text: 'Оплата заказа · ' + money(p.amount) + ' BYN · ' + p.method })
  }
  return [...records, ...order.activity].sort((a, b) => b.at - a.at)
}
