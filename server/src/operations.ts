import { ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common'
import { createHash } from 'node:crypto'
import { db, type Tx } from './db.js'
import { envelope } from './validation.js'
import type { Staff } from './auth.js'
import type { z } from 'zod'

export function checked<T>(work:()=>T) {
  try { return work() } catch { throw new BadRequestException() }
}

export function atomic(actor:Staff, route:string, body:unknown,
  execute:(tx:Tx,request:z.infer<typeof envelope>)=>Promise<number>) {
  const request = envelope.parse(body)
  const {key} = request
  const fingerprint = createHash('sha256').update(JSON.stringify([route,request])).digest('hex')
  return db.$transaction(async tx => {
    // Сериализуем только повторы одного ключа. Откат снимает блокировку и отменяет запись.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`
    const existing = await tx.operation.findUnique({where:{key}})
    if (existing) {
      if (existing.userId!==actor.id || existing.fingerprint!==fingerprint) throw new ConflictException()
      return {id:existing.result}
    }
    await tx.operation.create({data:{key,userId:actor.id,fingerprint,result:0}})
    const result = await execute(tx,request)
    await tx.operation.update({where:{key},data:{result}})
    return {id:result}
  })
}

export function requireBranch(actor:Staff, branch:string) {
  if (!actor.branches.some(b=>b===branch)) throw new ForbiddenException()
}
