import test from 'node:test'
import assert from 'node:assert/strict'
import { currentUser } from '../src/app/user.ts'
import { minskInstant } from '../src/orders/calendar.ts'
import { createOrder } from '../src/orders/demo/create.ts'
import { catalog } from '../src/orders/demo/items.ts'
import { finance, marginPercent, paymentRows, pendingCost } from '../src/orders/details/finance.ts'
import { issuedTerms } from '../src/orders/details/issue.ts'
import { applyCommand } from '../src/orders/details/operations.ts'
import { initialDraft, toIntake } from '../src/orders/intake/validation.ts'
import { statuses } from '../src/orders/model.ts'

const now = minskInstant('2026-12-28T15:00')
const data = toIntake({
  ...initialDraft('Михалова'), client: 'Демо', phone: '+375 (00) 000-00-01', device: 'Ноутбук',
  issue: 'Перегрев', accessories: 'Сумка', advance: '10', payment: 'Наличные', technician: 'Артём Б.',
})
const order = createOrder(data, [], 1588, now)
const step = (o, command) => applyCommand(o, command, o.updated + 1000)
const edit = (o, fields) => step(o, { type: 'additional', data: { ...o, ...fields } })
const add = (o, item, price) => step(o, { type: 'item', item: {
  ...item, price, quantity: 1, discount: 0, employee: 'Тест', id: 0,
} })
const pay = (o, amount) => step(o, { type: 'pay', amount, method: 'Банковская карта' })
const issue = o => step(o, { type: 'status', status: 'Выдан' })
const reopen = { type: 'reopen', status: 'В ремонте', reason: 'Дополнительная услуга' }
const assigned = edit(order, { master: 'm1' })
const confirmed = edit(assigned, { masterCost: 8000 })
const work = add(confirmed, catalog.cleaning, 12000)
const total = add(work, { ...catalog.fan, unitCost: 3000 }, 3000)
const issued = issue(pay(total, 14000))
const opened = step(issued, reopen)

test('Назначение по идентификатору независимо от исполнителя и местонахождения. Неизвестная и нулевая стоимость', () => {
  assert.equal(order.master, null)
  assert.equal(assigned.technician, order.technician)
  assert.equal(assigned.location, order.branch)
  assert.equal(assigned.masterCost, null)
  assert.equal(pendingCost(assigned), true)
  const free = edit(assigned, { masterCost: 0 })
  assert.equal(pendingCost(free), false)
  assert.equal(free.masterCost, 0)
  assert.equal(free.activity[0].before.masterCost, null)
  assert.equal(free.activity[0].after.masterCost, 0)
  assert.throws(() => edit(order, { master: 'несуществующий' }))
  assert.throws(() => edit(order, { masterCost: 1 }))
  assert.throws(() => edit(assigned, { masterCost: 1.1 }))
})

test('Смена и снятие мастера сохраняют предыдущие условия и меняют только актуальную себестоимость', () => {
  const replaced = edit(confirmed, { master: 'm2', masterCost: null })
  assert.equal(replaced.cost, 0)
  assert.equal(pendingCost(replaced), true)
  assert.deepEqual(replaced.activity[0].before, { master: 'm1', masterCost: 8000 })
  const changed = edit(replaced, { masterCost: 3050 })
  const removed = edit(changed, { master: null, masterCost: null })
  assert.deepEqual(removed.activity[0].before, { master: 'm2', masterCost: 3050 })
  assert.equal(pendingCost(removed), false)
  assert.equal(removed.cost, 0)
  assert.equal(removed.activity.filter(e => e.kind === 'master').length, 5)
})

test('Выручка 250, детали 30, мастер 80 дают себестоимость 110, маржу 140 и 56 %', () => {
  const example = add(work, { ...catalog.fan, unitCost: 3000 }, 13000)
  assert.equal(example.total, 25000)
  assert.equal(example.cost, 11000)
  assert.equal(example.margin, 14000)
  assert.equal(marginPercent(example), '56 %')
})

test('Только явное повторное открытие выданного заказа в активный статус', () => {
  assert.equal(statuses.length, 11)
  assert.throws(() => step(order, reopen))
  assert.throws(() => step(issued, { type: 'status', status: 'В ремонте' }))
  for (const status of ['Выдан', 'Готов к выдаче', 'Отказ от ремонта', 'Без ремонта', 'Неизвестный']) {
    assert.throws(() => step(issued, { type: 'reopen', status }))
  }
  assert.equal(step(issued, { type: 'reopen', status: 'Диагностика' }).status, 'Диагностика')
  assert.throws(() => step(opened, reopen))
})

test('Открытие сохраняет номер, клиента, гарантию, оплату, историю, место и срок', () => {
  assert.equal(issued.location, 'У клиента')
  assert.equal(issued.activity[1].kind, 'move')
  for (const key of ['id', 'deviceId', 'clientId', 'items', 'payments', 'advance', 'deadline',
    'location', 'masterCost', 'issues', 'history', 'debt', 'margin']) assert.deepEqual(opened[key], issued[key])
  assert.deepEqual(opened.activity.slice(1), issued.activity)
  const event = opened.activity[0]
  assert.equal(event.by, currentUser)
  assert.equal(event.at, opened.updated)
  assert.equal(event.status, reopen.status)
  assert.equal(event.from, 'Выдан')
  assert.equal(event.reason, reopen.reason)
  assert.equal(opened.issues[0].at, issued.closedAt)
  assert.equal(opened.closedAt, null)
})

test('Повторная выдача с доплатой 30 BYN сохраняет первые гарантии и отдельно выдаёт новую работу', () => {
  const extended = add(opened, catalog.diagnostics, 3000)
  assert.equal(extended.total, 18000)
  assert.equal(finance(extended).paid, 15000)
  assert.equal(extended.debt, 3000)
  assert.equal(issuedTerms(extended, 3), undefined)
  const again = applyCommand(pay(extended, 3000), { type: 'status', status: 'Выдан' }, minskInstant('2027-01-31T12:15'))
  assert.equal(again.debt, 0)
  assert.equal(again.cost, 11000)
  assert.deepEqual(paymentRows(again).map(p => p.amount), [1000, 3000, 14000])
  assert.equal(issuedTerms(again, 1).until, '28.04.2027')
  assert.equal(issuedTerms(again, 2).until, '28.06.2027')
  assert.equal(issuedTerms(again, 3).until, '31.05.2027')
  assert.deepEqual(again.issues[0], issued.issues[0])
  assert.deepEqual(again.issues[1].items.map(t => t.id), [3])
  assert.throws(() => issue(again))
  const third = issue(step(again, reopen))
  assert.deepEqual(third.issues[2].items, [])
  assert.deepEqual(finance(third), finance(again))
})

test('Снижение цены даёт переплату без возврата. Старый срок гарантии нельзя переписать', () => {
  const cheaper = step(opened, { type: 'item', item: { ...opened.items[0], price: 9500 } })
  assert.equal(finance(cheaper).credit, 2500)
  assert.equal(cheaper.debt, 0)
  assert.deepEqual(cheaper.payments, issued.payments)
  assert.throws(() => step(opened, { type: 'item', item: { ...opened.items[0], months: 12 } }))
  const replaced = add(step(opened, { type: 'remove', id: 2 }), catalog.port, 2500)
  assert.equal(replaced.items[1].id, 3)
  assert.deepEqual(issuedTerms(replaced, 2), issuedTerms(issued, 2))
  assert.equal(issuedTerms(replaced, 3), undefined)
})
