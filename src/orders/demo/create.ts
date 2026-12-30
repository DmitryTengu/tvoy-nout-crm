import { initialDetails } from '../details/history.ts'
import { currentUser } from '../../app/user.ts'
import { standardDeadline } from '../calendar.ts'
import type { Intake, Order } from '../model.ts'

export function createOrder(data: Intake, orders: Order[], id: number, created: number, knownClient?: number, actor = currentUser): Order {
  const previous = orders.find(item => item.id === data.previousId)
  for (const related of [data.originalId, data.previousId]) {
    if (related != null && !orders.some(item => item.id === related && item.clientId === data.clientId)) {
      throw new Error('Проверьте связь с предыдущим заказом')
    }
  }
  if (data.clientId != null && data.clientId !== knownClient && !orders.some(item => item.clientId === data.clientId)) {
    throw new Error('Клиент не найден')
  }
  const details = initialDetails(created, data.manager || actor, data.technician, actor)
  if (data.attachments?.length) details.activity.unshift({
    at: created, by: actor, kind: 'file', text: 'Вложения при приёмке', files: data.attachments,
  })
  return {
    ...data, id, created, updated: created, deadline: standardDeadline(created, data.branch), history: [],
    ...details,
    clientId: data.clientId ?? id, deviceId: previous?.deviceId ?? id,
    location: data.branch, status: 'Новый',
    total: 0, debt: 0, cost: 0, margin: 0,
  }
}
