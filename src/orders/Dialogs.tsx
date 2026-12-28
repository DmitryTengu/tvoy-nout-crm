import { useState } from 'react'
import { branchOptions, type BranchFilter } from '../branches/branches'
import { Dialog } from '../shared/Dialog'
import { repairs, statuses, type Repair, type Status } from './model'
import type { Filters } from './query'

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
