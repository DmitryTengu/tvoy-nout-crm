import { applyCommand } from '../details/operations.ts'
import type { Order, OrderSource } from '../model.ts'
import { createOrder } from './create.ts'
import { fixtures } from './fixtures.ts'
import { branches } from '../../branches/branches.ts'
import { contactOf, emptyContact } from './clients.ts'
import { revise, type Access, type Snapshot } from '../../clients/model.ts'
import { seedClients } from '../../clients/samples.ts'

export function createDemoSource(now: number, access: Access = { clients: true, orders: branches }): OrderSource {
  const all = fixtures(now)
  const clients = seedClients(all, now)
  const orders = all.filter(order => access.orders.includes(order.branch))
  const requests = new Map<symbol, number>()
  let nextId = Math.max(...all.map(order => order.id)) + 1
  let nextClient = Math.max(...clients.keys()) + 1
  const listeners = new Set<() => void>()
  function project(order: Order): Order {
    if (!access.clients) return { ...order, ...emptyContact, intakeContact: emptyContact }
    const client = clients.get(order.clientId)!
    return { ...order, intakeContact: order.intakeContact ?? contactOf(order), ...contactOf(client) }
  }
  function read(): Snapshot {
    return { clients: access.clients ? [...clients.values()] : [], orders: orders.map(project) }
  }
  let snapshot = read()
  function publish() {
    snapshot = read()
    listeners.forEach(listener => listener())
  }
  function editContact(id: number, data: Order) {
    const client = clients.get(id)!
    clients.set(id, revise(id, { contact: data, flagged: !!client.warning?.active, note: client.warning?.note ?? '' },
      Date.now(), client))
  }
  const apply: OrderSource['apply'] = async (id, command) => {
    const index = orders.findIndex(order => order.id === id)
    if (index < 0) throw new Error('Заказ не найден')
    const order = applyCommand(project(orders[index]), command, Date.now())
    if (!access.orders.includes(order.branch)) throw new Error('Нет доступа к филиалу')
    if (command.type === 'contact') {
      if (!access.clients) throw new Error('Нет доступа к клиентам')
      editContact(order.clientId, order)
    }
    orders[index] = order
    publish()
    return project(order)
  }
  return {
    apply,
    snapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    saveClient(edit, id) {
      if (!access.clients || (id != null && !clients.has(id))) throw new Error('Клиент недоступен')
      const client = revise(id ?? nextClient, edit, Date.now(), id ? clients.get(id) : undefined)
      if (id == null) nextClient++
      clients.set(client.clientId, client)
      publish()
      return client
    },
    async list() { return [...snapshot.orders] },
    async create(data, request = Symbol()) {
      const existing = requests.get(request)
      const saved = existing && snapshot.orders.find(item => item.id === existing)
      if (saved) return saved
      if (!access.clients || !access.orders.includes(data.branch)) throw new Error('Нет доступа')
      const client = data.clientId != null ? clients.get(data.clientId) : undefined
      if (data.clientId != null && !client) throw new Error('Клиент не найден')
      const contact = client ? contactOf(client) : contactOf({ ...emptyContact, ...data })
      const order = createOrder({ ...data, ...contact }, orders, nextId, Date.now(), client?.clientId)
      if (!client) {
        order.clientId = nextClient++
        clients.set(order.clientId, { ...contact, clientId: order.clientId, created: order.created, updated: order.created })
      }
      order.intakeContact = contact
      requests.set(request, nextId++)
      orders.unshift(order)
      publish()
      return project(order)
    },
    changeStatus(id, status) { return apply(id, { type: 'status', status }) },
  }
}
