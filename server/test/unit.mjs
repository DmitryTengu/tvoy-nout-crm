import test from 'node:test'
import assert from 'node:assert/strict'
import { edit,command } from '../dist/server/src/validation.js'
import { emptyContact } from '../dist/src/orders/demo/clients.js'
import { hashPassword,profile,allowed } from '../dist/server/src/auth.js'
import { randomUUID } from 'node:crypto'

test('Авторизация использует Argon2id и случайную соль',async()=>{
  const secret=randomUUID()
  const a=await hashPassword(secret)
  assert.match(a,/^\$argon2id\$/)
  assert.notEqual(a,await hashPassword(secret))
})
test('Сотрудник получает только назначенные права и филиалы',()=>{
  const u=profile({role:'STAFF',hash:'',permissions:['PAY'],branches:[{branch:'Михалова'}]})
  assert.deepEqual(u.branches,['Михалова'])
  assert.ok(allowed(u,'PAY') && !allowed(u,'REOPEN'))
  assert.ok(!('hash' in u))
})
test('Обычный ввод требует телефон и исключает скрытые поля',()=>{
  const c={contact:{...emptyContact,client:'Тест'},flagged:false,note:''}
  assert.ok(!edit.safeParse(c).success)
  c.contact.phone='+375 (00) 000-00-01'
  assert.ok(edit.safeParse(c).success)
  assert.ok(!edit.safeParse({...c,role:'OWNER'}).success)
})
test('Нельзя провести дробные копейки или подменить автора',()=>{
  const data={type:'pay',amount:100,method:'Наличные'}
  assert.ok(command.safeParse(data).success)
  for(const extra of [{amount:1.5},{amount:-10},{by:'Тест'}]) assert.ok(!command.safeParse({...data,...extra}).success)
})
