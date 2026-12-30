import { Prisma, PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw Error('Укажите DATABASE_URL')
export const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 8000, max: 8 }),
  transactionOptions: { maxWait: 12000, timeout: 20000 },
})
export type Tx = Prisma.TransactionClient
export function audit(tx: Tx, userId: number, action: string, target: string, details: Prisma.InputJsonObject = {}) {
  return tx.audit.create({ data:{ userId, action, target, details } })
}
