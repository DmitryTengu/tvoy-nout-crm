import test from 'node:test'
import assert from 'node:assert/strict'
import { allBranches } from '../src/branches/branches.ts'
import { createDemoSource } from '../src/orders/demo/source.ts'
import { fixtures } from '../src/orders/demo/fixtures.ts'
import { matches, filterOrders, sortOrders, emptyFilters, inTab } from '../src/orders/query.ts'
import { date, time, money, dateKey, phoneDigits } from '../src/shared/format.ts'
import { defaults, readColumns, readSort, defaultSort } from '../src/orders/table/columns.ts'

const now = Date.parse('2026-12-16T21:15:00Z')
const rows = fixtures(now)

test('Все поля быстрого поиска, регистр, отсутствие совпадений', () => {
  const item = rows[0]
  for (const q of ['1587', '№ 1587', ' #1587 ', 'мария', 'КОВАЛЬ', 'lenovo', 'ideaPAD 5', 'Lenovo IdeaPad', 'demo-1587']) {
    assert.ok(matches(item, q), q)
  }
  assert.ok(matches(rows[1], rows[1].serial))
  assert.ok(!matches(item, 'неизвестное устройство'))
})

test('Поиск по демонстрационному телефону в местном и международном формате', () => {
  for (const q of ['+375 (00) 000-15-87', '375000001587', '8 (000) 000-15-87', '00 000 15 87']) {
    assert.equal(phoneDigits(q), '375000001587')
    assert.ok(matches(rows[0], q))
  }
  assert.ok(!matches(rows[0], '+375 (00) 000-15-86'))
})

test('Пересечение филиала, статуса и периода приёма в Минске', () => {
  const item = rows[2]
  const day = dateKey(item.created)
  const filters = { from: day, to: day, status: item.status }
  const filter = (branch, changes = {}) => filterOrders([item], branch, { ...filters, ...changes }, '')
  assert.deepEqual(filter('Пушкинская'), [item])
  assert.deepEqual(filter('Михалова'), [])
  assert.deepEqual(filter(allBranches, { status: 'Выдан' }), [])
  assert.deepEqual(filter(allBranches, { repair: 'Модульный' }), [item])
  assert.deepEqual(filter(allBranches, { to: '2026-12-01' }), [])
  assert.deepEqual(filter(allBranches, { from: '2026-12-31' }), [])
  assert.deepEqual(filterOrders(rows, allBranches, emptyFilters, ''), rows)
})

test('Форматы BYN, минская полночь и переход года', () => {
  assert.equal(money(15000), '150,00')
  assert.equal(money(5), '0,05')
  assert.equal(date(now), '17.12.2026')
  assert.equal(time(now), '00:15')
  assert.equal(dateKey(Date.parse('2026-12-31T21:00:00Z')), '2027-01-01')
})

test('Числовая сортировка не меняет исходный список, выданный заказ не просрочен', () => {
  const asc = sortOrders(rows, { key: 'total', ascending: true })
  assert.equal(asc[0].total, 0)
  assert.equal(asc.at(-1).total, 34000)
  assert.equal(rows[0].id, 1587)
  const late = { ...rows[2], deadline: now - 1 }
  assert.ok(inTab(late, 'Просрочены', now))
  assert.ok(!inTab({ ...late, status: 'Выдан' }, 'Просрочены', now))
})

test('Повреждённые предпочтения и дубли столбцов сбрасываются', () => {
  assert.equal(defaults.length, 21)
  assert.deepEqual(readColumns(defaults), defaults)
  assert.equal(readColumns(defaults.with(2, defaults[1])), defaults)
  assert.equal(readColumns(null), defaults)
  assert.equal(readSort({ key: 'phone', ascending: true }), defaultSort)
})

test('Создание и смена статуса в памяти не перемещают устройство', async () => {
  const demo = createDemoSource(now)
  const data = { branch: 'Михалова', client: 'Демо', phone: '', brand: 'A', model: 'B', device: 'ПК', issue: 'Тест' }
  const order = await demo.create(data)
  assert.equal(order.id, 1588)
  const changed = await demo.changeStatus(order.id, 'В ремонте')
  assert.equal(changed.location, order.location)
  assert.equal((await demo.list())[0].status, 'В ремонте')
  await assert.rejects(demo.changeStatus(-1, 'Новый'))
  assert.equal((await createDemoSource(now).list()).length, rows.length)
})

test('Старый столбец исключается без потери ширины, порядка и видимости остальных', () => {
  const expected = defaults.with(1, defaults[3]).with(3, { ...defaults[1], width: 257, visible: false })
  const legacy = expected.toSpliced(1, 0, { key: 'repair', visible: true, width: 170 })
  assert.deepEqual(readColumns(legacy), expected)
  assert.equal(readSort({ key: 'repair', ascending: true }), defaultSort)
  const valid = { key: 'master', ascending: false }
  assert.deepEqual(readSort(valid), valid)
})
