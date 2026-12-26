import { branches } from '../../branches/branches.ts'
import type { Order, Status } from '../model.ts'

const clients = [
  'Мария Коваль', 'Андрей Лисов', 'Елена Новик', 'Иван Громов', 'Анна Волкова',
  'Максим Орлов', 'Софья Левина', 'Олег Мирный', 'Юлия Белова', 'Павел Соколов',
  'Вера Летняя', 'Илья Мельник', 'Татьяна Светлая', 'Кирилл Осин', 'Сергей Маков',
  'Алина Речная', 'Дмитрий Полянский', 'Ирина Дрозд', 'Вадим Лунёв', 'Наталья Зорина',
]
const devices = [
  ['Ноутбук', 'Lenovo', 'IdeaPad 5', 'Не включается после зарядки'],
  ['Смартфон', 'Apple', 'iPhone 13', 'Замена дисплея'],
  ['Ноутбук', 'ASUS', 'VivoBook 15', 'Перегрев и шум вентилятора'],
  ['Планшет', 'Samsung', 'Galaxy Tab S8', 'Не заряжается'],
  ['Телевизор', 'LG', '43UP7500', 'Нет изображения, звук есть'],
  ['Смартфон', 'Xiaomi', 'Redmi Note 12', 'Замена разъёма питания'],
  ['Ноутбук', 'Apple', 'MacBook Air M1', 'Попала жидкость на клавиатуру'],
  ['Монитор', 'Dell', 'P2422H', 'Мерцание экрана'],
  ['Компьютер', 'HP', 'ProDesk 400', 'Не загружается система'],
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
const technicians = ['Павел В.', 'Роман Д.', 'Никита Л.', 'Роман Д.', 'Павел В.', 'Артём Б.']
const amounts = [8500, 15000, 12000, 9550, 21000, 6500, 34000, 11000, 7500, 4800, 26000, 0, 18000]
const hour = 3600000
const demoPhone = (id: number) => '+375 (00) 000-' + String(id).padStart(4, '0').slice(-4).replace(/(..)(..)/, '$1-$2')

export function fixtures(now: number): Order[] {
  return Array.from({ length: 60 }, (_, i) => {
    const id = 1587 - i
    const branch = branches[Math.floor(i / 2) % branches.length]
    const [device, brand, model, issue] = devices[i % devices.length]
    const status = stages[i % stages.length]
    const issued = status === 'Выдан'
    const external = ['В ремонте', 'Ожидает согласования', 'Проверка'].includes(status) && i % 3 !== 0
    const master = external ? 'Мастер ' + (1 + i % 3) : ''
    const sent = external && status !== 'Проверка'
    const withMaster = sent && i % 2 === 0
    const location = sent ? (i % 2 ? 'Передано курьеру' : 'Плата у внешнего мастера, корпус — ' + branch)
      : issued ? 'У клиента' : branch
    const created = now - (8 + 31 * (i % 6)) * 60000 - Math.floor(i / 6) * 24 * hour
    const updated = status === 'Новый' ? created : Math.max(created, now - (8 + 21 * i) * 60000)
    const deadline = created + (i % 7 === 2 ? 1 : 4 + i % 4) * 24 * hour
    const total = ['Отказ от ремонта', 'Без ремонта'].includes(status) ? 0 : amounts[i % amounts.length]
    const cost = Math.round(total * (external ? 60 : 35) / 100)
    return {
      id, created, updated, deadline, branch, status, device, brand, model, issue, master, location, withMaster,
      client: clients[i % clients.length], phone: demoPhone(id),
      repair: external ? 'Компонентный' : status === 'Новый' ? 'Не определён' : 'Модульный',
      manager: managers[i % managers.length],
      technician: status === 'Новый' ? '' : technicians[i % technicians.length],
      appearance: ['Без повреждений', 'Царапины на корпусе', 'Следы использования'][i % 3],
      serial: device === 'Смартфон' ? '00000000000' + id : 'DEMO-' + id,
      accessories: i % 2 ? 'Без аксессуаров' : 'Кабель питания',
      total, cost, margin: total - cost, debt: issued ? 0 : Math.max(0, total - i % 3 * 1500),
    }
  })
}
