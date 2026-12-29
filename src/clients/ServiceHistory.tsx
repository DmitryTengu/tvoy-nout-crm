import { useState } from 'react'
import { Repeat2, ShieldCheck } from 'lucide-react'
import { Dialog } from '../shared/Dialog'
import { date, time, money } from '../shared/format'
import { statusColors, type Order } from '../orders/model'
import { warranties, type Profile } from './history'

function Warranty({ order, now }: { order: Order; now: number }) {
  const [show,set] = useState(false)
  const terms = warranties(order,now)
  const issued = order.issues.flatMap(issue => issue.items).filter(i => i.until)
  if (!issued.length) return <>—</>
  const end = terms.map(t => t.until!).sort((a,b) => b.split('.').reverse().join('').localeCompare(a.split('.').reverse().join('')))[0]
  return <>
    <button className={'warranty-link ' + (terms.length ? '' : 'muted')} onClick={() => set(true)}>
      <ShieldCheck />{terms.length ? 'До ' + end : 'Истекла'}
    </button>
    {show && <Dialog title={'Гарантия · Заказ № ' + order.id} onClose={() => set(false)}>
      <div className="dialog-body">{issued.map(item => <div key={item.id} className="term">
        <strong>{item.name}</strong><span>{terms.includes(item) ? 'Действует до ' : 'Истекла '}{item.until}</span>
      </div>)}</div>
    </Dialog>}
  </>
}

interface Props {
  client: Profile; now: number; open: (id: number) => void; repeat: (order: Order) => void
}

export function ServiceHistory({ client, now, open, repeat }: Props) {
  const [payments,select] = useState(false)
  function link(id: number) {
    return <button className="order-link" onClick={() => open(id)}>№ {id}</button>
  }
  const headers = payments ? ['Дата и время','Заказ','Статья','Способ оплаты','Сотрудник','Филиал','Сумма, BYN']
    : ['Заказ','Приёмка','Статус','Устройство','Бренд и модель','Причина обращения','Работы','Филиал','Итого, BYN','Выдача','Гарантия']
  return <section className="service">
    <dl className="client-stats">
      <div><dt>Заказов</dt><dd>{client.count}</dd></div>
      <div><dt>Всего оплачено, BYN</dt><dd>{money(client.paid)}</dd></div>
      <div><dt>Средний чек, BYN</dt><dd>{client.average === null ? '—' : money(client.average)}</dd></div>
    </dl>
    <div className="tabs">
      <button aria-pressed={!payments} onClick={() => select(false)}>Заказы<span>{client.count}</span></button>
      <button aria-pressed={payments} onClick={() => select(true)}>Платежи<span>{client.payments.length}</span></button>
    </div>
    <div className="service-list" key={String(payments)} tabIndex={0}>
      {!(payments ? client.payments.length : client.count) ? <p>{payments ? 'Платежей пока нет' : 'Обращений пока нет'}</p> :
      <table aria-label={payments ? 'Платежи клиента' : 'История заказов'}>
        <thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{payments ? client.payments.map((p,i) => <tr key={i}>
          <td>{date(p.at)} · {time(p.at)}</td><td>{link(p.orderId)}</td>
          <td>{p.title}</td><td>{p.method}</td><td>{p.by}</td><td>{p.branch}</td>
          <td data-field="Сумма, BYN">{money(p.amount)}</td>
        </tr>) : client.history.map(o => <tr key={o.id}>
          <td><div className="past-order">{link(o.id)}
            <button className="icon" aria-label={'Создать повторный заказ · № ' + o.id}
              title="Создать повторный заказ" onClick={() => repeat(o)}><Repeat2 /></button></div></td>
          <td>{date(o.created)}</td><td><span className="status" data-color={statusColors[o.status]}>{o.status}</span></td>
          <td>{o.device}</td><td>{[o.brand,o.model].join(' ').trim() || '—'}{o.serial && <small>{o.serial}</small>}</td>
          <td data-field="Причина">{o.issue}</td>
          <td data-field="Работы">{o.items.filter(i => i.type === 'Работа').map(i => i.name).join(', ') || '—'}</td>
          <td>{o.branch}</td><td data-field="Итого, BYN">{money(o.total)}</td>
          <td data-field="Выдача">{o.closedAt ? date(o.closedAt) : '—'}</td>
          <td data-field="Гарантия"><Warranty order={o} now={now} /></td>
        </tr>)}</tbody>
      </table>}
    </div>
  </section>
}
