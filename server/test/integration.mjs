import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initialDraft,toIntake } from '../dist/src/orders/intake/validation.js'
import { contactOf } from '../dist/src/orders/demo/clients.js'
import { projectClients,matchesClient } from '../../src/clients/history.ts'
import { standardDeadline } from '../dist/src/orders/calendar.js'

const url=process.env.TEST_API
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !process.env.TEST_OWNER_SECRET) {
  throw Error('Требуется локальная тестовая БД и тестовый владелец')
}
function agent() {
  let cookie=''
  return async (path,body,status=body ? 201:200,method=body?'POST':'GET',csrf=true)=>{
    const res=await fetch(url+'/api/'+path,{method,headers:{
      Cookie:cookie,Origin:process.env.APP_ORIGIN,'Content-Type':'application/json',...(csrf?{'X-CRM':'1'}:{}),
    },body:body && JSON.stringify(body)})
    assert.equal(res.status,status,path+' '+res.status)
    if (path==='auth/login' && status===200) {
      const header=res.headers.get('set-cookie')
      assert.match(header,/HttpOnly/)
      assert.match(header,/SameSite=Strict/)
      cookie=header.split(';')[0]
    }
    return status===204 ? null : res.json()
  }
}
const op=(data,version)=>({data,version,key:randomUUID()})
const point='Пушкинская', other='Михалова'
const token=randomUUID()
const form=toIntake({...initialDraft(point),client:'Проверка '+token.slice(0,6),phone:'+375 (00) 000-00-01',
  manager:'Владелец Тест',device:'ПК',issue:'Демо',accessories:'Кабель',advance:'5',payment:'Наличные'})

test('PostgreSQL и API. Изоляция, конкурентная приёмка, платежи, выдача и отзыв сессии',async()=>{
  const admin=agent(), staff=agent()
  await admin('snapshot',undefined,401)
  const credentials={login:'owner',password:process.env.TEST_OWNER_SECRET}
  await admin('auth/login',credentials,403,'POST',false)
  const me=await admin('auth/login',credentials,200)
  assert.equal(me.role,'OWNER')
  const login='test-'+token, password=randomUUID()
  const rights={permissions:['PAY'],branches:[point],blocked:false}
  const employee=await admin('users',{...rights,name:'Сотрудник Тест',login,password})
  assert.ok(!('hash' in employee))
  await staff('auth/login',{login,password},200)
  await staff('users',undefined,403)
  await staff('audit',undefined,403)
  const contact=contactOf(form)
  const {id:clientId}=await staff('clients',op({contact,flagged:true,note:'Тест'}))
  const client=async()=> (await staff('snapshot')).clients.find(c=>c.clientId===clientId)
  assert.ok((await client()).warning.active)
  await staff('clients/'+clientId,op({contact,flagged:false,note:''},1),200,'PATCH')
  assert.equal((await client()).warning.active,false)
  await staff('clients/'+clientId,op({contact,flagged:true,note:'Тест'},1),409,'PATCH')
  const incoming={...form,clientId}
  await staff('orders',op({...incoming,branch:other}),403)
  const before=(await admin('snapshot')).clients.length
  await admin('orders',op({...form,previousId:2147483647}),400)
  assert.equal((await admin('snapshot')).clients.length,before)
  const request=op(form)
  const ids=await Promise.all([request,request,...Array.from({length:4},()=>op(incoming))].map(async b=>(await admin('orders',b)).id))
  assert.equal(ids[0],ids[1])
  assert.equal(new Set(ids).size,5)
  const id=ids[2]
  const hidden=await admin('orders',op({...incoming,branch:other,serial:token}))
  await staff('orders/'+hidden.id,undefined,404)
  await staff('orders/'+hidden.id+'/commands',op({type:'comment',text:'Тест'},1),404)
  const denied=projectClients(await staff('snapshot')).find(c=>c.clientId===clientId)
  assert.equal(denied.count,4)
  assert.equal(denied.paid,2000)
  assert.equal(matchesClient(denied,token),false)
  const read=()=>admin('orders/'+id)
  const route='orders/'+id+'/commands'
  const send=async data=>admin(route,op(data,(await read()).version))
  const initial=await read()
  assert.equal(initial.deadline,standardDeadline(initial.created,point))
  const master=await admin('masters',{name:'Мастер Тест',specialty:'ПК',archived:false})
  await send({type:'additional',data:{manager:form.manager,technician:'',kind:form.kind,branch:point,
    deadline:initial.deadline+60000,master:master.id,masterCost:700,location:'У мастера'}})
  const item={id:0,type:'Работа',name:'Ручная работа',employee:'',price:3000,quantity:1,months:4,discount:0,unitCost:0}
  await send({type:'item',item})
  const redacted=await staff('orders/'+id)
  assert.equal(redacted.masterCost,null)
  assert.equal(redacted.margin,0)
  assert.ok(!JSON.stringify(redacted.activity).includes('7,00 BYN'))
  const pay=op({type:'pay',amount:1000,method:'Наличные'},redacted.version)
  await Promise.all([staff(route,pay),staff(route,pay)])
  assert.equal((await read()).payments.length,1)
  await staff(route,{...pay,data:{...pay.data,amount:500}},409)
  await staff(route,op(pay.data,pay.version),409)
  await send({...pay.data,amount:1500})
  assert.equal((await read()).debt,0)
  await send({type:'status',status:'Выдан'})
  const done=await read()
  assert.equal(done.issues[0].items[0].months,4)
  const reopen={type:'reopen',status:'В ремонте',reason:'Повторная проверка'}
  await staff(route,op(reopen,done.version),403)
  await send(reopen)
  const after=await read()
  for (const k of ['id','location','payments','issues','masterCost','cost','margin']) assert.deepEqual(after[k],done[k])
  await send({type:'status',status:'Выдан'})
  assert.equal((await read()).issues[1].items.length,0)
  assert.ok((await admin('audit')).some(a=>a.action==='order.reopen' && a.details.reason===reopen.reason))
  await admin('users/'+employee.id,{...rights,blocked:true},200,'PATCH')
  await staff('snapshot',undefined,401)
  await admin('auth/logout',{},204)
  await admin('snapshot',undefined,401)
})
