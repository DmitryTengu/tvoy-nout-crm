import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import type { Draft, Errors } from './validation'

export interface FormFields {
  data: Draft
  errors: Errors
  update: (patch: Partial<Draft>) => void
}

interface LabelProps {
  name: string
  label: string
  error?: string
  required?: boolean
  full?: boolean
}

export function Field({ name, label, error, required, full, children }: LabelProps & { children: ReactNode }) {
  return <div className={'entry' + (full ? ' full' : '')}>
    <label htmlFor={'intake-' + name}>{label}{required && <span aria-hidden="true"> *</span>}</label>
    {children}
    {error && <span id={'error-' + name} className="late">{error}</span>}
  </div>
}

function control({ name, required, error }: LabelProps) {
  return { id: 'intake-' + name, name, required, 'aria-invalid': !!error,
    'aria-describedby': error ? 'error-' + name : undefined }
}

type TextKey = { [K in keyof Draft]: string extends Draft[K] ? (Draft[K] extends string ? K : never) : never }[keyof Draft]
interface TextProps extends LabelProps {
  name: TextKey
  form: FormFields
  placeholder?: string
  multiline?: boolean
  decimal?: boolean
  disabled?: boolean
}
export function TextField({ form, placeholder, multiline, decimal, disabled, ...props }: TextProps) {
  const { name } = props
  const label = { ...props, error: form.errors[name] }
  const input = {
    ...control(label), placeholder, disabled, value: form.data[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => form.update({ [name]: e.target.value }),
  }
  return <Field {...label}>
    {multiline ? <textarea {...input} rows={2} maxLength={2000} /> :
      <input {...input} type={name === 'email' ? 'email' : 'text'} inputMode={decimal ? 'decimal' : undefined}
        maxLength={decimal ? 13 : 160} />}
  </Field>
}

export function SelectField<T extends string>({ value, options, onChange, empty, ...props }: LabelProps & {
  value: T; options: readonly T[]; onChange: (value: T) => void; empty?: string
}) {
  return <Field {...props}>
    <select {...control(props)} value={value} onChange={e => onChange(e.target.value as T)}>
      {empty && <option value="">{empty}</option>}
      {options.map(item => <option key={item}>{item}</option>)}
    </select>
  </Field>
}

export interface Suggestion {
  title: ReactNode
  detail?: string
  selected?: boolean
  choose: () => void
}

interface LookupProps extends LabelProps {
  value: string
  change: (value: string) => void
  options: Suggestion[]
  multiline?: boolean
  search?: boolean
  keepOpen?: boolean
  placeholder?: string
  phone?: boolean
}

export function Lookup({ value, change, options, multiline, search, keepOpen, placeholder, phone, ...props }: LookupProps) {
  const listId = useId()
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const show = open && options.length > 0
  useLayoutEffect(() => {
    const node = list.current
    if (!node || !show) return
    const field = node.parentElement!.getBoundingClientRect()
    const space = window.innerHeight - field.bottom
    node.classList.toggle('above', space < Math.min(230, node.offsetHeight) && field.top > space + 60)
  }, [show])
  function toggle(next: boolean) {
    setOpen(next)
    setActive(-1)
  }
  function choose(index: number) {
    options[index].choose()
    toggle(!!keepOpen)
  }
  function keyboard(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && show) {
      event.preventDefault()
      toggle(false)
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && options.length) {
      event.preventDefault()
      const next = event.key === 'ArrowDown' ? (active + 1) % options.length : active < 1 ? options.length - 1 : active - 1
      setOpen(true)
      setActive(next)
      requestAnimationFrame(() => document.getElementById(listId + next)?.scrollIntoView({ block: 'nearest' }))
    } else if (event.key === 'Enter' && show && options[active]) {
      event.preventDefault()
      choose(active)
    }
  }
  const input = {
    ...control(props), value, placeholder, role: 'combobox', 'aria-expanded': show,
    'aria-controls': show ? listId : undefined, 'aria-autocomplete': 'list' as const,
    'aria-activedescendant': show && options[active] ? listId + active : undefined,
    onKeyDown: keyboard, onFocus: () => toggle(!search || !!value), onClick: () => toggle(true),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      change(e.target.value)
      toggle(true)
    },
  }
  return <Field {...props}>
    <div className="lookup" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) toggle(false)
    }}>
      {multiline ? <textarea {...input} rows={2} maxLength={2000} /> :
        <input {...input} type={phone ? 'tel' : 'text'} maxLength={160} />}
      {search ? <Search className="lookup-search" /> :
        <button type="button" className="icon lookup-toggle" aria-label={'Справочник · ' + props.label} tabIndex={-1}
          onMouseDown={e => e.preventDefault()} onClick={() => {
            document.getElementById(input.id)?.focus()
            toggle(!show)
          }}><ChevronDown /></button>}
      {show && <div role="listbox" ref={list} id={listId} aria-label={props.label} className="suggestions"
        aria-multiselectable={keepOpen} onMouseDown={e => e.preventDefault()}>
        {options.map((option, i) => <div role="option" key={i} id={listId + i} aria-selected={!!option.selected}
          className={i === active ? 'highlight' : ''} onClick={() => choose(i)}>
          <div>{option.title}{option.detail && <span>{option.detail}</span>}</div>
          {option.selected && <Check />}
        </div>)}
      </div>}
    </div>
  </Field>
}

export function Catalog({ form, items, multi, ...props }: TextProps & { items: string[]; multi?: boolean }) {
  const { name } = props
  const value = form.data[name]
  const change = (text: string) => form.update({ [name]: text })
  const parts = value.split(/[,;\n]/).map(s => s.trim())
  const last = parts.at(-1) ?? ''
  const fragment = multi ? last : value
  const query = items.includes(fragment) ? '' : fragment
  const options = items.filter(item => item.toLowerCase().includes(query.toLowerCase())).map(title => ({
    title, selected: multi ? parts.includes(title) : value === title,
    choose() {
      if (!multi) return change(title)
      const other = query ? parts.slice(0, -1) : parts
      const next = other.includes(title) ? other.filter(v => v !== title) : [...other, title]
      change(next.filter(Boolean).join(', '))
    },
  }))
  return <Lookup {...props} error={form.errors[name]} value={value} change={change}
    options={options} keepOpen={multi} />
}
