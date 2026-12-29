import { ChevronDown, LockKeyhole } from 'lucide-react'
import { closed } from '../query'
import { statuses, statusColors, type Order, type Status } from '../model'

export function StatusSelect({ order, change, pending }: {
  order: Order
  change: (id: number, status: Status) => void
  pending: boolean
}) {
  const locked = closed(order)
  return <label className="status" data-color={statusColors[order.status]}
    title={locked ? 'Выданный заказ закрыт для изменений' : order.status}>
    <span>{order.status}</span>{locked ? <LockKeyhole /> : <ChevronDown />}
    <select aria-label={'Статус заказа №' + order.id} value={order.status} disabled={pending || locked}
      onChange={e => change(order.id, e.target.value as Status)}>
      {statuses.map(status => <option key={status}>{status}</option>)}
    </select>
  </label>
}
