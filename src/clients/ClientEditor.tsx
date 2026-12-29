import { useEffect, useState } from 'react'
import { Dialog } from '../shared/Dialog'
import { date } from '../shared/format'
import { initialDraft, validateContact, type Draft } from '../orders/intake/validation'
import { ClientBlock } from '../orders/intake/ClientBlock'
import { allBranches } from '../branches/branches'
import { contactOf } from '../orders/demo/clients'
import { duplicates, type Profile } from './history'
import type { Edit } from './model'
import { Warning } from './Identity'

export type Action = 'save' | 'open' | 'order'
export function ClientEditor({ clients, client, save, open, select, close }: {
  clients: Profile[]; client?: Profile; select: (id: number) => void; save: (edit: Edit, action: Action) => void
  open: (id: number) => void; close: () => void
}) {
  const [initial] = useState(() => ({ ...initialDraft(allBranches), ...(client && contactOf(client)) }))
  const [data,set] = useState(initial)
  const [attempted,attempt] = useState(false)
  const [flagged,flag] = useState(!!client?.warning?.active)
  const [note,write] = useState(client?.warning?.note ?? '')
  const [confirm,ask] = useState<Action|'discard'|null>(null)
  const dirty = JSON.stringify(initial) !== JSON.stringify(data) || flagged !== !!client?.warning?.active || note !== (client?.warning?.note ?? '')
  const errors = validateContact(data)
  const matches = duplicates(clients,data,client?.clientId)
  const update = (patch: Partial<Draft>) => set(prev => ({ ...prev,...patch }))
  function cancel() { if (dirty) ask('discard'); else close() }
  function submit(action: Action, confirmed = false) {
    attempt(true)
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.client-editor [aria-invalid=true]')?.focus())
      return
    }
    if (matches.length && !confirmed && (!client || data.phone !== client.phone || data.extraPhone !== client.extraPhone)) {
      ask(action)
      return
    }
    save({ contact: contactOf(data), flagged, note },action)
  }
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  },[dirty])
  return <>
    <Dialog title={client ? 'Изменить клиента' : 'Новый клиент'} variant="client-editor" onClose={cancel}>
      <form autoComplete="off" noValidate onSubmit={e => { e.preventDefault(); submit('save') }}>
        <div className="dialog-body intake-column">
          <p className="full">Демо · Используйте только вымышленные данные.</p>
          <ClientBlock clients={clients} standalone now={0} form={{ data, update, errors: attempted ? errors : {} }} />
          {matches.length > 0 && <div className="possible full"><strong>Возможное совпадение телефона</strong>
            {matches.map(c => <div key={c.clientId}>
              <b>{c.client} <Warning client={c} compact /></b> · {c.phone} {c.extraPhone}
              <small>Заказов — {c.count}{c.last && ' · ' + date(c.last)}</small>
              <button type="button" className="text-button" onClick={() => open(c.clientId)}>Открыть карточку</button>
              {!client && <button type="button" className="text-button" onClick={() => select(c.clientId)}>Выбрать клиента</button>}
            </div>)}
          </div>}
          <label className="flag-field full"><input type="checkbox" checked={flagged}
            onChange={e => flag(e.target.checked)} /> Проблемный клиент</label>
          {flagged && <div className="entry full"><label htmlFor="client-note">Внутренний комментарий · только для сотрудников</label>
            <textarea id="client-note" value={note} maxLength={1000} onChange={e => write(e.target.value)} /></div>}
        </div>
        <footer>
          <button type="button" className="text-button" onClick={cancel}>Отмена</button>
          <button type="button" className="control" onClick={() => submit('order')}>Сохранить и создать заказ</button>
          <button type="button" className="control" onClick={() => submit('open')}>Сохранить и открыть</button>
          <button className="primary">Сохранить</button>
        </footer>
      </form>
    </Dialog>
    {confirm && <Dialog title={confirm === 'discard' ? 'Закрыть без сохранения?' : 'Этот номер уже используется'} onClose={() => ask(null)}>
      <div className="dialog-body">{confirm === 'discard' ? 'Изменения клиента будут потеряны.' :
        'Совпадение может быть семейным номером. Карточки останутся раздельными.'}</div>
      <footer><button className="control" onClick={() => ask(null)}>Вернуться</button>
        {confirm === 'discard' ? <button className="text-button late" onClick={close}>Закрыть без сохранения</button> :
          <button className="primary" onClick={() => submit(confirm,true)}>{client ? 'Сохранить' : 'Создать нового'}</button>}</footer>
    </Dialog>}
  </>
}
