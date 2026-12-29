import type { Order } from '../model.ts'
import { paymentMethods } from '../demo/catalogs.ts'
import type { Item, Payment } from './types.ts'

export function amount(value: number) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Проверьте сумму в BYN')
  return value
}

export function lineTotal(item: Item) {
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 9999) {
    throw new Error('Количество должно быть целым числом от 1 до 9999')
  }
  if (!Number.isInteger(item.months) || item.months < 0 || item.months > 120) {
    throw new Error('Гарантия должна составлять от 0 до 120 месяцев')
  }
  const gross = amount(amount(item.price) * item.quantity)
  if (amount(item.discount) > gross) throw new Error('Скидка превышает стоимость позиции')
  return gross - item.discount
}

export function checkPayment(value: number, method: Payment['method']) {
  if (!amount(value) || !paymentMethods.includes(method)) throw new Error('Проверьте сумму и способ оплаты')
}

// Предоплата принадлежит приёмке. В журнале платежей она представлена одной вычисляемой строкой.
export function paymentRows(order: Order) {
  const rows = order.payments.map(p => ({ ...p, title: 'Оплата заказа' }))
  if (order.advance && order.payment) rows.unshift({
    title: 'Предоплата', method: order.payment, amount: order.advance, by: order.acceptedBy, at: order.created,
  })
  return rows
}

export const pendingCost = (order: Pick<Order, 'master' | 'masterCost'>) =>
  !!order.master && order.masterCost === null

export function finance(order: Pick<Order, 'items' | 'payments' | 'advance' | 'masterCost'>) {
  let services = 0, products = 0, discounts = 0, parts = 0
  for (const item of order.items) {
    const gross = lineTotal(item) + item.discount
    if (item.type === 'Работа') services += gross
    else {
      products += gross
      parts += amount(item.unitCost) * item.quantity
    }
    discounts += item.discount
  }
  const total = amount(amount(services + products) - discounts)
  const master = amount(order.masterCost ?? 0)
  const cost = amount(parts + master)
  const paid = amount(order.payments.reduce((sum, p) => sum + amount(p.amount), amount(order.advance ?? 0)))
  return { services, products, discounts, parts, master, total, cost, paid, margin: total - cost,
    debt: Math.max(0, total - paid), credit: Math.max(0, paid - total) }
}

export function recalculate(order: Order): Order {
  const { total, cost, debt, margin } = finance(order)
  return { ...order, total, cost, debt, margin }
}

const percent = new Intl.NumberFormat('ru-BY', { maximumFractionDigits: 2 })

export function marginPercent({ total, margin }: Pick<Order, 'total' | 'margin'>) {
  if (!total) return '—'
  const value = margin / total * 100
  return Number.isFinite(value) ? percent.format(value) + ' %' : '—'
}
