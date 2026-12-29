import { Clock3 } from 'lucide-react'
import { TableHead } from '../../shared/TableHead'
import type { ReactNode } from 'react'
import { date, time, money } from '../../shared/format'
import { masterName } from '../demo/masters'
import { pendingCost } from '../details/finance'
import { remaining, exact } from '../deadline'
import type { Order, Status } from '../model'
import { fields, isMoney, minWidth, maxWidth, type Field, type Column, type Sort } from './columns'
import { StatusSelect } from './StatusSelect'

interface Props {
  mobile: boolean
  rows: Order[]
  columns: Column[]
  sort: Sort
  now: number
  pending: boolean
  onSort: (key: Field) => void
  onResize: (key: Field, width: number) => void
  onStatus: (id: number, next: Status) => void
  open: (id: number) => void
}

const badgeColors: Record<string, string> = {
  'Алексей Миронов': 'green', 'Алексей М.': 'green', 'Дарья К.': 'purple', 'Ирина С.': 'orange',
  'Павел В.': 'blue', 'Роман Д.': 'teal', 'Никита Л.': 'yellow', 'Артём Б.': 'sky',
}
function Employee({ name }: { name: string }) {
  if (!name) return <span className="muted">—</span>
  return <span className="employee" title={name}>
    <span aria-hidden="true" className="initials" data-color={badgeColors[name]}>
      {name.split(' ').map(part => part[0]).join('')}
    </span>
    <span className="clip">{name}</span>
  </span>
}

function Deadline({ order, now }: { order: Order; now: number }) {
  const { label, tone } = remaining(order, now)
  return <span className={'deadline ' + tone} tabIndex={0} aria-label={label + ' · ' + exact(order.deadline)}>
    <span>{tone === 'late' && <Clock3 />}{label}</span>
    <span className="exact">{date(order.deadline)}<small>{time(order.deadline)}</small></span>
  </span>
}

function cell(order: Order, key: Field, props: Props): ReactNode {
  switch (key) {
    case 'id':
      return <><button className="order-link" onClick={() => props.open(order.id)}>№ {order.id}</button>
        <small>{date(order.created)}</small></>
    case 'updated':
      return <div title={date(order.updated) + ' ' + time(order.updated)}>{date(order.updated)}<small>{time(order.updated)}</small></div>
    case 'status':
      return <StatusSelect order={order} change={props.onStatus} pending={props.pending} />
    case 'client':
      return <><span className="clip" title={order.client}>{order.client}</span>
        <small title={order.phone}>{order.phone}</small></>
    case 'deadline':
      return <Deadline order={order} now={props.now} />
    case 'location':
      return <span className="clip" title={order.location}>
        <span className="location" data-color={order.location === 'У мастера' ? 'purple' : undefined}>
          {order.location}
        </span>
      </span>
    case 'master':
      return order.master ? masterName(order.master) : '—'
    case 'manager':
    case 'technician':
      return <Employee name={order[key]} />
    case 'cost':
    case 'margin':
      return pendingCost(order) ? <span title="Предварительно · стоимость мастера неизвестна">
        ≈ {money(order[key])}<small>Предварительно</small>
      </span> : money(order[key])
    case 'total':
    case 'debt':
      return <span title={money(order[key])}>{money(order[key])}</span>
    default:
      return <span className="clip" title={order[key]}>{order[key] || '—'}</span>
  }
}

export function OrderTable(props: Props) {
  const { rows, columns } = props
  const visible = columns.filter(col => col.visible)
  if (!props.mobile) return (
    <table aria-label="Заказы" style={{ width: visible.reduce((n, c) => n + c.width, 0) }}>
      <TableHead {...props} visible={visible} fields={fields} minWidth={minWidth} maxWidth={maxWidth} isMoney={isMoney} />
      <tbody>{rows.map(order => (
        <tr key={order.id} data-order={order.id}>
          {visible.map(({ key }) => <td key={key} className={isMoney(key) ? 'number' : ''}>
            {cell(order, key, props)}
          </td>)}
        </tr>
      ))}</tbody>
    </table>
  )
  return (
    <ul className="mobile-list" aria-label="Заказы">
      {rows.map(order => <li key={order.id} data-order={order.id}>
        <div><button className="order-link" onClick={() => props.open(order.id)}>№ {order.id}</button>
          <StatusSelect order={order} change={props.onStatus} pending={props.pending} /></div>
        <div><strong className="clip">{order.brand || (!order.model && order.device)} {order.model}</strong><b>{money(order.total)} BYN</b></div>
        <div><span className="clip">{order.client}</span>
          <Deadline order={order} now={props.now} /></div>
        <div><span>{order.branch}</span><span className="clip">{order.device}</span></div>
      </li>)}
    </ul>
  )
}
