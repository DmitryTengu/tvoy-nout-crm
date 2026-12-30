import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type Tx, audit } from './db.js'
import { type Staff, allowed } from './auth.js'
import { requireBranch, checked } from './operations.js'
import { findClient, saveClient, clientInclude, toClient } from './clients.js'
import { recordEvents, issue, registerPayment } from './ledger.js'
import { applyCommand } from '../../src/orders/details/operations.ts'
import { recalculate } from '../../src/orders/details/finance.ts'
import { createOrder } from '../../src/orders/demo/create.ts'
import { contactOf } from '../../src/orders/demo/clients.ts'
import type { Order, Intake, Contact } from '../../src/orders/model.ts'
import type { Activity, OrderCommand, Payment, Item } from '../../src/orders/details/types.ts'

const include = {
  client:{include:clientInclude},items:{orderBy:{id:'asc'}},events:{orderBy:{id:'desc'}},
  payments:{orderBy:{at:'desc'}},issues:{include:{items:true},orderBy:{id:'asc'}},
} as const
type Row = Prisma.RepairGetPayload<{include:typeof include}>
const cents = (v:bigint|null)=>v===null ? null : Number(v)

function toOrder(row:Row): Order {
  const {number,client,items,payments,issues,events,created,updated,deadline,closedAt,masterCost,estimate,
    intakeContact,branch,kind,status,location,prints,...fields} = row
  const advance=payments.find(p=>p.advance)
  return recalculate({
    ...fields,id:number,...contactOf(toClient(client)),intakeContact:intakeContact as unknown as Contact,
    created:+created,updated:+updated,deadline:+deadline,closedAt:closedAt && +closedAt,
    masterCost:cents(masterCost),estimate:cents(estimate),branch:branch as Order['branch'],kind:kind as Order['kind'],
    status:status as Order['status'],location:location as Order['location'],prints:prints as Order['prints'],
    attachments:[],advance:Number(advance?.amount ?? 0),payment:(advance?.method ?? '') as Order['payment'],
    items:items.map(i=>({id:i.id,name:i.name,type:i.type as Item['type'],quantity:i.quantity,months:i.months,
      employee:i.employee,price:Number(i.price),discount:Number(i.discount),unitCost:Number(i.unitCost)})),
    payments:payments.filter(p=>!p.advance).map(p=>({
      amount:Number(p.amount),at:+p.at,method:p.method as Payment['method'],by:p.by,
    })),
    issues:issues.map(i=>({by:i.by,at:+i.at,items:i.items.map(w=>({
      id:w.id,name:w.name,months:w.months,until:w.until && w.until.toISOString().slice(0,10).split('-').reverse().join('.'),
    }))})),
    activity:events.filter(e=>e.kind!=='deadline').map(e=>e.data as unknown as Activity),
    history:events.filter(e=>e.kind==='deadline').map(e=>e.data as Order['history'][number]),
    total:0,cost:0,debt:0,margin:0,
  })
}

export async function visibleOrders(tx:Tx,actor:Staff) {
  const rows=await tx.repair.findMany({where:{branch:{in:actor.branches}},include,orderBy:{number:'desc'}})
  const ids=new Set(rows.map(r=>r.number))
  return rows.map(row=>{
    const order=toOrder(row)
    if (!ids.has(order.previousId ?? 0)) order.previousId=null
    if (!ids.has(order.originalId ?? 0)) order.originalId=null
    if (!allowed(actor,'COST')) {
      order.masterCost=null
      order.items=order.items.map(i=>({...i,unitCost:0}))
      order.cost=0
      order.activity=order.activity.map(e=>e.kind==='master'
        ? {by:e.by,at:e.at,text:'Обновлены условия внешнего мастера'} : e)
    }
    if (!allowed(actor,'MARGIN')) order.margin=0
    return order
  })
}

function values(o:Order) {
  const {branch,manager,technician,master,masterCost,device,brand,model,serial,appearance,accessories,issue,
    diagnosis,notes,message,estimate,location,status,kind,prints,pinnedCommentId,previousId,originalId} = o
  return {branch,manager,technician,master,masterCost,device,brand,model,serial,appearance,accessories,issue,
    diagnosis,notes,message,estimate,location,status,kind,prints,pinnedCommentId,previousId,originalId,
    deadline:new Date(o.deadline),closedAt:o.closedAt ? new Date(o.closedAt):null,updated:new Date(o.updated)}
}

export async function receive(tx:Tx,actor:Staff,data:Intake,key:string) {
  requireBranch(actor,data.branch)
  if (data.advance && !allowed(actor,'PAY')) throw new ForbiddenException()
  const clientId=data.clientId ?? await saveClient(tx,actor,{contact:contactOf(data),flagged:false,note:''})
  const client=await findClient(tx,clientId)
  if (!client.phone) throw new BadRequestException()
  const related=await tx.repair.findMany({where:{clientId,branch:{in:actor.branches},
    number:{in:[data.originalId ?? 0,data.previousId ?? 0]}},include})
  const now=Date.now()
  const order=checked(()=>createOrder({...data,...contactOf(client),clientId},related.map(toOrder),0,now,clientId,actor.name))
  const deviceId=order.deviceId || (await tx.device.create({data:{clientId}})).id
  const saved=await tx.repair.create({data:{
    ...values(order),clientId,deviceId,created:new Date(now),acceptedBy:actor.name,intakeContact:{...contactOf(client)},
  }})
  await recordEvents(tx,actor,saved.id,order)
  if (data.advance && data.payment) await registerPayment(tx,actor,saved.id,key,{
    amount:data.advance,at:now,by:actor.name,method:data.payment,
  },true)
  await audit(tx,actor.id,'order.create','repair:'+saved.id,{number:saved.number,clientId,branch:data.branch})
  return saved.number
}

export async function change(tx:Tx,actor:Staff,number:number,cmd:OrderCommand,
  request:{version?:number;clientVersion?:number;key:string}) {
  const row=await tx.repair.findFirst({where:{number,branch:{in:actor.branches}},include})
  if (!row) throw new NotFoundException()
  if (request.version!==row.version) throw new ConflictException()
  if (cmd.type==='reopen' && !allowed(actor,'REOPEN')) throw new ForbiddenException()
  if (cmd.type==='pay' && !allowed(actor,'PAY')) throw new ForbiddenException()
  const old=toOrder(row)
  if (cmd.type==='additional') {
    requireBranch(actor,cmd.data.branch)
    if (!allowed(actor,'COST')) {
      if (cmd.data.masterCost!==null) throw new ForbiddenException()
      cmd.data.masterCost=cmd.data.master===old.master?old.masterCost:null
    }
  }
  if (cmd.type==='item' && !allowed(actor,'COST')) {
    if (cmd.item.unitCost) throw new ForbiddenException()
    cmd.item.unitCost=old.items.find(i=>i.id===cmd.item.id)?.unitCost ?? 0
  }
  const masters=cmd.type==='additional' ? await tx.externalMaster.findMany() : []
  const next=checked(()=>applyCommand(old,cmd,Date.now(),actor.name,masters,allowed(actor,'REOPEN')))
  const repairId=row.id
  const changed=await tx.repair.updateMany({where:{id:repairId,version:row.version},
    data:{...values(next),version:{increment:1}}})
  if (!changed.count) throw new ConflictException()
  if (cmd.type==='contact') {
    const c=toClient(row.client)
    await saveClient(tx,actor,{contact:cmd.data,flagged:!!c.warning?.active,note:c.warning?.note??''},row.clientId,request.clientVersion)
  }
  if (cmd.type==='pay') await registerPayment(tx,actor,repairId,request.key,next.payments[0])
  if (cmd.type==='item') {
    const item=cmd.item.id ? next.items.find(i=>i.id===cmd.item.id)! : next.items.at(-1)!
    await tx.orderItem.upsert({where:{repairId_id:{repairId,id:item.id}},create:{repairId,...item},update:item})
  }
  if (cmd.type==='remove') await tx.orderItem.delete({where:{repairId_id:{repairId,id:cmd.id}}})
  if (next.issues.length>old.issues.length) await issue(tx,repairId,next.issues.at(-1)!)
  await recordEvents(tx,actor,repairId,next,old)
  await audit(tx,actor.id,'order.'+cmd.type,'repair:'+repairId,{
    number,version:row.version+1,status:next.status,location:next.location,total:next.total,
    ...(cmd.type==='reopen' && {reason:cmd.reason ?? ''}),
    ...(cmd.type==='item' || cmd.type==='remove' ? {before:old.items.map(i=>({...i})),after:next.items.map(i=>({...i}))} : {}),
  })
  return number
}
