import { warrantyEnd } from '../calendar.ts'
import type { Order } from '../model.ts'
import type { Issue } from './types.ts'

export function issuedTerms(order: Order, itemId: number) {
  for (const issue of order.issues) {
    const terms = issue.items.find(row => row.id === itemId)
    if (terms) return terms
  }
}

// Каждая выдача — отдельный факт. Ранее выданные строки сохраняют свои даты и условия.
export function issueOrder(order: Order, at: number, by: string): Issue {
  const items = order.items.filter(item => !issuedTerms(order, item.id)).map(({ id, name, months }) => ({
    id, name, months, until: months ? warrantyEnd(at, months) : null,
  }))
  return { at, by, items }
}

export function nextItemId(order: Order) {
  const issued = order.issues.flatMap(issue => issue.items.map(item => item.id))
  return 1 + Math.max(0, ...issued, ...order.items.map(item => item.id))
}
