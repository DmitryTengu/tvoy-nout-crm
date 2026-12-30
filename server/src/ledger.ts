import { ForbiddenException } from '@nestjs/common'
import { audit, type Tx } from './db.js'
import { allowed, type Staff } from './auth.js'
import type { Order } from '../../src/orders/model.ts'
import type { Payment, Issue } from '../../src/orders/details/types.ts'

export async function registerPayment(tx:Tx, actor:Staff, repairId:string, operationId:string, p:Payment, advance=false) {
  if (!allowed(actor,'PAY')) throw new ForbiddenException()
  await tx.payment.create({data:{...p,at:new Date(p.at),operationId,repairId,advance,userId:actor.id}})
  await audit(tx,actor.id,advance?'advance':'payment','repair:'+repairId,{operationId,amount:p.amount,method:p.method})
}

export async function issue(tx:Tx, repairId:string, entry:Issue) {
  await tx.issuance.create({data:{repairId, by:entry.by, at:new Date(entry.at),
    items:{create:entry.items.map(row=>({...row,until:row.until ? new Date(row.until.split('.').reverse().join('-')) : null}))},
  }})
}

export async function recordEvents(tx:Tx,actor:Staff,repairId:string,order:Order,old?:Order) {
  const events = order.activity.slice(0,order.activity.length-(old?.activity.length ?? 0)).reverse()
  for (const e of events) {
    await tx.event.create({data:{repairId,userId:actor.id,at:new Date(e.at),
      kind:e.kind ?? (e.status?'status':'info'),data:JSON.parse(JSON.stringify(e))}})
  }
  if (order.history.length>(old?.history.length ?? 0)) {
    const entry=order.history[0]
    await tx.event.create({data:{repairId,userId:actor.id,at:new Date(entry.at),kind:'deadline',data:entry}})
  }
}
