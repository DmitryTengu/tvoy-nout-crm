import { applyCommand } from '../details/operations.ts'
import type { OrderSource } from '../model.ts'
import { createOrder } from './create.ts'
import { fixtures } from './fixtures.ts'

export function createDemoSource(now: number): OrderSource {
  const orders = fixtures(now)
  const requests = new Map<symbol, number>()
  let nextId = Math.max(...orders.map(order => order.id)) + 1
  const apply: OrderSource['apply'] = async (id, command) => {
    const index = orders.findIndex(order => order.id === id)
    if (index < 0) throw new Error('Заказ не найден')
    const order = applyCommand(orders[index], command, Date.now())
    orders[index] = order
    return order
  }
  return {
    apply,
    async list() {
      return [...orders]
    },
    async create(data, request = Symbol()) {
      const existing = requests.get(request)
      const saved = existing && orders.find(item => item.id === existing)
      if (saved) return saved
      const order = createOrder(data, orders, nextId, Date.now())
      requests.set(request, nextId++)
      orders.unshift(order)
      return order
    },
    changeStatus(id, status) {
      return apply(id, { type: 'status', status })
    },
  }
}
