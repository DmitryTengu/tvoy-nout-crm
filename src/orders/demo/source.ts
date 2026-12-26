import type { Order, OrderSource } from '../model.ts'
import { fixtures } from './fixtures.ts'

export function createDemoSource(now: number): OrderSource {
  const orders = fixtures(now)
  let nextId = Math.max(...orders.map(order => order.id)) + 1
  return {
    async list() {
      return [...orders]
    },
    async create(data) {
      const created = Date.now()
      const order: Order = {
        ...data, id: nextId++, created, updated: created, deadline: created + 3 * 86400000,
        location: data.branch, withMaster: false, status: 'Новый', manager: 'Алексей М.', technician: '',
        appearance: '', serial: '', accessories: '', master: '', total: 0, debt: 0, cost: 0, margin: 0,
      }
      orders.unshift(order)
      return order
    },
    async changeStatus(id, status) {
      const index = orders.findIndex(order => order.id === id)
      if (index < 0) throw new Error('Заказ не найден')
      const order = { ...orders[index], status, updated: Date.now() }
      orders[index] = order
      return order
    },
  }
}
