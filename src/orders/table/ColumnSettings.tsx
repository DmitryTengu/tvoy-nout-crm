import { useState } from 'react'
import { ArrowDown, ArrowUp, LockKeyhole, RotateCcw } from 'lucide-react'
import { Dialog } from '../../shared/Dialog'
import type { TableColumn, TableConfig } from '../../shared/TableHead'

interface Props<K extends string> extends TableConfig<K> {
  defaults: TableColumn<K>[]
  columns: TableColumn<K>[]
  onClose: () => void
  save: (columns: TableColumn<K>[], reset: boolean) => void
}

export function ColumnSettings<K extends string>({ columns, defaults, fields, minWidth, maxWidth, onClose, save }: Props<K>) {
  const [items, setItems] = useState(columns)
  const [reset, setReset] = useState(false)
  function move(from: number, to: number) {
    const next = [...items]
    next.splice(to, 0, ...next.splice(from, 1))
    setItems(next)
  }
  function change(index: number, update: Partial<TableColumn<K>>) {
    setItems(items.map((item, i) => i === index ? { ...item, ...update } : item))
  }
  return <Dialog title="Настройка столбцов" onClose={onClose} variant="column-settings">
    <form onSubmit={event => { event.preventDefault(); save(items, reset) }}>
      <div className="dialog-body">
        <p>Выберите видимые столбцы, их ширину в пикселях и порядок.</p>
        {items.map(({ key, width, visible }, i) => {
          const label = fields[key][0]
          return <div key={key} className="column-option">
            <label>
              <input type="checkbox" checked={visible} disabled={!i}
                onChange={event => change(i, { visible: event.target.checked })} />
              {label}
            </label>
            <input aria-label={'Ширина · ' + label} type="number" required min={minWidth(key)} max={maxWidth}
              value={width || ''} onChange={event => change(i, { width: Number(event.target.value) })} />
            {i === 0 ? <span className="lock"><LockKeyhole /></span> : <>
              <button type="button" className="icon" aria-label={'Выше · ' + label}
                disabled={i === 1} onClick={() => move(i, i - 1)}><ArrowUp /></button>
              <button type="button" className="icon" aria-label={'Ниже · ' + label}
                disabled={i === items.length - 1} onClick={() => move(i, i + 1)}><ArrowDown /></button>
            </>}
          </div>
        })}
      </div>
      <footer>
        <button type="button" className="text-button" onClick={() => { setItems(defaults); setReset(true) }}>
          <RotateCcw /> По умолчанию
        </button>
        <button className="primary">Применить</button>
      </footer>
    </form>
  </Dialog>
}
