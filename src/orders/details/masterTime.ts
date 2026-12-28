import type { Order } from '../model.ts'

// Последнее пребывание у мастера. Выезд курьера и прибытие в сервис — отдельные события.
export function masterDuration(order: Order, now: number) {
  const transfers = order.activity.filter(event => event.kind === 'move' && event.step)
  const index = transfers.findIndex(event => event.kind === 'move' && event.step === 'Получено мастером')
  if (index < 0) return null
  const end = index > 0 ? transfers[index - 1].at : now
  return Math.max(0, end - transfers[index].at)
}

export function formatDuration(ms: number | null) {
  if (ms === null) return '—'
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'Менее минуты'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  return [days && days + ' дн.', hours && hours + ' ч', minutes % 60 && minutes % 60 + ' мин'].filter(Boolean).join(' ')
}
