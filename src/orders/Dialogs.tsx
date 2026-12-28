import { useState } from 'react'
import { branchOptions, type BranchFilter } from '../branches/branches'
import { exact } from './deadline'
import { PrintPreview } from './intake/PrintBlock'
import { Dialog } from '../shared/Dialog'
import { date, time, money } from '../shared/format'
import { repairs, statuses, type Order, type Repair, type Status } from './model'
import type { Filters } from './query'
import { StatusSelect } from './table/StatusSelect'
import { fields, keys, isMoney, type Field } from './table/columns'

interface Close { onClose: () => void }

export function FilterDialog({ filters, branch, onClose, apply, reset }: Close & {
  filters: Filters
  branch: BranchFilter
  apply: (next: Filters, branch: BranchFilter) => void
  reset: () => void
}) {
  const [values, setValues] = useState(filters)
  const [place, setPlace] = useState(branch)
  const invalid = !!values.to && values.from > values.to
  return <Dialog title="Фильтр заказов" onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); if (!invalid) apply(values, place) }}>
      <div className="dialog-body form-grid">
        <label className="full">Филиал
          <select value={place} data-focus onChange={event => setPlace(event.target.value as BranchFilter)}>
            {branchOptions.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="full">Статус
          <select value={values.status} onChange={e => setValues({ ...values, status: e.target.value as Status })}>
            <option value="">Все статусы</option>
            {statuses.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="full">Тип ремонта
          <select value={values.repair} onChange={e => setValues({ ...values, repair: e.target.value as Repair })}>
            <option value="">Все типы</option>
            {repairs.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>Дата приёма с<input type="date" value={values.from} onChange={e => setValues({ ...values, from: e.target.value })} /></label>
        <label>По<input type="date" value={values.to} onChange={e => setValues({ ...values, to: e.target.value })} /></label>
        {invalid && <span className="full late" role="alert">Конец периода раньше начала</span>}
      </div>
      <footer>
        <button type="button" className="text-button" onClick={reset}>Сбросить фильтры</button>
        <button className="primary" disabled={invalid}>Применить</button>
      </footer>
    </form>
  </Dialog>
}

function detail(order: Order, key: Field) {
  if (key === 'deadline' || key === 'updated') return date(order[key]) + ' · ' + time(order[key])
  if (key === 'client') return order.client + ' · ' + order.phone
  if (isMoney(key)) return money(Number(order[key])) + ' BYN'
  if (key === 'location' && order.withMaster) {
    return <span className="location" data-color="purple">{order.location}</span>
  }
  return order[key] || '—'
}

export function DetailsDialog({ order, notice, onClose, pending, change, error }: Close & {
  order: Order
  notice: string
  change: (id: number, status: Status) => void
  pending: boolean
  error: string
}) {
  const [preview, setPreview] = useState(false)
  const extra = {
    'Тип заказа': order.kind + (order.originalId ? ' · по заказу № ' + order.originalId : ''),
    'Предыдущий заказ': order.previousId && order.previousId !== order.originalId ? '№ ' + order.previousId : '',
    'Тип клиента': order.clientType, 'УНП': order.unp, 'Контактное лицо': order.contact,
    'Юридический адрес': order.legalAddress, 'Реквизиты': order.requisites,
    'Другой телефон': order.extraPhone, 'Почта': order.email, 'Адрес': order.address,
    'Откуда узнал': order.referral, 'Комментарий': order.comment,
    'Предоплата': order.advance ? money(order.advance) + ' BYN · ' + order.payment : '',
    'Оценка': order.estimate != null ? money(order.estimate) + ' BYN' : '',
    'Заметки': order.notes, 'Для клиента': order.message, 'Задача мастеру': order.task,
    'Передаваемая комплектация': order.transfer, 'Вложения (имена)': order.attachments.join(', '),
  }
  return <Dialog title={'Заказ № ' + order.id} variant="details" onClose={onClose}>
    <div className="dialog-body">
      {notice && <p className="saved-order" role="status">{notice}</p>}
      <div className="summary">
        <span>Принят {date(order.created)} в {time(order.created)}</span>
        <StatusSelect order={order} change={change} pending={pending} />
      </div>
      {error && <p className="late" role="alert">{error}</p>}
      <h3>{[order.device, [order.brand, order.model].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}</h3>
      <dl>{keys.filter(key => key !== 'id' && key !== 'status').map(key => (
        <div key={key}><dt>{fields[key][0]}</dt><dd>{detail(order, key)}</dd></div>
      ))}</dl>
      <h3>Приёмка</h3>
      <dl>{Object.entries(extra).map(([label, value]) => value &&
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {order.history.length > 0 && <h3>История срока</h3>}
      {order.history.map(event => <p key={event.at}>{exact(event.at)} · {event.by}<br />
        {exact(event.from)} → {exact(event.to)} {event.reason && '· ' + event.reason}</p>)}
      {order.prints.length > 0 && <button className="text-button" onClick={() => setPreview(true)}>
        Предпросмотр документов ({order.prints.length})
      </button>}
      {preview && <PrintPreview data={order} onClose={() => setPreview(false)} />}
    </div>
  </Dialog>
}
