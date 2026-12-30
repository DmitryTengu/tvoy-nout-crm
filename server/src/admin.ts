import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { Permission } from '@prisma/client'
import { branches } from '../../src/branches/branches.ts'
import { audit, db } from './db.js'
import { Actor, SessionGuard, profile, requireOwner, type Staff, name, login, password, hashPassword } from './auth.js'

const settings = z.strictObject({
  branches:z.array(z.enum(branches)).min(1).max(branches.length),
  permissions:z.array(z.enum(Permission)).max(4),
  blocked:z.boolean(),
})
const master = z.strictObject({ name, specialty:z.string().trim().max(120), archived:z.boolean() })

@Controller('users')
@UseGuards(SessionGuard)
export class UsersController {
  @Get()
  async list(@Actor() actor:Staff) {
    requireOwner(actor)
    return (await db.user.findMany({include:{branches:true},orderBy:{id:'asc'}})).map(profile)
  }

  @Post()
  async create(@Actor() actor:Staff,@Body() body:unknown) {
    requireOwner(actor)
    const u = settings.extend({name,login,password}).parse(body)
    const hash = await hashPassword(u.password)
    return db.$transaction(async tx => {
      const user = await tx.user.create({data:{
        name:u.name,login:u.login,hash,role:'STAFF',permissions:u.permissions,blocked:u.blocked,
        branches:{create:u.branches.map(branch=>({branch}))},
      },include:{branches:true}})
      await audit(tx,actor.id,'user.create','user:'+user.id,settings.parse({
        permissions:u.permissions,branches:u.branches,blocked:u.blocked,
      }))
      return profile(user)
    })
  }

  @Patch(':id')
  async change(@Actor() actor:Staff,@Param('id',ParseIntPipe) id:number,@Body() body:unknown) {
    requireOwner(actor)
    const {password:replacement,...data} = settings.extend({password:password.optional()}).parse(body)
    const hash = replacement ? await hashPassword(replacement) : undefined
    return db.$transaction(async tx => {
      const changed = await tx.user.updateMany({where:{id,role:'STAFF'},
        data:{hash,permissions:data.permissions,blocked:data.blocked}})
      if (!changed.count) throw new NotFoundException()
      await tx.access.deleteMany({where:{userId:id}})
      await tx.access.createMany({data:data.branches.map(branch=>({branch,userId:id}))})
      await tx.session.deleteMany({where:{userId:id}})
      await audit(tx,actor.id,'user.access','user:'+id,{...data,credentialsChanged:!!hash})
      return {id}
    })
  }
}

@Controller()
@UseGuards(SessionGuard)
export class DirectoryController {
  @Get('branches')
  branches(@Actor() user:Staff) { return user.branches }

  @Get('masters')
  list() { return db.externalMaster.findMany({orderBy:{name:'asc'}}) }

  @Post('masters')
  create(@Actor() actor:Staff,@Body() body:unknown) {
    requireOwner(actor)
    return db.$transaction(async tx=>{
      const row = await tx.externalMaster.create({data:master.parse(body)})
      await audit(tx,actor.id,'master.create','master:'+row.id)
      return row
    })
  }

  @Patch('masters/:id')
  change(@Actor() actor:Staff,@Param('id') id:string,@Body() body:unknown) {
    requireOwner(actor)
    return db.$transaction(async tx=>{
      const row = await tx.externalMaster.update({where:{id:z.uuid().parse(id)},data:master.parse(body)})
      await audit(tx,actor.id,'master.update','master:'+id,{archived:row.archived})
      return row
    })
  }

  @Get('audit')
  audit(@Actor() actor:Staff) {
    requireOwner(actor)
    return db.audit.findMany({take:200,orderBy:{id:'desc'},include:{actor:{select:{name:true}}}})
  }
}
