import test from 'node:test'
import assert from 'node:assert/strict'
import { phoneDigits } from '../src/shared/format.ts'
import { createDemoSource } from '../src/orders/demo/source.ts'
import { contactOf, emptyContact } from '../src/orders/demo/clients.ts'
import { maskPhone, toIntake } from '../src/orders/intake/validation.ts'
import { projectClients, matchContact, matchesClient, duplicates, coveredDevice, warranties } from '../src/clients/history.ts'
import { startDraft, selection, clearSelection } from '../src/clients/intake.ts'
import { defaultSort, defaults, empty, filter, inTab, readColumns, sortRows } from '../src/clients/table/query.ts'
import { currentUser } from '../src/app/user.ts'
import { standardDeadline } from '../src/orders/calendar.ts'

const now = Date.parse('2026-12-29T11:00:00Z')
const demo = () => createDemoSource(now)
const snapshot = demo().snapshot()
const clients = projectClients(snapshot)
const maria = clients.find(c => c.clientId === 1587)
const data = { ...emptyContact, client: 'Демо', phone: '+375 (00) 000-00-01' }
const edit = { contact: data, flagged: false, note: '' }
const intake = (c, previous) => toIntake({
  ...startDraft('Михалова', c, previous), device: previous?.device ?? 'ПК', accessories: 'Сумка', issue: 'Проверка',
})

test('Каталог согласован с заказами, доступны одиночные и повторные обращения', () => {
  assert.equal(clients.length, 120)
  assert.equal(new Set(clients.map(c => c.clientId)).size, clients.length)
  assert.equal(snapshot.orders.length, 260)
  assert.equal(clients.reduce((sum,c) => sum + c.count,0), 260)
  assert.ok(clients.some(c => c.count === 1))
  assert.ok(clients.some(c => new Set(c.history.map(o => o.branch)).size === 2))
  for (const c of clients) for (const order of c.history) {
    assert.deepEqual(contactOf(order),contactOf(c))
    assert.ok(c.created <= order.created)
  }
})
test('Нормализация белорусских телефонов и поиск по окончанию', () => {
  for (const q of ['+375 (00) 000-15-87','375000001587','80000001587','000001587']) {
    assert.equal(phoneDigits(q),'375000001587')
    assert.ok(matchesClient(maria,q))
  }
  assert.ok(matchesClient(maria,'1587'))
  assert.ok(matchesClient({ ...maria, phone: '+375 (00) 010-77-77' },'7777'))
})
test('Маска приёмки не мешает поиску по последним цифрам обоих телефонов', () => {
  assert.ok(matchContact(maria,maskPhone('1587')))
  assert.ok(matchContact({ ...maria, extraPhone:'+375 (00) 010-77-77' },maskPhone('7777')))
  assert.ok(!matchContact(maria,maskPhone('1586')))
  assert.ok(!matchContact(maria,'+375'))
})
test('Поиск по дополнительному телефону, почте, клиенту, заказу, модели, IMEI и SN', () => {
  for (const q of ['000010000','DEMO1587@EXAMPLE.INVALID','коваль','мАрИя','№ 1587','#1567','Lenovo IdeaPad 5','DEMO-1587','000000000001547']) {
    assert.ok(matchesClient(maria,q),q)
  }
  assert.ok(!matchesClient(maria,'Несуществующий клиент'))
})
test('Дубликаты по обоим телефонам, совпадение имени не объединяет клиентов', () => {
  assert.equal(duplicates(clients,{ ...data,client: maria.client }).length,0)
  assert.equal(duplicates(clients,{ ...data,extraPhone: maria.phone })[0].clientId,maria.clientId)
  assert.equal(duplicates(clients,{ ...data,phone: maria.extraPhone })[0].clientId,maria.clientId)
  assert.equal(duplicates(clients,{ ...data,phone: '+375 (00) 000-20-10' }).length,2)
})
test('Создание клиента без заказов, проверка обязательных полей, отсутствие среднего чека', () => {
  const source = demo()
  assert.throws(() => source.saveClient({ ...edit, contact: emptyContact }))
  const created = source.saveClient(edit)
  const c = projectClients(source.snapshot()).find(r => r.clientId === created.clientId)
  assert.equal(c.count,0)
  assert.equal(c.last,null)
  assert.equal(c.average,null)
  assert.equal(c.paid,0)
  assert.ok(!c.warning)
})
test('Изменение контакта обновляет все заказы, сохраняя первоначальный снимок',async () => {
  const source = demo()
  source.saveClient(edit, maria.clientId)
  const rows = source.snapshot().orders.filter(o => o.clientId === maria.clientId)
  assert.equal(rows.length,3)
  for (const row of rows) {
    assert.equal(row.client,'Демо')
    assert.equal(row.intakeContact.client,maria.client)
  }
  await source.apply(rows[0].id,{ type:'contact',data:{ ...data,client:'Изменён' } })
  assert.ok(source.snapshot().orders.filter(o => o.clientId === maria.clientId).every(o => o.client === 'Изменён'))
})
test('Один клиент обращается в оба филиала, его номер независим от заказов',async () => {
  const source = demo()
  const c = source.saveClient(edit)
  const a = await source.create(intake(c))
  const b = await source.create({ ...intake(c),branch:'Пушкинская' })
  assert.equal(a.clientId,b.clientId)
  assert.notEqual(a.id,b.id)
  assert.equal(source.snapshot().clients.length,121)
})
test('Приёмка подставляет имя и оба контакта без изменения выбранной карточки',async () => {
  const source = demo()
  const draft = startDraft('Михалова',maria)
  assert.deepEqual(contactOf(draft), contactOf(maria))
  const saved = await source.create({ ...intake(maria),client:'Чужое имя' })
  assert.equal(saved.client,maria.client)
})
test('Сброс выбора убирает связь и устройство, сохраняя ручной ввод и аванс', () => {
  const prev = maria.history[0]
  const draft = { ...startDraft('Михалова',maria,prev), issue:'Демо', accessories:'Сумка', advance:'125', model:'Ручной ввод' }
  const clean = { ...draft,...clearSelection(draft,prev) }
  assert.deepEqual(contactOf(clean),emptyContact)
  assert.equal(clean.previousId,null)
  assert.equal(clean.clientId,null)
  assert.equal(clean.serial,'')
  assert.equal(clean.model,'Ручной ввод')
  const manual = { device:'ПК', brand:'Демо', model:'ПК-1', serial:'DEMO-PC' }
  const restored = { ...draft,...clearSelection(draft,prev,manual) }
  assert.equal(restored.serial,manual.serial)
  assert.equal(restored.model,draft.model)
  const other = clients.find(c => c.clientId !== maria.clientId)
  const next = { ...clean,...selection(other) }
  assert.equal(next.clientId,other.clientId)
  assert.equal(next.previousId,null)
  assert.equal(next.issue,'Демо')
  assert.equal(next.accessories,'Сумка')
  assert.equal(next.advance,'125')
  assert.throws(() => selection(other,prev))
})
test('При отсутствии выбора новый клиент создаётся даже при совпадении телефона',async () => {
  const source = demo()
  const order = await source.create({ ...intake(maria),clientId:null })
  assert.notEqual(order.clientId,maria.clientId)
  assert.equal(source.snapshot().clients.length,121)
})
test('Повторная приёмка создаёт новый заказ без старых оплат, статуса, работ и заметок',async () => {
  const source = demo()
  const prev = snapshot.orders.find(o => o.status === 'Выдан' && o.payments.length)
  const c = clients.find(c => c.clientId === prev.clientId)
  const draft = startDraft('Пушкинская',c,prev)
  for (const key of ['device','serial','brand','model']) assert.equal(draft[key],prev[key])
  for (const key of ['issue','accessories','appearance','technician','estimate','notes','message','payment']) assert.equal(draft[key],'')
  const saved = await source.create(intake(c,prev))
  assert.equal(saved.kind,'Платный')
  assert.equal(saved.advance,0)
  assert.equal(saved.total,0)
  assert.equal(saved.master,null)
  assert.equal(saved.status,'Новый')
  assert.equal(saved.deadline,standardDeadline(saved.created,saved.branch))
  assert.equal(saved.deviceId,prev.deviceId)
  assert.notEqual(saved.id,prev.id)
  for (const key of ['payments','items','issues']) assert.deepEqual(saved[key],[])
})
test('Фактические платежи засчитывают предоплату ровно один раз', () => {
  const o = { ...maria.history[0],advance:1001,payment:'Наличные',payments:[{ amount:29,at:now,method:'Наличные',by:'Демо' }] }
  const [c] = projectClients({ clients:[maria],orders:[o] })
  assert.equal(c.paid,1030)
  assert.equal(c.payments.length,2)
  assert.equal(c.average,null)
})
test('Средний чек выданных заказов округляется до целой копейки', () => {
  const orders = [1000,1001,5000].map((total,i) => ({ ...maria.history[i],status:i < 2 ? 'Выдан' : 'В ремонте',total }))
  assert.equal(projectClients({ clients:[maria],orders })[0].average,1001)
})
test('Гарантия по позициям. Совпадения одной модели недостаточно', () => {
  const row = snapshot.orders.find(o => warranties(o,now).length > 1)
  const c = clients.find(c => c.clientId === row.clientId)
  assert.ok(coveredDevice(c,row.id,'',now).length >= 2)
  assert.ok(coveredDevice(c,null,row.serial.toLowerCase(),now).length >= 2)
  assert.equal(coveredDevice(c,null,'',now).length,0)
  assert.equal(coveredDevice(c,row.id,'ДРУГОЙ',now).length,0)
  assert.equal(warranties(row,now+800*86400000).length,0)
  assert.ok(snapshot.orders.some(o => o.issues.some(e => e.items.some(i => i.until)) && !warranties(o,now).length))
})
test('Установка, редактирование и снятие отметки фиксируют автора и время', () => {
  const source = demo()
  const c = source.saveClient({ ...edit,flagged:true,note:'Уточнить' })
  assert.equal(c.warning.by,currentUser)
  assert.equal(c.warning.at,c.updated)
  const next = source.saveClient({ ...edit,flagged:true,note:'Уточнить цену' },c.clientId)
  assert.equal(next.warning.note,'Уточнить цену')
  const end = source.saveClient(edit,c.clientId)
  assert.equal(end.warning.active,false)
  assert.equal(end.warning.note,'')
  assert.equal(end.warning.by,currentUser)
})
test('Предупреждение доступно по связи приёмки, исключено из документа и сообщения',async () => {
  const source = demo()
  const c = source.saveClient({ ...edit,flagged:true,note:'Не печатать' })
  const o = await source.create(intake(c))
  assert.ok(source.snapshot().clients.find(r => r.clientId === o.clientId).warning.active)
  assert.ok(!('warning' in o.intakeContact))
  assert.ok(!JSON.stringify(o).includes('Не печатать'))
  assert.equal(o.message,'')
})
test('Общая база не раскрывает чужой филиал через поиск, оплату, счётчик или прямой запрос',async () => {
  const source = createDemoSource(now,{ clients:true,orders:['Пушкинская'] })
  const restricted = projectClients(source.snapshot())
  assert.equal(restricted.length,clients.length)
  const target = restricted.find(c => c.clientId === 1586)
  const hidden = snapshot.orders.find(o => o.id === 1566)
  assert.equal(hidden.branch,'Михалова')
  assert.equal(target.count,0)
  assert.equal(target.paid,0)
  assert.equal(target.average,null)
  assert.equal(target.last,null)
  assert.equal(matchesClient(target,hidden.serial),false)
  assert.equal(matchesClient(target,'№ 1566'),false)
  assert.ok(!target.history.length && !target.payments.length)
  await assert.rejects(source.apply(hidden.id,{ type:'comment',text:'Проверка' }))
  await assert.rejects(source.create({ ...intake(target),branch:'Пушкинская',previousId:hidden.id }))
})
test('Отдельное право на клиентов закрывает каталог и редактирование контактов',() => {
  const source = createDemoSource(now,{ clients:false,orders:['Михалова'] })
  assert.equal(source.snapshot().clients.length,0)
  assert.throws(() => source.saveClient(edit))
  assert.ok(source.snapshot().orders.every(o => !o.phone))
})
test('Фильтры совместимы с вкладками и поиском. Нулевое количество допустимо',() => {
  const row = clients.find(c => c.count === 0)
  assert.ok(filter(row,{ ...empty,max:'0' },''))
  assert.ok(!filter(row,{ ...empty,lastFrom:'2020-01-01' },''))
  assert.ok(inTab(maria,'Повторные') && inTab(maria,'С активными заказами'))
  assert.ok(filter(maria,{ ...empty,min:'3',type:'Физическое лицо' },'КОВАЛЬ'))
  assert.equal(sortRows(clients,defaultSort)[0].clientId,maria.clientId)
  assert.equal(readColumns(defaults.slice(1)),defaults)
  assert.equal(defaults.length,17)
})
