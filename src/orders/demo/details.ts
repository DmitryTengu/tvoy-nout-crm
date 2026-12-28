import { money } from '../../shared/format.ts'
import { initialDetails } from '../details/history.ts'
import { recalculate } from '../details/finance.ts'
import type { Order } from '../model.ts'
import type { OrderDetailsData } from '../details/types.ts'
import { catalog } from './items.ts'

type Seed = Omit<Order, keyof OrderDetailsData | 'margin' | 'cost' | 'debt'>

function sampleItems({ device, issue, master }: Seed) {
  if (device === 'Телевизор' || device === 'Монитор') return [catalog.backlight, catalog.strip]
  if (device === 'Смартфон' || device === 'Планшет') {
    return /заряж|питания/.test(issue) ? [catalog.portRepair, catalog.port] : [catalog.display, catalog.adhesive]
  }
  return [master ? catalog.board : issue.includes('Перегрев') ? catalog.cleaning : catalog.diagnostics, catalog.paste]
}

export function demoDetails(seed: Seed): Order {
  const { created, updated, manager, technician, total, status, withMaster, master, id } = seed
  const order = { ...seed, ...initialDetails(created, manager, technician), margin: 0, cost: 0, debt: 0 }
  const start = Math.max(created, updated - 45 * 60_000)
  const stamp = (fraction: number) => start + Math.round((updated - start) * fraction)
  if (total) {
    const [work, product] = sampleItems(seed)
    const price = total - product.price
    order.items = [
      { ...work, price, quantity: 1, discount: 0, id: 1, employee: technician },
      { ...product, quantity: 1, discount: 0, id: 2, employee: technician },
    ]
    order.activity.unshift(
      { at: stamp(.5), by: manager, kind: 'money', text: 'Стоимость · ' + money(total) + ' BYN' },
      { at: stamp(.45), by: manager, kind: 'item', text: 'Добавлен товар · ' + product.name },
      { at: stamp(.4), by: manager, kind: 'item', text: 'Добавлена работа · ' + work.name },
    )
  }
  if (master) {
    order.partOnly = withMaster && seed.location.startsWith('Плата')
    order.transfer = order.partOnly ? 'Плата' : seed.device
    order.task = 'Диагностика цепей питания'
    order.agreedPrice = status === 'Ожидает согласования' ? null : total
    order.preliminary = 3500
    order.sentAt = stamp(.55)
    order.movement = withMaster ? 'Получено мастером' : status === 'Проверка' ? 'Получено в сервисе' : 'Передано курьеру'
    order.activity.unshift({ at: stamp(.55), by: manager, text: 'Передано курьеру · ' + order.transfer, kind: 'move', step: 'Передано курьеру' })
    if (withMaster || status === 'Проверка') order.activity.unshift({
      at: stamp(.65), by: manager, text: 'Получено мастером · ' + master + ' · ' + order.transfer, kind: 'move', step: 'Получено мастером',
    })
    if (status === 'Проверка') {
      order.returnedAt = stamp(.8)
      order.finalCost = 3000
      order.result = 'Восстановлено питание'
      order.activity.unshift({ at: stamp(.8), by: manager, text: 'Получено в сервисе', kind: 'move', step: 'Получено в сервисе' })
    }
  }
  if (status === 'Выдан') {
    order.closedAt = updated
    if (total) order.payments.push({ amount: total, method: 'Банковская карта', at: stamp(.9), by: manager })
  }
  if (id === 1584) {
    order.diagnosis = 'Повреждён разъём питания'
    order.activity.unshift({ at: stamp(.85), by: technician, text: 'Зарядка проверена. Клиент заберёт завтра.', kind: 'comment', commentId: 1 })
  }
  if (status !== 'Новый') order.activity.unshift({ at: updated, by: manager, text: 'Изменён статус', status })
  return recalculate(order)
}
