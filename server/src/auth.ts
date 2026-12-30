import { CanActivate, Controller, createParamDecorator, ExecutionContext, Get, HttpCode, HttpException,
  Injectable, Post, Req, Res, Body, UnauthorizedException, ForbiddenException, UseGuards } from '@nestjs/common'
import { createHash, randomBytes } from 'node:crypto'
import type { Request, Response } from 'express'
import { z } from 'zod'
import * as argon2 from 'argon2'
import type { User, Access, Permission } from '@prisma/client'
import { branches } from '../../src/branches/branches.ts'
import { db, audit } from './db.js'

export const login = z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,48}$/)
export const password = z.string().min(12).max(128)
export const name = z.string().trim().min(1).max(80)
export function hashPassword(value: string) {
  return argon2.hash(password.parse(value), { type:argon2.argon2id, memoryCost:65536, timeCost:3, parallelism:1 })
}

export function profile(user: User & { branches: Access[] }) {
  const { id, login, name, role, permissions, blocked } = user
  return { id, login, name, role, permissions, blocked,
    branches: branches.filter(branch => role === 'OWNER' || user.branches.some(a => a.branch === branch)) }
}
export type Staff = ReturnType<typeof profile>
export const allowed = (u:Staff, p:Permission) => u.role === 'OWNER' || u.permissions.includes(p)
export function requireOwner(u:Staff) {
  if (u.role !== 'OWNER') throw new ForbiddenException()
}
export const Actor = createParamDecorator((_:unknown, ctx:ExecutionContext): Staff =>
  ctx.switchToHttp().getResponse<Response>().locals.actor)
const cookie = 'crm_session'
const settings = { httpOnly:true, sameSite:'strict' as const, path:'/api', secure:process.env.NODE_ENV === 'production' }
const digest = (token:string) => createHash('sha256').update(token).digest('hex')
const tokenHash = (req:Request) => digest(req.headers.cookie?.match(/(?:^|; *)crm_session=([\da-f]{64})(?:;|$)/)?.[1] ?? '')

@Injectable()
export class SessionGuard implements CanActivate {
  async canActivate(ctx:ExecutionContext) {
    const http = ctx.switchToHttp()
    const session = await db.session.findUnique({
      where:{ digest:tokenHash(http.getRequest()) }, include:{ user:{ include:{ branches:true } } },
    })
    if (!session || session.expires.getTime() <= Date.now() || session.user.blocked) throw new UnauthorizedException()
    http.getResponse<Response>().locals.actor = profile(session.user)
    return true
  }
}

// Один процесс. Для каждого адреса и логина ограничиваем число дорогих проверок Argon2.
const attempts = new Map<string,{ count:number; until:number }>()
function throttle(key:string) {
  const now = Date.now()
  for (const [k,v] of attempts) if (v.until <= now) attempts.delete(k)
  const entry = attempts.get(key) ?? { count:0, until:now + 60000 }
  attempts.set(key,entry)
  if (++entry.count > 10) throw new HttpException('Слишком много попыток',429)
}

@Controller('auth')
export class AuthController {
  private dummy = hashPassword(randomBytes(32).toString('hex'))

  @Post('login') @HttpCode(200)
  async signIn(@Body() body:unknown, @Req() req:Request, @Res({passthrough:true}) res:Response) {
    throttle('ip:'+req.ip)
    const input = z.strictObject({ login, password:z.string().min(1).max(128) }).parse(body)
    throttle('user:'+input.login)
    const user = await db.user.findUnique({where:{login:input.login},include:{branches:true}})
    const verified = await argon2.verify(user?.hash ?? await this.dummy,input.password)
    if (!verified || !user || user.blocked) throw new UnauthorizedException()
    const token = randomBytes(32).toString('hex')
    const expires = new Date(Date.now()+8*3600000)
    await db.$transaction(async tx => {
      const [active] = await tx.$queryRaw<{hash:string}[]>`SELECT hash FROM "User" WHERE id=${user.id} AND NOT blocked FOR UPDATE`
      if (active?.hash !== user.hash) throw new UnauthorizedException()
      await tx.session.deleteMany({where:{OR:[{expires:{lte:new Date()}},{digest:tokenHash(req)}]}})
      await tx.session.create({data:{digest:digest(token),userId:user.id,expires}})
      await audit(tx,user.id,'login','user:'+user.id)
    })
    res.cookie(cookie,token,{...settings,expires})
    return profile(user)
  }

  @Get('me') @UseGuards(SessionGuard)
  me(@Actor() u:Staff) { return u }

  @Post('logout') @HttpCode(204)
  async logout(@Req() req:Request,@Res({passthrough:true}) res:Response) {
    const where = {digest:tokenHash(req)}
    await db.$transaction(async tx => {
      const session = await tx.session.findUnique({where})
      await tx.session.deleteMany({where})
      if (session) await audit(tx,session.userId,'logout','user:'+session.userId)
    })
    res.clearCookie(cookie,settings)
  }
}
