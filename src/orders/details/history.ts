import { exact } from '../deadline.ts'
import { date, money } from '../../shared/format.ts'
import type { Order } from '../model.ts'
import type { Activity, OrderDetailsData } from './types.ts'

export function initialDetails(created: number, manager: string, technician: string, acceptedBy = manager): OrderDetailsData {
  const activity: Activity[] = [
    { at: created, by: acceptedBy, text: 'Назначен менеджер · ' + manager },
    { at: created, by: acceptedBy, text: 'Создан заказ', status: 'Новый' },
  ]
  if (technician) activity.unshift({ at: created, by: acceptedBy, text: 'Назначен исполнитель · ' + technician })
  return {
    acceptedBy, items: [], payments: [], activity, pinnedCommentId: null, diagnosis: '', closedAt: null, movement: null,
    sentAt: null, returnedAt: null, partOnly: false, masterDiagnosis: '', agreedPrice: null, preliminary: null, finalCost: null,
    result: '', masterWarranty: '', masterComment: '',
  }
}

export function timeline(order: Order): Activity[] {
  const records: Activity[] = []
  for (const { at, by, from, to, reason } of order.history) {
    records.push({ at, by, kind: 'deadline', text: 'Изменён срок · ' + exact(from) + ' → ' + exact(to) + (reason ? ' · ' + reason : '') })
  }
  if (order.advance) records.push({
    at: order.created, by: order.acceptedBy, kind: 'payment',
    text: 'Предоплата · ' + money(order.advance) + ' BYN · ' + order.payment,
  })
  for (const p of order.payments) {
    records.push({ at: p.at, by: p.by, kind: 'payment', text: 'Оплата заказа · ' + money(p.amount) + ' BYN · ' + p.method })
  }
  return [...records, ...order.activity].sort((a, b) => b.at - a.at)
}

export const historyFilters = ['Все события', 'Комментарии', 'Статусы', 'Платежи', 'Вложения'] as const
export type HistoryFilter = typeof historyFilters[number]

function matchesFilter(event: Activity, filter: HistoryFilter) {
  switch (filter) {
    case 'Комментарии': return event.kind === 'comment'
    case 'Статусы': return !!event.status
    case 'Платежи': return event.kind === 'payment'
    case 'Вложения': return event.kind === 'file'
    case 'Все события': return true
  }
}

export function historyView(order: Order, filter: HistoryFilter) {
  let pinned: Activity | undefined
  const days = new Map<string, Activity[]>()
  for (const event of timeline(order)) {
    if (!matchesFilter(event, filter)) continue
    if (event.kind === 'comment' && event.commentId === order.pinnedCommentId) {
      pinned = event
      continue
    }
    const key = date(event.at)
    const group = days.get(key)
    if (group) group.push(event)
    else days.set(key, [event])
  }
  return { pinned, days: Array.from(days) }
}
