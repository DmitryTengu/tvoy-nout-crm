import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common'
import { db } from './db.js'
import { Actor, SessionGuard, type Staff } from './auth.js'
import { clientInclude, saveClient, toClient } from './clients.js'
import { receive, change, visibleOrders } from './orders.js'
import { atomic } from './operations.js'
import { command, edit, intake } from './validation.js'

@Controller()
@UseGuards(SessionGuard)
export class RecordsController {
  @Get('snapshot')
  snapshot(@Actor() u:Staff) {
    return db.$transaction(async tx=>({
      clients:(await tx.client.findMany({include:clientInclude,orderBy:{id:'desc'}})).map(toClient),
      orders:await visibleOrders(tx,u),
      masters:await tx.externalMaster.findMany({orderBy:{name:'asc'}}),
      employees:(await tx.user.findMany({where:{blocked:false,OR:[
        {role:'OWNER'},{branches:{some:{branch:{in:u.branches}}}},
      ]},select:{name:true}})).map(e=>e.name),
    }),{isolationLevel:'RepeatableRead'})
  }
  @Get('orders/:number')
  async getOrder(@Actor() u:Staff,@Param('number',ParseIntPipe) number:number) {
    const order=(await visibleOrders(db,u)).find(o=>o.id===number)
    if (!order) throw new NotFoundException()
    return order
  }
  @Post('clients')
  newClient(@Actor() u:Staff,@Body() body:unknown) {
    return atomic(u,'client',body,(tx,r)=>saveClient(tx,u,edit.parse(r.data)))
  }
  @Patch('clients/:id')
  client(@Actor() u:Staff,@Param('id',ParseIntPipe) id:number,@Body() body:unknown) {
    return atomic(u,'client:'+id,body,(tx,r)=>saveClient(tx,u,edit.parse(r.data),id,r.version))
  }
  @Post('orders')
  receive(@Actor() u:Staff,@Body() body:unknown) {
    return atomic(u,'order',body,(tx,r)=>receive(tx,u,intake.parse(r.data),r.key))
  }
  @Post('orders/:number/commands')
  command(@Actor() u:Staff,@Param('number',ParseIntPipe) number:number,@Body() body:unknown) {
    return atomic(u,'order:'+number,body,(tx,r)=>change(tx,u,number,command.parse(r.data),r))
  }
}
