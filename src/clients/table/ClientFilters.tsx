import { useState } from 'react'
import { branchOptions, type BranchFilter } from '../../branches/branches'
import { Dialog } from '../../shared/Dialog'
import { clientTypes } from '../../orders/demo/catalogs'
import type { Filters } from './query'

export function ClientFilters({ filters, branch, sources, apply, reset, close }: {
  filters: Filters; branch: BranchFilter; sources: string[]
  apply: (next: Filters, branch: BranchFilter) => void; reset: () => void; close: () => void
}) {
  const [values,set] = useState(filters)
  const [place,select] = useState(branch)
  const invalid = (values.to && values.to < values.from) || (values.lastTo && values.lastTo < values.lastFrom)
    || (values.max && Number(values.max) < Number(values.min))
  function options(key: keyof Filters, label: string, choices: readonly string[] = ['Да','Нет']) {
    return <label>{label}<select value={values[key]} onChange={e => set({ ...values, [key]: e.target.value })}>
      <option value="">Все</option>{choices.map(v => <option key={v}>{v}</option>)}
    </select></label>
  }
  function input(key: keyof Filters, label: string, type = 'date') {
    return <label>{label}<input type={type} min={type === 'number' ? 0 : undefined} value={values[key]}
      onChange={e => set({ ...values, [key]: e.target.value })} /></label>
  }
  return <Dialog title="Фильтр клиентов" variant="client-filters" onClose={close}>
    <form onSubmit={e => { e.preventDefault(); if (!invalid) apply(values,place) }}>
      <div className="dialog-body form-grid">
        {options('type','Тип клиента',clientTypes)}
        <label>Филиал обращения<select value={place} onChange={e => select(e.target.value as BranchFilter)}>
          {branchOptions.map(b => <option key={b}>{b}</option>)}
        </select></label>
        {input('from','Дата создания с')}{input('to','Дата создания по')}
        {input('lastFrom','Последнее обращение с')}{input('lastTo','Последнее обращение по')}
        {input('min','Заказов от','number')}{input('max','Заказов до','number')}
        {options('active','Есть активные заказы')}{options('warning','Проблемный клиент')}
        {options('referral','Откуда узнал',sources)}
        {invalid && <span className="late full" role="alert">Проверьте границы диапазонов</span>}
      </div>
      <footer><button type="button" className="text-button" onClick={reset}>Сбросить фильтры</button>
        <button className="primary" disabled={!!invalid}>Применить</button></footer>
    </form>
  </Dialog>
}
