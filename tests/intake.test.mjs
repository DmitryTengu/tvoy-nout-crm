import test from 'node:test'
import assert from 'node:assert/strict'
import { branches, allBranches } from '../src/branches/branches.ts'
import { localMinute, minskInstant, standardDeadline } from '../src/orders/calendar.ts'
import { remaining } from '../src/orders/deadline.ts'
import { createDemoSource } from '../src/orders/demo/source.ts'
import { fixtures } from '../src/orders/demo/fixtures.ts'
import { directory, findClients, contactOf, deviceOf } from '../src/orders/demo/clients.ts'
import { initialDraft, kopecks, maskPhone, toIntake, validate } from '../src/orders/intake/validation.ts'
import { inTab, sortOrders } from '../src/orders/query.ts'

const now = minskInstant('2026-12-28T15:00')
const orders = fixtures(now)
const draft = {
  ...initialDraft(branches[0]), client: 'Демо', phone: '+375 (00) 000-00-01', device: 'ПК',
  issue: 'Перегрев', accessories: 'Коробка',
}

for (const [created, expected] of [
  ['2026-12-28', '2027-01-02'], ['2026-12-25', '2026-12-31'], ['2026-12-26', '2027-01-01'],
  ['2026-12-27', '2027-01-01'], ['2028-02-24', '2028-03-01'],
]) {
  test('Пятый рабочий день при приёмке ' + created + ' с учётом субботы и пропуском воскресенья', () => {
    for (const branch of branches) {
      const deadline = standardDeadline(minskInstant(created + 'T20:00'), branch)
      assert.equal(localMinute(deadline), expected + 'T20:00')
    }
  })
}

test('Смена даты в Минске, независимо от системного часового пояса', () => {
  const midnight = Date.parse('2026-12-27T21:00:00Z')
  assert.equal(standardDeadline(midnight, branches[0]), Date.parse('2027-01-02T17:00:00Z'))
  assert.equal(standardDeadline(midnight - 1, branches[0]), Date.parse('2027-01-01T17:00:00Z'))
  assert.ok(Number.isNaN(minskInstant('2026-02-30T12:00')))
})

test('Сроки сегодня, завтра и после воскресенья, склонения и сортировка', () => {
  const at = (date, start = now) => remaining({ ...orders[0], deadline: minskInstant(date + 'T20:00') }, start)
  assert.equal(at('2026-12-28').label, 'Сегодня')
  assert.equal(at('2026-12-29').label, 'Завтра')
  assert.equal(at('2026-12-30').tone, 'warning')
  assert.equal(at('2026-12-31').label, '3 дня')
  assert.equal(at('2027-01-02').label, '5 дней')
  assert.equal(at('2026-12-28', minskInstant('2026-12-26T14:00')).label, '28.12.2026')
  assert.equal(at('2026-12-26').label, 'Просрочен на 1 день')
  assert.equal(at('2026-12-25').label, 'Просрочен на 2 дня')
  const sorted = sortOrders(orders, { key: 'deadline', ascending: true })
  assert.ok(sorted.every((o, i) => !i || sorted[i-1].deadline <= o.deadline))
})

test('Просрочка строго после 20:00, без остановки у мастера и в ожидании', () => {
  const deadline = minskInstant('2026-12-28T20:00')
  for (const status of ['Ожидает запчасть', 'Ожидает согласования', 'В ремонте']) {
    for (const location of [...branches, 'У мастера']) {
      const row = { ...orders[0], deadline, status, location }
      assert.equal(inTab(row, 'Просрочены', deadline), false)
      assert.equal(inTab(row, 'Просрочены', deadline + 1), true)
    }
  }
  for (const status of ['Готов к выдаче', 'Выдан', 'Без ремонта', 'Отказ от ремонта']) {
    const row = { ...orders[0], deadline, status }
    assert.equal(inTab(row, 'Просрочены', deadline + 1), false)
    assert.equal(remaining(row, deadline + 1).tone, 'muted')
  }
})

test('Ручной срок и причина отражаются в истории, автоматический срок не создаёт события', async () => {
  const demo = createDemoSource(now)
  const auto = await demo.create(toIntake(draft))
  assert.equal(auto.deadline, standardDeadline(auto.created, draft.branch))
  assert.deepEqual(auto.history, [])
  const deadline = minskInstant('2030-01-08T17:45')
  for (const reason of ['', 'По согласованию']) {
    const o = await demo.apply(auto.id, { type: 'additional', data: { ...auto, deadline, reason } })
    assert.equal(o.deadline, deadline)
    assert.deepEqual(o.history[0], { at: o.updated, from: auto.deadline, to: deadline, reason, by: 'Алексей Миронов' })
    const reset = await demo.apply(auto.id, { type: 'additional', data: auto })
    assert.equal(reset.deadline, auto.deadline)
    assert.equal(reset.history[0].from, deadline)
    assert.equal(reset.history[0].to, auto.deadline)
  }
  await assert.rejects(demo.apply(auto.id, { type: 'additional', data: { ...auto, deadline: NaN } }))
  for (const o of orders) assert.equal(o.deadline, o.history[0]?.to ?? standardDeadline(o.created, o.branch))
})

test('Приёмка подставляет рабочий филиал только в режиме всех филиалов', () => {
  assert.equal(initialDraft(branches[0], branches[1]).branch, branches[0])
  assert.equal(initialDraft(allBranches, branches[1]).branch, branches[1])
  const intake = toIntake(draft)
  assert.equal(intake.advance, 0)
  assert.equal(intake.technician, '')
  assert.equal(intake.manager, 'Алексей Миронов')
  for (const key of ['repair', 'master', 'task', 'transfer', 'deadline', 'reason']) assert.ok(!(key in intake))
})

test('Обязательные поля, филиал, почта, маска и скрытые значения', () => {
  assert.deepEqual(Object.keys(validate(initialDraft(allBranches, null))).sort(),
    ['accessories', 'branch', 'client', 'device', 'issue', 'phone'])
  assert.deepEqual(validate(draft), {})
  for (const key of ['client', 'phone', 'device', 'issue', 'accessories', 'email', 'extraPhone']) {
    assert.ok(validate({ ...draft, [key]: ' ' })[key])
  }
  for (const phone of ['+375000001587', '80000001587', '00 000-15-87']) {
    assert.equal(maskPhone(phone), '+375 (00) 000-15-87')
  }
  const clean = toIntake({ ...draft, contact: 'Демо', originalId: 1587 })
  assert.ok(!('master' in clean))
  assert.equal(clean.contact, '')
  assert.equal(clean.originalId, null)
  assert.throws(() => toIntake({ ...draft, branch: '' }))
})

test('Суммы без округления дробной части и обязательный способ предоплаты', () => {
  for (const [input, expected] of [['1,01', 101], ['0.29', 29], ['8,5', 850], ['150', 15000], ['0', 0]]) {
    assert.equal(kopecks(input), expected)
  }
  for (const wrong of ['-2', '1e3', '1.234', 'NaN', '0,', '1.2.3']) assert.equal(kopecks(wrong), null)
  assert.ok(validate({ ...draft, advance: '0,01' }).payment)
  assert.ok(validate({ ...draft, estimate: '-2' }).estimate)
  const data = toIntake({ ...draft, estimate: '85.03', advance: '0,01', payment: 'Наличные' })
  assert.equal(data.estimate, 8503)
  assert.equal(data.advance, 1)
  assert.equal(toIntake(draft).estimate, null)
  assert.equal(toIntake({ ...draft, payment: 'Наличные' }).payment, '')
})

test('Поиск по имени, контактам и телефону, история обращений и устройства', () => {
  const clients = directory(orders)
  for (const query of ['мАрИя КОВАЛЬ', 'марияко', '+375 (00) 000-15-87', '000001587', '8 (000) 000-15-87', '000010000']) {
    const [client] = findClients(clients, query)
    assert.equal(client.latest.clientId, 1587, query)
    assert.equal(client.count, 3)
    assert.equal(client.devices.length, 3)
  }
  assert.equal(findClients(clients, 'Нет такого клиента').length, 0)
  assert.ok(orders.some(o => o.clientType === 'ИП'))
  assert.ok(orders.some(o => o.clientType === 'Компания'))
  const warranty = orders.find(o => o.kind === 'Гарантийный')
  const original = orders.find(o => o.id === warranty.originalId)
  assert.equal(original.clientId, warranty.clientId)
  assert.equal(original.deviceId, warranty.deviceId)
})

test('Один запрос создаёт один заказ. По совпадению телефона клиенты не объединяются', async () => {
  const demo = createDemoSource(now)
  const key = Symbol()
  const data = toIntake({ ...draft, phone: orders[0].phone })
  const [a, b] = await Promise.all([demo.create(data, key), demo.create(data, key)])
  assert.equal(a.id, b.id)
  assert.notEqual(a.clientId, orders[0].clientId)
  assert.equal((await demo.list()).length, orders.length + 1)
  const repeat = await demo.create(toIntake({
    ...draft, ...contactOf(a), clientId: a.clientId, ...deviceOf(a), kind: 'Гарантийный', originalId: a.id,
  }))
  assert.equal(repeat.id, 1589)
  assert.equal(repeat.clientId, a.clientId)
  assert.equal(repeat.deviceId, a.deviceId)
  assert.equal(directory(await demo.list()).size, directory(orders).size + 1)
  await assert.rejects(demo.create({ ...data, previousId: a.id, clientId: orders[0].clientId }))
})

test('Вкладки различают фактическое место, назначение мастера и ожидание запчасти', async () => {
  const demo = createDemoSource(now)
  const order = await demo.create(toIntake(draft))
  assert.equal(inTab(order, 'У мастера', now), false)
  const away = orders.find(o => o.location === 'У мастера')
  assert.ok(inTab(away, 'У мастера', now))
  const changed = await demo.changeStatus(away.id, 'Ожидает запчасть')
  assert.equal(inTab(changed, 'Ожидают запчасти', now), true)
  assert.equal(inTab(changed, 'У мастера', now), true)
  assert.equal(inTab(orders.find(o => o.master && o.location === o.branch), 'У мастера', now), false)
})
