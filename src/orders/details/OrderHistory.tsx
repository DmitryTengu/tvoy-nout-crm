import { useRef, useState, useLayoutEffect } from 'react'
import { ArrowLeftRight, BadgeCheck, RotateCcw, Banknote, ChevronDown, CirclePlus, Clock3, Funnel, MessageSquareText,
  Paperclip, Pin, PinOff, SendHorizontal, Tag, UserRound, Wallet } from 'lucide-react'
import { date, time } from '../../shared/format'
import { statusColors } from '../model'
import { closed } from '../query'
import { FileButton, HistoryAttachments } from './HistoryAttachments'
import { historyFilters, historyView, type HistoryFilter } from './history'
import type { Activity, Dispatch } from './types'
import type { Props } from './OrderEditor'
import './history.css'

const icons = {
  comment: MessageSquareText, file: Paperclip, item: Tag, move: ArrowLeftRight,
  reopen: RotateCcw, money: Wallet, master: Wallet, payment: Banknote, deadline: Clock3,
}

function EventEntry({ event, pinned, pin }: {
  event: Activity
  pinned?: boolean
  pin?: (id: number | null) => void
}) {
  const Icon = pinned ? Pin : event.kind ? icons[event.kind] :
    event.status === 'Новый' ? CirclePlus : event.status ? BadgeCheck : UserRound
  const label = pinned ? 'Открепить комментарий' : 'Закрепить комментарий'
  return <article className="history-entry" data-kind={event.kind ?? (event.status ? 'status' : 'info')}>
    <Icon className="event-icon" aria-hidden />
    <div>
      {pinned && <strong>Закреплено</strong>}
      <div className="event-text">{event.text}
        {event.kind === 'reopen' && <div>
          <span data-color={statusColors[event.from]}>{event.from}</span> →
          <span data-color={statusColors[event.status]}>{event.status}</span>
          {event.reason && <div>{event.reason}</div>}
        </div>}
        {event.kind !== 'reopen' && event.status && <span data-color={statusColors[event.status]}>{event.status}</span>}
      </div>
      {event.kind === 'file' && <HistoryAttachments files={event.files} />}
      <div className="event-meta">{event.by}
        <time dateTime={new Date(event.at).toISOString()}>
          {pinned && date(event.at) + ' · '}{time(event.at)}
        </time>
      </div>
    </div>
    {event.kind === 'comment' && pin && <button className="icon" aria-label={label} title={label}
      onClick={() => pin(pinned ? null : event.commentId)}>{pinned ? <PinOff /> : <Pin />}</button>}
  </article>
}

interface HistoryProps extends Props {
  filter: HistoryFilter
  setFilter: (filter: HistoryFilter) => void
}

export function OrderHistory({ order, send, filter, setFilter }: HistoryProps) {
  const [text, setText] = useState('')
  const list = useRef<HTMLOListElement>(null)
  const { pinned, days } = historyView(order, filter)
  const pin = closed(order) ? undefined : (commentId: number | null) => send({ type: 'pin', commentId })
  useLayoutEffect(() => { list.current?.scrollTo({ top: 0 }) }, [order, filter])
  async function comment() {
    if (text.trim() && await send({ type: 'comment', text })) {
      setText('')
      if (filter !== 'Комментарии') setFilter('Все события')
    }
  }
  const addFiles: Dispatch = async command => {
    const saved = await send(command)
    if (saved && filter !== 'Вложения') setFilter('Все события')
    return saved
  }
  return <aside className="order-history" aria-label="История заказа">
    <div className="history-tools">
      <div className="group-heading">
        <h2>История</h2>
        {!closed(order) && <><FileButton send={addFiles} /><FileButton send={addFiles} camera /></>}
      </div>
      <div className="comment-box">
        <textarea id="order-comment" aria-label="Комментарий к заказу" placeholder="Комментарий" rows={2}
          value={text} onChange={e => setText(e.target.value)} maxLength={2000}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); comment() } }} />
        <button className="icon" aria-label="Отправить комментарий" title="Отправить (Ctrl + Enter)"
          disabled={!text.trim()} onClick={comment}><SendHorizontal /></button>
      </div>
      <label className="history-filter" data-active={filter !== 'Все события'}>
        <Funnel />{filter}<ChevronDown />
        <select value={filter} aria-label="Фильтр истории" onChange={e => setFilter(e.target.value as HistoryFilter)}>
          {historyFilters.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      {pinned && <div className="pinned-comment">
        <EventEntry event={pinned} pinned pin={pin} />
      </div>}
    </div>
    <ol ref={list} tabIndex={0} aria-label="События">
      {days.map(([day, events]) => <li key={day}>
        <h3 className="history-day">{day}</h3>
        {events.map((event, index) =>
          <EventEntry key={event.at + '-' + index} event={event} pin={pin} />)}
      </li>)}
      {!days.length && !pinned && <li className="history-empty">Нет событий по этому фильтру</li>}
    </ol>
  </aside>
}
