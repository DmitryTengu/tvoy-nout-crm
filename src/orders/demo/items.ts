import type { Item } from '../details/types.ts'

type CatalogItem = Pick<Item, 'type' | 'name' | 'unitCost' | 'price' | 'months'>
export const catalog = {
  diagnostics: { type: 'Работа', name: 'Диагностика устройства', unitCost: 0, price: 2500, months: 4 },
  cleaning: { type: 'Работа', name: 'Чистка системы охлаждения', unitCost: 0, price: 6500, months: 4 },
  portRepair: { type: 'Работа', name: 'Ремонт разъёма питания', unitCost: 0, price: 8500, months: 4 },
  osSetup: { type: 'Работа', name: 'Настройка операционной системы', unitCost: 0, price: 4000, months: 4 },
  board: { type: 'Работа', name: 'Ремонт материнской платы', unitCost: 0, price: 12000, months: 4 },
  display: { type: 'Работа', name: 'Замена дисплея', unitCost: 0, price: 7500, months: 4 },
  paste: { type: 'Товар', name: 'Термопаста', unitCost: 800, price: 1800, months: 0 },
  port: { type: 'Товар', name: 'Разъём питания USB-C', unitCost: 1200, price: 2500, months: 6 },
  ssd: { type: 'Товар', name: 'Накопитель SSD 512 ГБ', unitCost: 9500, price: 14500, months: 24 },
  cable: { type: 'Товар', name: 'Кабель питания', unitCost: 700, price: 1500, months: 12 },
  fan: { type: 'Товар', name: 'Вентилятор охлаждения', unitCost: 2900, price: 4800, months: 6 },
  adhesive: { type: 'Товар', name: 'Проклейка дисплея', unitCost: 500, price: 1200, months: 0 },
  backlight: { type: 'Работа', name: 'Ремонт подсветки', unitCost: 0, price: 7500, months: 4 },
  strip: { type: 'Товар', name: 'Лента подсветки', unitCost: 2000, price: 4000, months: 6 },
} satisfies Record<string, CatalogItem>

export const itemCatalog = Object.values(catalog)
