import test from 'node:test'
import assert from 'node:assert/strict'
import { currentUser } from '../src/app/user.ts'
import { branches } from '../src/branches/branches.ts'
import { minskInstant } from '../src/orders/calendar.ts'
import { createOrder } from '../src/orders/demo/create.ts'
import { catalog } from '../src/orders/demo/items.ts'
import { initialDraft, toIntake } from '../src/orders/intake/validation.ts'
import { applyCommand } from '../src/orders/details/operations.ts'
import { historyView, timeline } from '../src/orders/details/history.ts'
import { finance, marginPercent } from '../src/orders/details/finance.ts'
import { masterDuration, formatDuration } from '../src/orders/details/masterTime.ts'
import { overdue } from '../src/orders/query.ts'

const midnight = minskInstant('2027-01-01T00:00')
const data = toIntake({
  ...initialDraft(branches[0]), client: 'Демо', phone: '+375 (00) 000-00-01', device: 'ПК',
  issue: 'Нет изображения', accessories: 'Коробка', advance: '10,00', payment: 'Наличные',
  repair: 'Компонентный', master: 'Мастер 1', transfer: 'Плата',
})
const order = createOrder(data, [], 1, midnight - 60_000)
const item = { ...catalog.port, employee: 'Тест', quantity: 2, discount: 1000, id: 0 }
const withParts = applyCommand(order, { type: 'item', item }, midnight - 1)
const paid = applyCommand(withParts, { type: 'pay', amount: 1200, method: 'Наличные' }, midnight)
const component = {
  master: 'Мастер 1', task: '', transfer: 'Плата', partOnly: true, sentAt: null, returnedAt: null,
  agreedPrice: 4200, preliminary: 1700, finalCost: 1100, masterDiagnosis: '', result: '', masterWarranty: '', masterComment: '',
}
const entries = (order, filter) => historyView(order, filter).days.flatMap(([, events]) => events)

test('Маржа учитывает скидку, отрицательные значения и нулевую стоимость', () => {
  assert.equal(marginPercent(withParts), '40 %')
  assert.equal(marginPercent({ total: 3, margin: -1 }), '-33,33 %')
  assert.equal(marginPercent({ total: 500, margin: 0 }), '0 %')
  assert.equal(marginPercent({ total: 0, margin: -15 }), '—')
  assert.equal(marginPercent(order), '—')
})

test('Цена для клиента и оценка мастера не меняют начисления, оплата не меняет маржу', () => {
  const repair = applyCommand(paid, { type: 'component', data: component }, midnight + 1)
  assert.equal(repair.agreedPrice, 4200)
  assert.equal(repair.total, 4000)
  assert.equal(repair.cost, 3500)
  assert.equal(repair.debt, 1800)
  assert.equal(marginPercent(repair), '12,5 %')
  const complete = applyCommand(repair, { type: 'pay', amount: 1800, method: 'Наличные' }, midnight + 2)
  assert.equal(complete.debt, 0)
  assert.equal(finance(complete).paid, 4000)
  assert.equal(marginPercent(complete), '12,5 %')
  const changed = applyCommand(complete, { type: 'component', data: { ...component, agreedPrice: 0 } }, midnight + 3)
  assert.equal(changed.agreedPrice, 0)
  assert.equal(changed.cost, 3500)
  assert.throws(() => applyCommand(repair, { type: 'component', data: { ...component, agreedPrice: -1 } }, midnight + 4))
})

test('Разделитель дня по Минску, в платежах только предоплата и оплата', () => {
  const status = applyCommand(paid, { type: 'status', status: 'В ремонте' }, midnight + 1)
  assert.deepEqual(historyView(status, 'Все события').days.map(([day]) => day), ['01.01.2027', '31.12.2026'])
  assert.deepEqual(entries(status, 'Статусы').map(e => e.status), ['В ремонте', 'Новый'])
  assert.deepEqual(entries(status, 'Платежи').map(e => e.at), [midnight, order.created])
  assert.equal(entries(status, 'Все события').filter(e => e.kind === 'money').length, 1)
  assert.deepEqual(entries(status, 'Комментарии'), [])
})

test('Вложения приёмки и карточки с одинаковым именем сохраняют собственный файл, автора и дату', () => {
  const files = ['Первая версия', 'Вторая версия'].map(text => new File([text], 'пример.txt'))
  const intake = createOrder({ ...data, attachments: [files[0]] }, [], 1, midnight - 1)
  const updated = applyCommand(intake, { type: 'files', files: [files[1]] }, midnight)
  const events = entries(updated, 'Вложения')
  assert.equal(events.length, 2)
  assert.equal(events[0].files[0], files[1])
  assert.equal(events[1].files[0], files[0])
  assert.ok(events.every(e => e.by === currentUser))
  assert.deepEqual(events.map(e => e.at), [midnight, midnight - 1])
  assert.deepEqual(entries(updated, 'Комментарии'), [])
})

test('Закрепление, замена и открепление без дублирования и изменения времени событий', () => {
  const first = applyCommand(order, { type: 'comment', text: 'Один' }, midnight)
  const second = applyCommand(first, { type: 'comment', text: 'Два' }, midnight)
  const pin = (o, id) => applyCommand(o, { type: 'pin', commentId: id }, midnight + 1)
  const pinned = pin(second, first.activity[0].commentId)
  assert.equal(historyView(pinned, 'Все события').pinned.text, 'Один')
  assert.equal(historyView(pinned, 'Комментарии').pinned.text, 'Один')
  assert.equal(historyView(pinned, 'Статусы').pinned, undefined)
  assert.deepEqual(entries(pinned, 'Комментарии').map(e => e.text), ['Два'])
  const replaced = pin(pinned, second.activity[0].commentId)
  assert.equal(historyView(replaced, 'Все события').pinned.text, 'Два')
  const unpinned = pin(replaced, null)
  assert.deepEqual(entries(unpinned, 'Комментарии').map(e => e.text), ['Два', 'Один'])
  assert.deepEqual(timeline(unpinned), timeline(second))
  assert.equal(unpinned.updated, second.updated)
  assert.throws(() => pin(second, 999))
})

test('Выданный заказ сохраняет закрепление и блокирует его изменение и добавление вложений', () => {
  const comment = applyCommand(order, { type: 'comment', text: 'Демо' }, midnight)
  const pinned = applyCommand(comment, { type: 'pin', commentId: comment.activity[0].commentId }, midnight + 1)
  const locked = applyCommand(pinned, { type: 'status', status: 'Выдан' }, midnight + 2)
  assert.equal(historyView(locked, 'Комментарии').pinned.text, 'Демо')
  assert.throws(() => applyCommand(locked, { type: 'pin', commentId: null }, midnight + 3))
  assert.throws(() => applyCommand(locked, { type: 'files', files: [new File(['test'], 'пример.txt')] }, midnight + 3))
  assert.equal(overdue(locked, order.deadline + 1), false)
})

test('У мастера учитывается только последнее фактическое пребывание без транспортировки', () => {
  const move = (o, step, minutes) => applyCommand(o, { type: 'move', step }, midnight + minutes * 60_000)
  const courier = move(order, 'Передано курьеру', 0)
  assert.equal(masterDuration(courier, midnight + 1000), null)
  const received = move(courier, 'Получено мастером', 45)
  assert.equal(formatDuration(masterDuration(received, midnight + 45 * 60_000)), 'Менее минуты')
  assert.equal(formatDuration(masterDuration(received, midnight + 1550 * 60_000)), '1 дн. 1 ч 5 мин')
  assert.equal(overdue(received, order.deadline + 1), true)
  const back = move(received, 'Возвращается от мастера', 110)
  const returned = move(back, 'Получено в сервисе', 120)
  assert.equal(masterDuration(returned, midnight + 250 * 60_000), 65 * 60_000)
  const again = move(returned, 'Получено мастером', 200)
  const direct = move(again, 'Получено в сервисе', 230)
  assert.equal(formatDuration(masterDuration(direct, midnight + 250 * 60_000)), '30 мин')
  assert.equal(direct.status, order.status)
  assert.equal(direct.deadline, order.deadline)
})
