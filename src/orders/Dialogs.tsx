import { useState, type FormEvent } from 'react'
import { branches, allBranches, branchOptions, type Branch, type BranchFilter } from '../branches/branches'
import { Dialog } from '../shared/Dialog'
import { date, time, money } from '../shared/format'
import { repairs, statuses, type Intake, type Order, type Repair, type Status } from './model'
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

export function CreateDialog({ branch, onClose, submit, pending, error }: Close & {
  branch: BranchFilter
  submit: (value: Intake) => void
  pending: boolean
  error: string
}) {
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name)).trim()
    submit({
      client: field('client'), branch: field('branch') as Branch, repair: field('repair') as Repair,
      phone: field('phone'), device: field('device'), brand: field('brand'), model: field('model'), issue: field('issue'),
    })
  }
  return <Dialog title="Новый заказ" onClose={onClose}>
    <form onSubmit={create} autoComplete="off">
      <div className="dialog-body form-grid">
        <p className="full">Демо · Используйте вымышленные данные. Заказ исчезнет при перезагрузке страницы.</p>
        <label>Филиал
          <select name="branch" defaultValue={branch === allBranches ? '' : branch} required>
            <option value="" disabled>Выберите филиал</option>
            {branches.map(place => <option key={place}>{place}</option>)}
          </select>
        </label>
        <label>Тип ремонта<select name="repair">
          {repairs.map(type => <option key={type}>{type}</option>)}
        </select></label>
        <label>Клиент<input data-focus required name="client" placeholder="Имя клиента" maxLength={70} pattern=".*\S.*" /></label>
        <label>Телефон (демо)<input readOnly name="phone" value="+375 (00) 000-00-00" /></label>
        <label className="full">Тип устройства
          <select name="device">
            {['Ноутбук', 'Смартфон', 'Компьютер', 'Планшет', 'Монитор', 'Телевизор', 'Другое'].map(type =>
              <option key={type}>{type}</option>)}
          </select>
        </label>
        <label>Бренд<input required pattern=".*\S.*" name="brand" maxLength={40} placeholder="Lenovo" /></label>
        <label>Модель<input required pattern=".*\S.*" name="model" maxLength={70} placeholder="IdeaPad 5" /></label>
        <label className="full">Причина обращения
          <input required pattern=".*\S.*" name="issue" maxLength={240} placeholder="Опишите неисправность" />
        </label>
        {error && <span className="full late" role="alert">{error}</span>}
      </div>
      <footer>
        <button className="control" type="button" onClick={onClose}>Отмена</button>
        <button className="primary" disabled={pending}>Создать заказ</button>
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

export function DetailsDialog({ order, onClose, pending, change, error }: Close & {
  order: Order
  change: (id: number, status: Status) => void
  pending: boolean
  error: string
}) {
  return <Dialog title={'Заказ № ' + order.id} variant="details" onClose={onClose}>
    <div className="dialog-body">
      <div className="summary">
        <span>Принят {date(order.created)} в {time(order.created)}</span>
        <StatusSelect order={order} change={change} pending={pending} />
      </div>
      {error && <p className="late" role="alert">{error}</p>}
      <h3>{order.device} · {order.brand} {order.model}</h3>
      <dl>{keys.filter(key => key !== 'id' && key !== 'status').map(key => (
        <div key={key}><dt>{fields[key][0]}</dt><dd>{detail(order, key)}</dd></div>
      ))}</dl>
    </div>
  </Dialog>
}
