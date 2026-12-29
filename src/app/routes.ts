import { useSyncExternalStore } from 'react'
import { ChartNoAxesCombined, ClipboardList, CreditCard, UsersRound, Wrench, Package,
  ChartColumn, Settings } from 'lucide-react'

export const pages = [
  { path: 'trends', label: 'Тренды', icon: ChartNoAxesCombined },
  { path: 'orders', label: 'Заказы', icon: ClipboardList },
  { path: 'payments', label: 'Платежи', icon: CreditCard },
  { path: 'clients', label: 'Клиенты', icon: UsersRound },
  { path: 'services', label: 'Услуги', icon: Wrench },
  { path: 'stock', label: 'Склад', icon: Package },
  { path: 'reports', label: 'Отчёты', icon: ChartColumn },
  { path: 'settings', label: 'Настройки', icon: Settings },
]

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}
function currentPage() {
  return pages.find(page => '#/' + page.path === location.hash.split('/').slice(0,2).join('/')) ?? pages[1]
}

export function usePage() {
  return useSyncExternalStore(subscribe, currentPage)
}
