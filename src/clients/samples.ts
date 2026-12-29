import { currentUser } from '../app/user.ts'
import { referrals } from '../orders/demo/catalogs.ts'
import { contactOf, emptyContact } from '../orders/demo/clients.ts'
import type { Order } from '../orders/model.ts'
import type { Client } from './model.ts'

const names = ['Виктор', 'Артём', 'Кирилл', 'Игорь', 'Вадим', 'Максим', 'Антон', 'Олег', 'Илья', 'Егор']
const surnames = ['Речной', 'Ветров', 'Кленов', 'Северный', 'Лучев', 'Романов', 'Майский', 'Орлов', 'Соснов', 'Садовый']
const notes = ['Перед началом работ согласовать стоимость письменно.', 'Обязательно согласовать дополнительные работы.',
  'Перед приёмкой уточнить условия обслуживания.']

export function sampleContact(index: number) {
  // У первых десяти ровно одно обращение, ещё десять записей без заказов.
  const i = index
  const clientId = 2000 + i
  const person = names[i % 10] + ' ' + surnames[Math.floor(i / 10)]
  const company = i % 13 === 0
  const sole = !company && i % 9 === 0
  const client = company ? 'ООО «Демонстрационная мастерская вычислительной техники № ' + i + '»'
    : sole ? 'ИП ' + person : person
  const phone = String(i === 11 ? 2010 : clientId)
  return {
    ...emptyContact, clientId, client, clientType: company ? 'Компания' as const : sole ? 'ИП' as const : emptyContact.clientType,
    phone: '+375 (00) 000-' + phone.slice(0, 2) + '-' + phone.slice(2),
    email: 'demo' + clientId + '@example.invalid', referral: referrals[i % referrals.length],
    unp: company || sole ? '00000' + clientId : '', contact: company ? person : '',
  }
}

export function seedClients(orders: Order[], now: number) {
  const map = new Map<number, Client>()
  const day = 86400000
  function add(data: ReturnType<typeof sampleContact>, created: number) {
    const id = data.clientId
    const flagged = [1586, 1580, 1577, 2011, 2021, 2095].includes(id)
    const updated = created + 3600000
    map.set(id, { ...data, created, updated,
      comment: ['', 'Связаться после диагностики', '', 'Предпочитает сообщения', '', 'Позвонить перед выдачей', ''][id % 7],
      warning: flagged ? { active: true, by: currentUser, at: updated, note: notes[id % notes.length] } : undefined })
  }
  for (const order of orders.toSorted((a, b) => a.created - b.created)) {
    if (!map.has(order.clientId)) add({ ...contactOf(order), clientId: order.clientId }, order.created - day)
  }
  for (let i = 90; i < 100; i++) add(sampleContact(i), now - (101 - i) * day)
  return map
}
