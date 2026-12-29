import { Phone } from 'lucide-react'
import { date, phoneDigits, money } from '../../shared/format'
import { TableHead } from '../../shared/TableHead'
import { maxWidth } from '../../orders/table/columns'
import { Avatar, Warning } from '../Identity'
import type { Profile } from '../history'
import { fields, minWidth, type Column, type Key, type Sort } from './query'

interface Props {
  rows: Profile[]; mobile: boolean; columns: Column[]; sort: Sort
  onSort: (key: Key) => void; onResize: (key: Key, width: number) => void; open: (id: number) => void
}
const monetary = (key: Key) => key === 'paid' || key === 'average'
const numeric = (key: Key) => monetary(key) || key === 'active' || key === 'count'

function cell(row: Profile, key: Key, open: Props['open']) {
  switch (key) {
    case 'client': return <button className="client-name" title={row.client} onClick={() => open(row.clientId)}>
      <Avatar client={row} /><span className="clip">{row.client}</span><Warning client={row} compact />
    </button>
    case 'phone': case 'extraPhone': return row[key] ?
      <a className="client-call" href={'tel:+' + phoneDigits(row[key])}>{row[key]}</a> : '—'
    case 'active': return row.active ? <span className="active-count">{row.active}</span> : <span className="muted">0</span>
    case 'paid': case 'average': return row[key] === null ? '—' : money(row[key])
    case 'created': case 'updated': case 'last': return row[key] === null ? '—' : date(row[key])
    case 'clientId': return '№ ' + row.clientId
    case 'count': return row.count
    default: return <span className="clip" title={row[key]}>{row[key] || '—'}</span>
  }
}

export function ClientTable(props: Props) {
  const { rows, open, columns } = props
  const visible = columns.filter(c => c.visible)
  if (props.mobile) return <ul className="mobile-list" aria-label="Клиенты">
    {rows.map(row => <li key={row.clientId}>
      <div>{cell(row,'client',open)}<a className="icon" aria-label={'Позвонить · ' + row.phone}
        href={'tel:+' + phoneDigits(row.phone)}><Phone /></a></div>
      <div>{cell(row,'phone',open)}<span>{row.clientType}</span></div>
      <div><span>Заказов {row.count} · Активных {row.active}</span>{row.last ? date(row.last) : 'Нет обращений'}</div>
    </li>)}
  </ul>
  return <table aria-label="Клиенты" style={{ width: visible.reduce((n,c) => n+c.width,0) }}>
    <TableHead {...props} fields={fields} minWidth={minWidth} maxWidth={maxWidth} visible={visible} isMoney={numeric} />
    <tbody>{rows.map(row => <tr key={row.clientId}>
      {visible.map(({ key }) => <td key={key} className={numeric(key) ? 'number' : key === 'comment' ? 'muted' : ''}>
        {cell(row,key,open)}
      </td>)}
    </tr>)}</tbody>
  </table>
}
