import { initialDetails } from '../details/history.ts'
import { currentUser } from '../../app/user.ts'
import { standardDeadline } from '../calendar.ts'
import type { Intake, Order } from '../model.ts'

export function deadlines(created: number, data: Pick<Intake, 'branch' | 'customDeadline' | 'reason'>) {
  const from = standardDeadline(created, data.branch)
  const deadline = data.customDeadline ?? from
  const history = deadline === from ? [] : [
    { at: created, by: currentUser, from, to: deadline, reason: data.reason },
  ]
  return { deadline, history }
}

export function createOrder(data: Intake, orders: Order[], id: number, created: number): Order {
  const previous = orders.find(item => item.id === data.previousId)
  for (const related of [data.originalId, data.previousId]) {
    if (related != null && !orders.some(item => item.id === related && item.clientId === data.clientId)) {
      throw new Error('Проверьте связь с предыдущим заказом')
    }
  }
  if (data.clientId != null && !orders.some(item => item.clientId === data.clientId)) {
    throw new Error('Клиент не найден')
  }
  const details = initialDetails(created, data.manager || currentUser, data.technician, currentUser)
  if (data.attachments?.length) details.activity.unshift({
    at: created, by: currentUser, kind: 'file', text: 'Приняты файлы · ' + data.attachments.map(file => file.name).join(', '),
  })
  return {
    ...data, id, created, updated: created, ...deadlines(created, data),
    ...details,
    clientId: data.clientId ?? id, deviceId: previous?.deviceId ?? id,
    location: data.branch, withMaster: false, status: 'Новый',
    total: 0, debt: 0, cost: 0, margin: 0,
  }
}
