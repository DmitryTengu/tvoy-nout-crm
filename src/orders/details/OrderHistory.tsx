import { useRef, useState, useLayoutEffect } from 'react'
import { SendHorizontal } from 'lucide-react'
import { exact } from '../deadline'
import { statusColors } from '../model'
import { closed } from '../query'
import { FileButton } from './OrderFiles'
import { timeline } from './history'
import type { Props } from './Editor'

export function OrderHistory({ order, send }: Props) {
  const [text, setText] = useState('')
  const list = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => { list.current?.scrollTo({ top: 0 }) }, [order])
  async function comment() {
    if (text.trim() && await send({ type: 'comment', text })) setText('')
  }
  return <aside className="order-history" aria-label="История заказа">
    <div>
      <div className="group-heading">
        <h2>История</h2>
        {!closed(order) && <><FileButton send={send} /><FileButton send={send} camera /></>}
      </div>
      <div className="comment-box">
        <textarea id="order-comment" aria-label="Комментарий к заказу" placeholder="Комментарий" rows={2}
          value={text} onChange={e => setText(e.target.value)} maxLength={2000}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); comment() } }} />
        <button className="icon" aria-label="Отправить комментарий" title="Отправить (Ctrl + Enter)"
          disabled={!text.trim()} onClick={comment}><SendHorizontal /></button>
      </div>
    </div>
    <ol ref={list} tabIndex={0} aria-label="События">
      {timeline(order).map((event, index) => <li key={index} data-kind={event.kind}>
        <div>{event.text}{event.status && <span data-color={statusColors[event.status]}>{event.status}</span>}</div>
        <small>{event.by}<time dateTime={new Date(event.at).toISOString()}>{exact(event.at)}</time></small>
      </li>)}
    </ol>
  </aside>
}
