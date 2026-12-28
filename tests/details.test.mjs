import test from 'node:test'
import assert from 'node:assert/strict'
import { currentUser } from '../src/app/user.ts'
import { branches } from '../src/branches/branches.ts'
import { minskInstant, warrantyEnd } from '../src/orders/calendar.ts'
import { itemCatalog } from '../src/orders/demo/items.ts'
import { createDemoSource } from '../src/orders/demo/source.ts'
import { createOrder } from '../src/orders/demo/create.ts'
import { initialDraft, toIntake } from '../src/orders/intake/validation.ts'
import { finance, lineTotal, paymentRows } from '../src/orders/details/finance.ts'
import { applyCommand } from '../src/orders/details/operations.ts'
import { timeline } from '../src/orders/details/history.ts'
import { inTab } from '../src/orders/query.ts'

const now = minskInstant('2026-12-28T15:00')
const data = toIntake({
  ...initialDraft(branches[0]), client: 'Демо', phone: '+375 (00) 000-00-01', device: 'ПК',
  issue: 'Перегрев', accessories: 'Коробка', advance: '10,01', payment: 'Наличные',
})
const intake = createOrder(data, [], 1, now)
const item = { ...itemCatalog[0], price: 2501, quantity: 2, discount: 502, employee: 'Тест', id: 0 }
const step = (order, command) => applyCommand(order, command, order.updated + 1000)
const withWork = step(intake, { type: 'item', item })
const withParts = step(withWork, { type: 'item', item: {
  ...item, type: 'Товар', name: 'Плата', price: 5001, unitCost: 3300, discount: 2,
} })

test('Скидка за строку, количество, редактирование и удаление с пересчётом копеек', () => {
  assert.equal(lineTotal(item), 4500)
  assert.equal(withParts.total, 14500)
  const changed = step(withParts, { type: 'item', item: { ...item, id: 1, quantity: 1 } })
  assert.equal(changed.total, 11999)
  const removed = step(changed, { type: 'remove', id: 2 })
  assert.equal(removed.total, 1999)
  assert.equal(removed.debt, 998)
  assert.equal(removed.items.length, 1)
  assert.equal(withParts.items.length, 2)
  assert.equal(intake.total, 0)
  assert.throws(() => step(removed, { type: 'remove', id: 2 }))
})

test('Отклоняет неверную сумму, скидку, гарантию и количество', () => {
  for (const patch of [{ price: -1 }, { price: .1 }, { discount: 5003 }, { discount: -1 },
    { quantity: 0 }, { quantity: 1.5 }, { months: -1 }, { price: Number.MAX_SAFE_INTEGER }]) {
    assert.throws(() => step(intake, { type: 'item', item: { ...item, ...patch } }))
  }
})

test('Предоплата учитывается ровно один раз, с остатком, переплатой и отказом при неверном платеже', () => {
  assert.equal(finance(intake).credit, 1001)
  assert.equal(intake.debt, 0)
  assert.equal(withWork.debt, 3499)
  const pay = { type: 'pay', amount: 3499, method: 'Банковская карта' }
  const paid = step(withWork, pay)
  assert.equal(paid.debt, 0)
  assert.equal(finance(paid).paid, 4500)
  assert.deepEqual(paymentRows(paid).map(p => p.amount), [1001, 3499])
  assert.equal(paid.payments.length, 1)
  assert.throws(() => step(paid, pay))
  for (const amount of [0, -1, 3500, 2.5]) assert.throws(() => step(withWork, { ...pay, amount }))
  assert.throws(() => step(withWork, { ...pay, method: '' }))
  const removed = step(paid, { type: 'remove', id: 1 })
  assert.equal(finance(removed).credit, 4500)
  assert.equal(removed.debt, 0)
})

const component = {
  master: 'Мастер 1', task: 'Диагностика', transfer: 'Плата', partOnly: true, sentAt: null, returnedAt: null,
  preliminary: 7000, finalCost: null, masterDiagnosis: '', result: '', masterWarranty: '', masterComment: '',
}

test('В себестоимость и маржу входят все детали и только итоговая сумма мастера один раз', () => {
  const preliminary = step(withParts, { type: 'component', data: component })
  assert.equal(preliminary.cost, 6600)
  const result = step(preliminary, { type: 'component', data: { ...component, finalCost: 3001 } })
  assert.deepEqual(finance(result), {
    services: 5002, products: 10002, discounts: 504, parts: 6600, master: 3001, total: 14500,
    cost: 9601, paid: 1001, margin: 4899, debt: 13499, credit: 0,
  })
  const corrected = step(result, { type: 'component', data: { ...component, finalCost: 9000 } })
  assert.equal(corrected.margin, -1100)
  assert.equal(corrected.debt, 13499)
})

test('Передача компонента изменяет место и вкладку «У мастера», сохраняя статус и срок', () => {
  assert.throws(() => step(intake, { type: 'move', step: 'Получено мастером' }))
  const repair = step(withWork, { type: 'component', data: component })
  const sent = step(repair, { type: 'move', step: 'Передано курьеру' })
  const received = step(sent, { type: 'move', step: 'Получено мастером' })
  assert.match(received.location, /Плата.*мастера.*Пушкинская|Плата.*мастера.*Михалова/)
  assert.equal(inTab(received, 'У мастера', now), true)
  assert.equal(received.status, repair.status)
  assert.equal(received.deadline, repair.deadline)
  assert.equal(step(received, { type: 'move', step: 'Получено мастером' }), received)
  const back = step(received, { type: 'move', step: 'Возвращается от мастера' })
  const returned = step(back, { type: 'move', step: 'Получено в сервисе' })
  assert.equal(returned.withMaster, false)
  assert.equal(returned.location, repair.branch)
  assert.ok(returned.returnedAt > returned.sentAt)
  assert.equal(timeline(returned).filter(e => e.kind === 'move').length, 4)
})

test('История содержит автора, дату и события в обратном порядке без дублирования предоплаты', () => {
  const deadline = withWork.deadline + 86400000
  const extra = step(withWork, { type: 'additional', data: {
    branch: withWork.branch, location: withWork.location, kind: withWork.kind, repair: withWork.repair,
    manager: 'Демо 2', technician: 'Демо 3', deadline,
  } })
  const paid = step(extra, { type: 'pay', amount: 11, method: 'Наличные' })
  const status = step(paid, { type: 'status', status: 'В ремонте' })
  const comment = step(status, { type: 'comment', text: 'Тест' })
  const events = timeline(comment)
  assert.ok(events.every((e, i) => e.by && e.at && (!i || e.at <= events[i-1].at)))
  assert.equal(events[0].by, currentUser)
  assert.equal(events[0].text, 'Тест')
  assert.equal(events[1].status, 'В ремонте')
  assert.equal(events.filter(e => e.text.startsWith('Предоплата')).length, 1)
  for (const name of ['Назначен менеджер · Демо 2', 'Назначен исполнитель', 'Изменён срок', 'Создан заказ',
    'Стоимость', 'Добавлена работа', 'Оплата заказа']) assert.ok(events.some(e => e.text.startsWith(name)), name)
  assert.equal(extra.history[0].from, withWork.deadline)
  assert.equal(extra.history[0].to, deadline)
  assert.equal(paymentRows(comment)[0].by, currentUser)
  assert.throws(() => step(comment, { type: 'comment', text: '  ' }))
})

test('Выданный заказ защищён в источнике. Допустим только новый подписанный комментарий', async () => {
  const source = createDemoSource(now)
  const order = await source.create(data)
  await source.apply(order.id, { type: 'item', item })
  const locked = await source.changeStatus(order.id, 'Выдан')
  assert.ok(locked.closedAt)
  for (const command of [{ type: 'remove', id: 1 }, { type: 'item', item }, { type: 'pay', amount: 1, method: 'Наличные' },
    { type: 'files', files: [] }, { type: 'move', step: 'Передано курьеру' }, { type: 'component', data: component }]) {
    await assert.rejects(source.apply(order.id, command), /Выданный заказ/)
  }
  await assert.rejects(source.changeStatus(order.id, 'Новый'), /Выданный заказ/)
  await source.apply(order.id, { type: 'comment', text: 'Сверено' })
  const result = (await source.list()).find(o => o.id === order.id)
  assert.equal(result.closedAt, locked.closedAt)
  assert.equal(result.total, locked.total)
  assert.equal(result.activity[0].text, 'Сверено')
  assert.equal(result.activity[0].by, currentUser)
  assert.deepEqual(result.activity.slice(1), locked.activity)
})

test('Гарантия на работы по дате выдачи в Минске, включая високосный февраль', () => {
  assert.ok(itemCatalog.filter(i => i.type === 'Работа').every(i => i.months === 4))
  assert.equal(warrantyEnd(minskInstant('2026-10-31T23:59'), 4), '28.02.2027')
  assert.equal(warrantyEnd(minskInstant('2027-10-31T08:30'), 4), '29.02.2028')
  assert.equal(warrantyEnd(Date.parse('2026-12-28T21:00Z'), 4), '29.04.2027')
  assert.equal(warrantyEnd(minskInstant('2026-12-31T12:00'), 24), '31.12.2028')
})

test('Вложения приёмки и карточки остаются объектами File в памяти источника', async () => {
  const files = ['Демо 1', 'Демо 2', 'Демо 3'].map(name => new File(['test'], name))
  const source = createDemoSource(now)
  const created = await source.create({ ...data, attachments: [files[0]] })
  const updated = await source.apply(created.id, { type: 'files', files: files.slice(1) })
  assert.equal(updated.attachments.length, 3)
  assert.equal(updated.attachments[0], files[0])
  assert.equal(updated.attachments[2].size, 4)
  assert.equal(created.attachments.length, 1)
  assert.equal(timeline(updated).filter(e => e.kind === 'file').length, 2)
})

test('Суммы и история всех демонстрационных заказов согласованы с позициями', async () => {
  const orders = await createDemoSource(now).list()
  for (const order of orders) {
    const expected = finance(order)
    for (const key of ['total', 'debt', 'margin', 'cost']) assert.equal(order[key], expected[key])
    assert.equal(paymentRows(order).reduce((sum, p) => sum + p.amount, 0), expected.paid)
    assert.equal(timeline(order).at(-1).text, 'Создан заказ')
    if (order.status === 'Выдан') assert.equal(order.debt, 0)
  }
})
