import { branches } from '../../branches/branches.ts'
import type { Order, Status } from '../model.ts'
import { standardDeadline } from '../calendar.ts'
import { demoClient } from './clients.ts'
import { deadlines } from './create.ts'
import { masters, technicians, documents } from './catalogs.ts'

const devices = [
  ['Ноутбук', 'Lenovo', 'IdeaPad 5', 'Не включается после зарядки'],
  ['Смартфон', 'Apple', 'iPhone 13', 'Замена дисплея'],
  ['Ноутбук', 'ASUS', 'VivoBook 15', 'Перегрев и шум вентилятора'],
  ['Планшет', 'Samsung', 'Galaxy Tab S8', 'Не заряжается'],
  ['Телевизор', 'LG', '43UP7500', 'Нет изображения, звук есть'],
  ['Смартфон', 'Xiaomi', 'Redmi Note 12', 'Замена разъёма питания'],
  ['Ноутбук', 'Apple', 'MacBook Air M1', 'Попала жидкость на клавиатуру'],
  ['Монитор', 'Dell', 'P2422H', 'Мерцание экрана'],
  ['Системный блок', 'HP', 'ProDesk 400', 'Не загружается система'],
  ['Смартфон', 'Google', 'Pixel 8', 'Быстро разряжается'],
  ['Ноутбук', 'Acer', 'Aspire 5', 'Разбита матрица'],
  ['Планшет', 'Apple', 'iPad Air 5', 'Не работает сенсор'],
  ['Ноутбук', 'HP', 'Pavilion 15', 'Замена петель крышки'],
]
const stages: Status[] = [
  'Новый', 'Диагностика', 'В ремонте', 'Готов к выдаче', 'Ожидает согласования',
  'Ожидает запчасть', 'В ремонте', 'Выдан', 'Согласован', 'Диагностика', 'Проверка',
  'Отказ от ремонта', 'Готов к выдаче', 'В ремонте', 'Без ремонта', 'Новый', 'Выдан',
]
const managers = ['Алексей М.', 'Дарья К.', 'Алексей М.', 'Ирина С.', 'Дарья К.']
const amounts = [8500, 15000, 12000, 9550, 21000, 6500, 34000, 11000, 7500, 4800, 26000, 0, 18000]
const hour = 3600000
export function fixtures(now: number): Order[] {
  return Array.from({ length: 60 }, (_, i) => {
    const id = 1587 - i
    const branch = branches[Math.floor(i / 2) % branches.length]
    const warranty = i === 4 || i === 10
    const originalId = warranty ? id - 20 : null
    const deviceId = originalId ?? id
    const [device, brand, model, issue] = devices[(1587 - deviceId) % devices.length]
    const status = i === 24 || i === 30 ? 'Выдан' : stages[i % stages.length]
    const issued = status === 'Выдан'
    const external = ['В ремонте', 'Ожидает согласования', 'Проверка'].includes(status) && i % 3 !== 0
    const master = external ? masters[i % masters.length] : ''
    const sent = external && status !== 'Проверка'
    const withMaster = sent && i % 2 === 0
    const atMaster = i % 4 === 2 ? 'Плата у внешнего мастера, корпус — ' + branch : 'У внешнего мастера'
    const location = withMaster ? atMaster : sent ? 'Передано курьеру' : issued ? 'У клиента' : branch
    const created = now - (8 + 31 * (i % 6)) * 60000 - Math.floor(i / 6) * 24 * hour
    const updated = status === 'Новый' ? created : Math.max(created, now - (8 + 21 * (i % 14) + 2 * i) * 60000)
    const customDeadline = i === 36 || i === 51 ? standardDeadline(created + 3 * 24 * hour, branch) : null
    const reason = customDeadline ? 'Согласовано продление' : ''
    const total = ['Отказ от ремонта', 'Без ремонта'].includes(status) ? 0 : amounts[i % amounts.length]
    const cost = Math.round(total * (external ? 60 : 35) / 100)
    return {
      id, created, updated, customDeadline, reason, ...deadlines(created, { branch, customDeadline, reason }),
      branch, status, device, brand, model, issue, master, location, withMaster,
      ...demoClient(i), deviceId, kind: warranty ? 'Гарантийный' : 'Платный', originalId, previousId: originalId,
      advance: issued ? 0 : Math.min(total, i % 3 * 1500), payment: !issued && total && i % 3 ? 'Наличные' : '',
      notes: '', message: '', estimate: total || null, task: '', transfer: '', prints: [documents[0]], attachments: [],
      repair: external ? 'Компонентный' : status === 'Новый' ? 'Не определён' : 'Модульный',
      manager: managers[i % managers.length],
      technician: status === 'Новый' ? '' : technicians[i % technicians.length],
      appearance: ['Без повреждений', 'Царапины на корпусе', 'Следы использования'][i % 3],
      serial: device === 'Смартфон' ? '00000000000' + deviceId : 'DEMO-' + deviceId,
      accessories: i % 2 ? 'Без аксессуаров' : 'Кабель питания',
      total, cost, margin: total - cost, debt: issued ? 0 : Math.max(0, total - i % 3 * 1500),
    }
  })
}
