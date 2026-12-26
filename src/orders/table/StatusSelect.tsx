import { ChevronDown } from 'lucide-react'
import { statuses, statusColors, type Order, type Status } from '../model'

export function StatusSelect({ order, change, pending }: {
  order: Order
  change: (id: number, status: Status) => void
  pending: boolean
}) {
  return <label className="status" data-color={statusColors[order.status]} title={order.status}>
    <span>{order.status}</span><ChevronDown />
    <select aria-label={'Статус заказа №' + order.id} value={order.status} disabled={pending}
      onChange={e => change(order.id, e.target.value as Status)}>
      {statuses.map(status => <option key={status}>{status}</option>)}
    </select>
  </label>
}
