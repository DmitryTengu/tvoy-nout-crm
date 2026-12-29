import type { Contact, Equipment, Order } from '../model.ts'

const names = [
  'Мария Коваль', 'Андрей Лисов', 'Елена Новик', 'Иван Громов', 'Анна Волкова',
  'Максим Орлов', 'Софья Левина', 'Олег Мирный', 'Юлия Белова', 'Павел Соколов',
  'Вера Летняя', 'Илья Мельник', 'Татьяна Светлая', 'Кирилл Осин', 'Сергей Маков',
  'Алина Речная', 'Дмитрий Полянский', 'Ирина Дрозд', 'Вадим Лунёв', 'Наталья Зорина',
]
export const emptyContact: Contact = {
  clientType: 'Физическое лицо', client: '', phone: '', extraPhone: '', email: '', referral: '',
  address: '', comment: '', unp: '', contact: '', legalAddress: '', requisites: '',
}
export const emptyDevice: Equipment = { device: '', brand: '', model: '', serial: '' }

export function demoClient(index: number) {
  const i = index % names.length
  const company = i === 8
  const sole = i === 16
  const clientId = 1587 - i
  const data: Contact = {
    ...emptyContact, client: company ? 'ООО «Демо Вектор»' : sole ? 'ИП ' + names[i] : names[i],
    clientType: company ? 'Компания' : sole ? 'ИП' : 'Физическое лицо',
    unp: company || sole ? '00000' + clientId : '', contact: company ? names[i] : '',
    legalAddress: company || sole ? 'ул. Примерная, 1' : '',
    phone: '+375 (00) 000-' + String(clientId).replace(/(..)(..)/, '$1-$2'),
    email: 'demo' + clientId + '@example.invalid', referral: 'По рекомендации',
    extraPhone: i === 0 ? '+375 (00) 001-00-00' : '',
  }
  return { ...data, clientId }
}

export function contactOf(order: Contact): Contact {
  const { clientType, client, phone, extraPhone, email, referral, address, comment,
    unp, contact, legalAddress, requisites } = order
  return { clientType, client, phone, extraPhone, email, referral, address, comment,
    unp, contact, legalAddress, requisites }
}

export function deviceOf({ device, serial, brand, model, id }: Order) {
  return { device, serial, brand, model, previousId: id }
}

// Последний снимок для каждого клиента. Один номер телефона может встречаться у нескольких клиентов.
export function directory(orders: Order[]) {
  const clients = new Map<number, { latest: Order; count: number; devices: Order[] }>()
  for (const order of orders.toSorted((a, b) => b.created - a.created || b.id - a.id)) {
    const entry = clients.get(order.clientId) ?? { latest: order, count: 0, devices: [] as Order[] }
    entry.count++
    if (!entry.devices.some(d => d.deviceId === order.deviceId)) entry.devices.push(order)
    clients.set(order.clientId, entry)
  }
  return clients
}

const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е').replace(/[\s()+-]/g, '')

export function findClients(clients: ReturnType<typeof directory>, input: string) {
  const term = normalize(input).replace(/^80(?=\d{9}$)/, '375').replace(/^375(?=\d)/, '')
  if (!term) return []
  return [...clients.values()].filter(({ latest: c }) =>
    [c.client, c.contact, c.unp, c.phone, c.extraPhone].some(v => normalize(v).includes(term)))
}
