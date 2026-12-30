import { canReopenOrders, currentUser } from '../../app/user.ts'
import { branches } from '../../branches/branches.ts'
import { money } from '../../shared/format.ts'
import { locations, statuses, type Order } from '../model.ts'
import { activeStatuses, closed } from '../query.ts'
import { amount, checkPayment, finance, lineTotal, recalculate } from './finance.ts'
import { orderTypes } from '../demo/catalogs.ts'
import type { masters } from '../demo/masters.ts'
import { masterChange } from './master.ts'
import { issueOrder, issuedTerms, nextItemId } from './issue.ts'
import type { EventDetails, OrderCommand } from './types.ts'

export function applyCommand(order: Order, command: OrderCommand, at: number,
  actor = currentUser, directory?: typeof masters, reopen = canReopenOrders): Order {
  if (closed(order) && command.type !== 'comment' && command.type !== 'reopen') {
    throw new Error('Выданный заказ доступен только для просмотра и комментариев. Откройте его повторно для изменений.')
  }
  let updated = { ...order, updated: at }
  const record = (text: string, details: EventDetails & { status?: Order['status'] } = {}) => {
    updated.activity = [{ text, at, by: actor, ...details }, ...updated.activity]
  }

  function locate(location: Order['location']) {
    if (order.location === location) return
    updated.location = location
    record('Местонахождение · ' + order.location + ' → ' + location, { kind: 'move' })
  }

  switch (command.type) {
    case 'reopen': {
      if (!reopen || !closed(order)) throw new Error('Повторное открытие недоступно')
      if (!activeStatuses.includes(command.status)) throw new Error('Выберите активный статус')
      updated.status = command.status
      updated.closedAt = null
      record('Заказ открыт повторно', {
        kind: 'reopen', from: 'Выдан', status: command.status, reason: command.reason?.trim() ?? '',
      })
      break
    }
    case 'status': {
      if (!statuses.includes(command.status)) throw new Error('Неизвестный статус')
      if (command.status === order.status) return order
      updated.status = command.status
      if (command.status === 'Выдан') {
        updated.closedAt = at
        updated.issues = [...order.issues, issueOrder(order, at, actor)]
        locate('У клиента')
      }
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
        const terms = issuedTerms(order, item.id)
        if (terms && item.months !== terms.months) throw new Error('Гарантия уже зафиксирована при выдаче')
        updated.items = order.items.map(row => row.id === item.id ? item : row)
        record('Изменена позиция · ' + item.name, { kind: 'item' })
      } else {
        item.id = nextItemId(order)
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
      updated.payments = [{ amount: command.amount, method: command.method, by: actor, at }, ...order.payments]
      break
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
      if (!branches.includes(data.branch) || !Number.isFinite(new Date(data.deadline).getTime())) {
        throw new Error('Проверьте филиал и срок')
      }
      if (!locations.includes(data.location) || !orderTypes.includes(data.kind)) {
        throw new Error('Проверьте местонахождение и тип заказа')
      }
      const change = masterChange(order, data, directory)
      if (change) record(change.text, change)
      locate(data.location)
      const { kind, branch, manager, technician, deadline, master, masterCost } = data
      updated = { ...updated, kind, branch, manager, technician, deadline, master, masterCost }
      if (data.kind === 'Платный') updated.originalId = null
      if (order.manager !== data.manager) record('Назначен менеджер · ' + data.manager)
      if (order.technician !== data.technician) record(data.technician ? 'Назначен исполнитель · ' + data.technician : 'Исполнитель снят')
      if (order.deadline !== data.deadline) {
        updated.history = [{ at, by: actor, from: order.deadline, to: data.deadline, reason: data.reason?.trim() ?? '' }, ...order.history]
      }
      if (order.branch !== data.branch) record('Изменён филиал · ' + data.branch)
      if (order.kind !== data.kind) record('Тип заказа · ' + data.kind)
      break
    }
  }
  updated = recalculate(updated)
  if (updated.total !== order.total) record('Стоимость · ' + money(order.total) + ' → ' + money(updated.total) + ' BYN', { kind: 'money' })
  return updated
}
