import { ConflictException, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { audit, type Tx } from './db.js'
import type { Staff } from './auth.js'
import type { Client, Edit } from '../../src/clients/model.ts'
import { emptyContact } from '../../src/orders/demo/clients.ts'

export const clientInclude = { contact:true, phones:{orderBy:{position:'asc'}}, warning:true } as const
type Row = Prisma.ClientGetPayload<{include:typeof clientInclude}>
export function toClient(row:Row): Client {
  const {warning:w,contact:c} = row
  return {
    ...emptyContact,...c, clientId:row.id,version:row.version, client:row.name,clientType:row.type as Client['clientType'],
    phone:row.phones.find(p=>p.position===0)?.value ?? '', extraPhone:row.phones.find(p=>p.position===1)?.value ?? '',
    created:+row.created, updated:+row.updated,
    warning:w ? {active:w.active,note:w.note,by:w.by,at:+w.at} : undefined,
  }
}
export async function findClient(tx:Tx,id:number) {
  const row = await tx.client.findUnique({where:{id},include:clientInclude})
  if (!row) throw new NotFoundException()
  return toClient(row)
}
export async function saveClient(tx:Tx,actor:Staff,input:Edit,id?:number,version?:number) {
  const {client:name,clientType:type,phone,extraPhone,...details} = input.contact
  if (type==='Физическое лицо') Object.assign(details,{contact:'',unp:'',legalAddress:'',requisites:''})
  const data = {name,type,updated:new Date()}
  const current = id ? await findClient(tx,id) : null
  let clientId:number
  if (current) {
    if (version!==current.version) throw new ConflictException()
    clientId=current.clientId
    const saved=await tx.client.updateMany({where:{id:clientId,version},data:{...data,version:{increment:1}}})
    if (!saved.count) throw new ConflictException()
  } else {
    clientId=(await tx.client.create({data})).id
  }
  await tx.contact.upsert({where:{clientId},create:{clientId,...details},update:details})
  // Два редактируемых номера. Телефоны из будущего импорта с позициями 2+ сохраняются.
  await tx.phone.deleteMany({where:{clientId,position:{in:[0,1]}}})
  await tx.phone.createMany({data:[phone,extraPhone].map((value,position)=>({value,position,clientId})).filter(p=>p.value)})
  const target='client:'+clientId
  await audit(tx,actor.id,current?'client.update':'client.create',target,{
    fields:Object.keys(input.contact).filter(k=>current?.[k as keyof Edit['contact']]!==input.contact[k as keyof Edit['contact']]),
  })
  const note=input.flagged ? input.note : ''
  if (!!current?.warning?.active!==input.flagged || (current?.warning?.note ?? '')!==note) {
    const warning = {active:input.flagged,note,by:actor.name,at:new Date()}
    await tx.warning.upsert({where:{clientId},create:{...warning,clientId},update:warning})
    await audit(tx,actor.id,'client.warning',target,{active:input.flagged})
  }
  return clientId
}
