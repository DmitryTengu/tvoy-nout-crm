import { Pencil, Plus, X } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { useMobile } from '../shared/useMobile'
import { PhoneLink } from '../orders/details/OrderSummary'
import { date, time } from '../shared/format'
import type { Order } from '../orders/model'
import type { Profile } from './history'
import { Avatar, Warning } from './Identity'
import { ServiceHistory } from './ServiceHistory'

export function ClientCard({ client: c, edit, close, open, start, now, notice }: {
  client: Profile; edit: () => void; close: () => void; open: (id: number) => void
  start: (previous?: Order) => void; now: number; notice: string
}) {
  const mobile = useMobile()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    node.querySelector('h1')?.focus()
    return () => node.close()
  },[])
  const fields = [
    ['Имя', c.client], ['Тип клиента',c.clientType], ['Телефон',c.phone], ['Дополнительный',c.extraPhone],
    ['Электронная почта',c.email], ['Откуда узнал',c.referral], ['Адрес',c.address],
    ['Создан', date(c.created)], ['Первое обращение', c.count ? date(c.history.at(-1)!.created) : ''],
    ['Последнее обращение', c.last ? date(c.last) : ''], ['Комментарий', c.comment],
  ]
  if (c.clientType !== 'Физическое лицо') fields.push(...[
    ['УНП', c.unp], ['Контактное лицо',c.contact], ['Юридический адрес',c.legalAddress], ['Банковские реквизиты',c.requisites],
  ].filter(pair => pair[1]))
  const info = <dl>{fields.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value || '—'}</dd></div>)}</dl>
  return <dialog ref={ref} className="client-card" aria-labelledby="client-heading"
    onCancel={e => { e.preventDefault(); close() }}>
    <header>
      <div className="client-title"><Avatar client={c} /><div>
        <h1 id="client-heading" tabIndex={-1}>{c.client} <Warning client={c} compact /></h1>
        <small>{c.clientType} · № {c.clientId}</small>
      </div></div>
      <PhoneLink phone={c.phone} />
      <div className="client-actions">
        <button className="control" aria-label="Изменить клиента" onClick={edit}><Pencil /><span>Изменить</span></button>
        <button className="primary" onClick={() => start()}><Plus />Заказ</button>
        <button className="control" aria-label="Закрыть карточку клиента" onClick={close}><X /></button>
      </div>
    </header>
    <div className="client-content">
      <section className="client-info">
        <Warning client={c} />
        {c.warning?.active && <p>{c.warning.by} · {date(c.warning.at)} {time(c.warning.at)}</p>}
        {mobile ? <details><summary>Информация о клиенте</summary>{info}</details> : <><h3>Информация о клиенте</h3>{info}</>}

      </section>
      <ServiceHistory client={c} now={now} open={open} repeat={start} />
    </div>
    {notice && <div role="status" className="toast">{notice}</div>}
  </dialog>
}
