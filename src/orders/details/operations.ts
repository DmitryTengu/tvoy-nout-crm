import { currentUser } from '../../app/user.ts'
import { branches } from '../../branches/branches.ts'
import { money } from '../../shared/format.ts'
import { statuses, type Order } from '../model.ts'
import { closed } from '../query.ts'
import { amount, checkPayment, finance, lineTotal, recalculate } from './finance.ts'
import { moves, type EventDetails, type Move, type OrderCommand } from './types.ts'

export function movementLocation(order: Order, step: Move) {
  if (step === 'Получено в сервисе') return order.branch
  const place = step === 'Получено мастером' ? 'У внешнего мастера' : step
  return order.partOnly ? order.transfer + ' — ' + place + ', устройство — ' + order.branch : place
}

export function applyCommand(order: Order, command: OrderCommand, at: number): Order {
  if (closed(order) && command.type !== 'comment') throw new Error('Выданный заказ доступен только для просмотра и комментариев')
  let updated = { ...order, updated: at }
  const record = (text: string, details: EventDetails & { status?: Order['status'] } = {}) => {
    updated.activity = [{ text, at, by: currentUser, ...details }, ...updated.activity]
  }

  switch (command.type) {
    case 'status': {
      if (!statuses.includes(command.status)) throw new Error('Неизвестный статус')
      if (command.status === order.status) return order
      updated.status = command.status
      updated.closedAt = command.status === 'Выдан' ? at : null
      record('Изменён статус', { status: command.status })
      break
    }
    case 'comment':
      if (!command.text.trim()) throw new Error('Введите комментарий')
      // Лента пополняется только добавлением. Номер записи уникален даже при совпадении времени.
      record(command.text.trim(), { kind: 'comment', commentId: order.activity.length + 1 })
      break
    case 'pin': {
      const id = command.commentId
      if (id !== null && !order.activity.some(e => e.kind === 'comment' && e.commentId === id)) {
        throw new Error('Комментарий не найден')
      }
      return { ...order, pinnedCommentId: id }
    }
    case 'files':
      if (!command.files.length) return order
      updated.attachments = [...order.attachments, ...command.files]
      record('Добавлены вложения', { kind: 'file', files: command.files })
      break
    case 'item': {
      const item = { ...command.item }
      const existing = order.items.find(row => row.id === item.id)
      if (item.id && !existing) throw new Error('Позиция не найдена')
      if (!item.name.trim()) throw new Error('Укажите название позиции')
      lineTotal(item)
      if (existing) {
        updated.items = order.items.map(row => row.id === item.id ? item : row)
        record('Изменена позиция · ' + item.name, { kind: 'item' })
      } else {
        item.id = Math.max(0, ...order.items.map(row => row.id)) + 1
        updated.items = [...order.items, item]
        record((item.type === 'Работа' ? 'Добавлена работа' : 'Добавлен товар') + ' · ' + item.name, { kind: 'item' })
      }
      break
    }
    case 'remove': {
      const item = order.items.find(row => row.id === command.id)
      if (!item) throw new Error('Позиция не найдена')
      updated.items = order.items.filter(row => row.id !== command.id)
      record('Удалена позиция · ' + item.name, { kind: 'item' })
      break
    }
    case 'pay':
      checkPayment(command.amount, command.method)
      if (command.amount > finance(order).debt) throw new Error('Сумма превышает остаток к оплате')
      updated.payments = [{ amount: command.amount, method: command.method, by: currentUser, at }, ...order.payments]
      break
    case 'move': {
      const step = command.step
      if (!moves.includes(step)) throw new Error('Проверьте место передачи')
      if (step === order.movement) return order
      if (step === 'Получено мастером' && !order.master) throw new Error('Сначала укажите внешнего мастера')
      if (order.partOnly && !order.transfer.trim()) throw new Error('Укажите передаваемый компонент')
      updated.repair = 'Компонентный'
      updated.movement = step
      updated.location = movementLocation(order, step)
      updated.withMaster = step === 'Получено мастером'
      if (step === 'Получено в сервисе') updated.returnedAt = at
      else {
        updated.sentAt = order.returnedAt ? at : order.sentAt ?? at
        updated.returnedAt = null
      }
      const subject = order.partOnly ? order.transfer : order.device
      record(step + ' · ' + subject + (updated.withMaster ? ' · ' + order.master : ''), { kind: 'move', step })
      break
    }
    case 'component': {
      const data = command.data
      amount(data.agreedPrice ?? 0)
      amount(data.finalCost ?? 0)
      amount(data.preliminary ?? 0)
      if (data.partOnly && !data.transfer.trim()) throw new Error('Укажите передаваемый компонент')
      if (data.sentAt && data.returnedAt && data.sentAt > data.returnedAt) throw new Error('Возврат раньше передачи')
      if (order.withMaster && !data.master) throw new Error('Укажите мастера, у которого находится техника')
      updated = { ...updated, ...data, repair: 'Компонентный' }
      if (order.movement) updated.location = movementLocation(updated, order.movement)
      record('Обновлён компонентный ремонт' + (data.master ? ' · ' + data.master : ''))
      if (order.agreedPrice !== data.agreedPrice) {
        record(data.agreedPrice == null ? 'Согласованная цена снята' :
          'Согласовано с клиентом · ' + money(data.agreedPrice) + ' BYN', { kind: 'money' })
      }
      if (order.finalCost !== data.finalCost) record('Стоимость мастера · ' + money(data.finalCost ?? 0) + ' BYN', { kind: 'money' })
      break
    }
    case 'contact':
      if (!command.data.client.trim() || !command.data.phone) throw new Error('Заполните имя и телефон')
      updated = { ...updated, ...command.data }
      record('Изменены данные клиента')
      break
    case 'device':
      if (command.data.estimate !== null) amount(command.data.estimate)
      updated = { ...updated, ...command.data }
      record('Обновлена информация об устройстве')
      break
    case 'additional': {
      const data = command.data
      if (!branches.includes(data.branch) || !Number.isFinite(data.deadline)) throw new Error('Проверьте филиал и срок')
      if (order.movement && order.movement !== 'Получено в сервисе' && data.repair !== 'Компонентный') {
        throw new Error('Сначала отметьте возврат в сервис')
      }
      updated = { ...updated, ...data }
      if (order.movement && order.movement !== 'Получено в сервисе') {
        updated.location = movementLocation(updated, order.movement)
      }
      if (data.kind === 'Платный') updated.originalId = null
      if (order.manager !== data.manager) record('Назначен менеджер · ' + data.manager)
      if (order.technician !== data.technician) record(data.technician ? 'Назначен исполнитель · ' + data.technician : 'Исполнитель снят')
      if (order.deadline !== data.deadline) {
        updated.history = [{ at, by: currentUser, from: order.deadline, to: data.deadline, reason: '' }, ...order.history]
        updated.customDeadline = data.deadline
      }
      if (order.branch !== data.branch) record('Изменён филиал · ' + data.branch)
      if (order.location !== updated.location) record('Местонахождение · ' + updated.location, { kind: 'move' })
      if (order.repair !== data.repair) record('Тип ремонта · ' + data.repair)
      if (order.kind !== data.kind) record('Тип заказа · ' + data.kind)
      break
    }
  }
  updated = recalculate(updated)
  if (updated.total !== order.total) record('Стоимость · ' + money(order.total) + ' → ' + money(updated.total) + ' BYN', { kind: 'money' })
  return updated
}
