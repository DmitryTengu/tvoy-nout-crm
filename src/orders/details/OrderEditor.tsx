import { useState, type ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { Dialog } from '../../shared/Dialog'
import { closed } from '../query'
import type { Order } from '../model'
import type { Dispatch, OrderCommand } from './types'

export interface Props {
  order: Order
  send: Dispatch
}

interface EditorProps {
  title: string
  onClose: () => void
  save: (form: FormData) => Promise<boolean>
  children: ReactNode
  action?: string
}

export function Editor({ title, onClose, save, children, action = 'Сохранить' }: EditorProps) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  return <Dialog title={title} variant="order-editor" onClose={onClose}>
    <form autoComplete="off" onSubmit={async e => {
      e.preventDefault()
      if (pending) return
      setPending(true)
      try {
        if (await save(new FormData(e.currentTarget))) onClose()
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Проверьте введённые данные')
      } finally { setPending(false) }
    }}>
      <div className="dialog-body form-grid">{children}</div>
      {error && <p className="editor-error late" role="alert">{error}</p>}
      <footer>
        <button type="button" className="control" onClick={onClose}>Отмена</button>
        <button className="primary" disabled={pending}>{action}</button>
      </footer>
    </form>
  </Dialog>
}

export function InfoBlock({ order, send, title, rows, command, children }: Props & {
  title: string
  rows: [string, ReactNode][]
  command: (form: FormData) => OrderCommand
  children: ReactNode
}) {
  const [edit, setEdit] = useState(false)
  return <section className="info-block">
    <div className="group-heading">
      <h3>{title}</h3>
      {!closed(order) && <button className="icon" aria-label={'Изменить · ' + title}
        onClick={() => setEdit(true)}><Pencil /></button>}
    </div>
    <dl>{rows.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text || '—'}</dd></div>)}</dl>
    {edit && <Editor title={title} onClose={() => setEdit(false)} save={form => send(command(form))}>
      {children}
    </Editor>}
  </section>
}

export function Input({ label, name, value, area, full, required, type = 'text' }: {
  label: string; name: string; value: string; area?: boolean; full?: boolean; required?: boolean; type?: string
}) {
  const props = { name, defaultValue: value, required }
  return <label className={full || area ? 'full' : ''}>{label}{required && ' *'}
    {area ? <textarea {...props} rows={2} maxLength={2000} /> : <input {...props} type={type} maxLength={160} />}
  </label>
}

export function Choice({ label, name, value, options, empty, full }: {
  label: string; name: string; value: string; options: readonly string[]; empty?: string; full?: boolean
}) {
  return <label className={full ? 'full' : ''}>{label}
    <select name={name} defaultValue={value}>
      {empty && <option value="">{empty}</option>}
      {value && !options.includes(value) && <option>{value}</option>}
      {options.map(item => <option key={item}>{item}</option>)}
    </select>
  </label>
}
