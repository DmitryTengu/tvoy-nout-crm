import { z } from 'zod'
import { branches } from '../../src/branches/branches.ts'
import { statuses,locations } from '../../src/orders/model.ts'
import { paymentMethods,clientTypes,documents,orderTypes } from '../../src/orders/demo/catalogs.ts'
import { validateContact } from '../../src/orders/intake/validation.ts'

const text = z.string().trim().max(2000)
const short = text.max(160)
const required = short.min(1)
const number = z.int().positive().max(2147483647)
const money = z.int().min(0).max(999999999999)
const contact = z.strictObject({
  clientType:z.enum(clientTypes),client:required,phone:required,extraPhone:short,email:short,
  referral:short,address:short,comment:text,unp:short,contact:short,legalAddress:short,requisites:text,
}).refine(data=>!Object.keys(validateContact(data)).length)
export const edit = z.strictObject({ contact, flagged:z.boolean(), note:text.max(1000) })
const equipment = {
  device:required,serial:short,brand:short,model:short,issue:text.min(1),appearance:text,
  accessories:text.min(1),estimate:money.nullable(),notes:text,message:text,
}
const assignment = { branch:z.enum(branches),kind:z.enum(orderTypes),manager:required,technician:short }
export const intake = contact.safeExtend({
  ...equipment,...assignment,clientId:number.nullable(),previousId:number.nullable(),originalId:number.nullable(),
  advance:money,payment:z.union([z.enum(paymentMethods),z.literal('')]),
  prints:z.array(z.enum(documents)).max(3),attachments:z.tuple([]),
}).refine(d=>Boolean(d.advance)===Boolean(d.payment) && (!d.originalId || d.kind==='Гарантийный'))
export const envelope = z.strictObject({
  key:z.uuid(), version:number.optional(), clientVersion:number.optional(), data:z.unknown(),
})
export const command = z.discriminatedUnion('type',[
  z.strictObject({type:z.literal('status'),status:z.enum(statuses)}),
  z.strictObject({type:z.literal('reopen'),status:z.enum(statuses),reason:text.optional()}),
  z.strictObject({type:z.literal('comment'),text:text.min(1)}),
  z.strictObject({type:z.literal('pin'),commentId:number.nullable()}),
  z.strictObject({type:z.literal('pay'),amount:money.positive(),method:z.enum(paymentMethods)}),
  z.strictObject({type:z.literal('contact'),data:contact}),
  z.strictObject({type:z.literal('device'),data:z.strictObject({...equipment,diagnosis:text})}),
  z.strictObject({type:z.literal('additional'),data:z.strictObject({
    ...assignment,deadline:z.int().min(1).max(253402300799999),location:z.enum(locations),
    master:z.uuid().nullable(),masterCost:money.nullable(),reason:text.optional(),
  })}),
  z.strictObject({type:z.literal('remove'),id:number}),
  z.strictObject({type:z.literal('item'),item:z.strictObject({
    id:number.or(z.literal(0)),name:required,type:z.enum(['Работа','Товар']),employee:short,
    quantity:number.max(9999),months:z.int().min(0).max(120),price:money,discount:money,unitCost:money.default(0),
  })}),
])
