import { useEffect, useRef, useState } from 'react'
import { Info, Paperclip, X } from 'lucide-react'
import type { BranchFilter } from '../../branches/branches'
import { Dialog } from '../../shared/Dialog'
import { emptyDevice } from '../demo/clients'
import { orderTypes } from '../demo/catalogs'
import type { Intake, Order } from '../model'
import { AdditionalBlock } from './AdditionalBlock'
import { ClientBlock, Warranty } from './ClientBlock'
import { DeviceBlock } from './DeviceBlock'
import { PrintBlock } from './PrintBlock'
import type { Profile } from '../../clients/history'
import { startDraft } from '../../clients/intake'
import { toIntake, validate, type Draft } from './validation'
import './intake.css'

interface Props {
  clients: Profile[]
  client?: Profile
  previous?: Order
  orders: Order[]
  branch: BranchFilter
  now: number
  submit: (data: Intake, open: boolean, key: symbol) => Promise<void>
  onClose: () => void
  pending: boolean
  error: string
}

export function IntakeForm({ clients, client, previous, orders, branch, now, submit, onClose, pending, error }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [initial] = useState(() => startDraft(branch, client, previous))
  const [data, setData] = useState(initial)
  const [key] = useState(() => Symbol())
  const [attempted, setAttempted] = useState(false)
  const [panel, setPanel] = useState<'discard' | 'files' | null>(null)
  const submitting = useRef(false)
  const dirty = JSON.stringify(initial) !== JSON.stringify(data)
  const errors = attempted ? validate(data) : {}
  const [manual, setManual] = useState(emptyDevice)
  function update(patch: Partial<Draft>) {
    if (patch.previousId && !data.previousId) {
      const { device, brand, model, serial } = data
      setManual({ device, brand, model, serial })
    }
    setData(prev => ({ ...prev, ...patch }))
  }
  const form = { data, errors, update }

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.querySelector<HTMLInputElement>(client ? '.intake-bar select' : '[name=client]')?.focus({ preventScroll: true })
    return () => node.close()
  }, [client])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function close() {
    if (pending) return
    if (dirty) setPanel('discard')
    else onClose()
  }

  async function save(open: boolean) {
    if (submitting.current || pending || panel) return
    setAttempted(true)
    if (Object.keys(validate(data)).length) {
      requestAnimationFrame(() => {
        const first = dialog.current?.querySelector<HTMLElement>('[aria-invalid=true]')
        first?.focus()
        first?.scrollIntoView({ block: 'center' })
      })
      return
    }
    submitting.current = true
    try {
      await submit(toIntake(data), open, key)
    } finally { submitting.current = false }
  }

  return <>
    <dialog ref={dialog} className="intake" aria-labelledby="order-heading"
      onCancel={event => { event.preventDefault(); close() }}
      onKeyDown={e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.repeat && e.target instanceof Element &&
          e.target.closest('dialog') === dialog.current) {
          e.preventDefault()
          void save(false)
        }
      }}>
      <header className="intake-bar">
        <h1 id="order-heading">Заказ</h1>
        <select aria-label="Тип заказа" value={data.kind} onChange={e =>
          update({ kind: e.target.value as Draft['kind'], originalId: null })}>
          {orderTypes.map(kind => <option key={kind}>{kind}</option>)}
        </select>
        <button type="button" className="control" aria-label="Вложения" onClick={() => setPanel('files')}>
          <Paperclip /><span>Вложения</span>{data.attachments.length || ''}
        </button>
        <button type="button" className="icon" aria-label="Закрыть форму" onClick={close}><X /></button>
      </header>
      <div className="intake-scroll">
        <form autoComplete="off" noValidate onSubmit={e => { e.preventDefault(); void save(false) }}>
          <p className="demo-hint full"><Info />Демо · Используйте вымышленные данные. После перезагрузки заказ исчезнет.</p>
          {data.kind === 'Гарантийный' && <div className="full warranty"><Warranty orders={orders} form={form} /></div>}
          <div className="intake-column">
            <ClientBlock manual={manual} form={form} clients={clients} now={now} />
            <AdditionalBlock form={form} now={now} />
          </div>
          <div className="intake-column">
            <DeviceBlock form={form} />
          </div>
          <div className="intake-bottom full">
            <PrintBlock form={form} />
            <div className="intake-actions">
              {(error || Object.keys(errors).length > 0) &&
                <p role="alert" className="late">{error || 'Проверьте выделенные поля'}</p>}
              <button type="submit" className="primary" disabled={pending} aria-keyshortcuts="Control+Enter">
                Сохранить <kbd>Ctrl + Enter</kbd>
              </button>
              <button type="button" className="control" disabled={pending} onClick={() => save(true)}>
                Сохранить и открыть
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
    {panel === 'discard' && <Dialog title="Закрыть без сохранения?" onClose={() => setPanel(null)}>
      <div className="dialog-body">Введённые данные заказа будут потеряны.</div>
      <footer><button className="control" data-focus onClick={() => setPanel(null)}>Вернуться</button>
        <button className="text-button late" onClick={onClose}>Закрыть без сохранения</button></footer>
    </Dialog>}
    {panel === 'files' && <Dialog title="Вложения" onClose={() => setPanel(null)}>
      <div className="dialog-body attachment-list">
        <p>Выберите тестовые файлы. Файлы доступны только в этой вкладке до перезагрузки. На сервер они не отправляются.</p>
        <input aria-label="Выбрать файлы" type="file" multiple onChange={e => {
          const files = Array.from(e.target.files ?? [])
          const unique = new Map([...data.attachments, ...files].map(file => [file.name, file]))
          update({ attachments: [...unique.values()] })
          e.target.value = ''
        }} />
        {data.attachments.map((file, i) => <div key={i}>{file.name}
          <button type="button" className="icon" aria-label={'Убрать ' + file.name}
            onClick={() => update({ attachments: data.attachments.filter(item => item !== file) })}><X /></button>
        </div>)}
      </div>
      <footer><button className="primary" onClick={() => setPanel(null)}>Готово</button></footer>
    </Dialog>}
  </>
}
