import { useState } from 'react'
import { canReopenOrders } from '../../app/user'
import { closed } from '../query'
import { ReopenOrder } from './ReopenOrder'
import { RotateCcw, Ellipsis, Files, History, MessageSquarePlus, Printer, X } from 'lucide-react'
import { Popover } from '../../shared/Popover'
import { money } from '../../shared/format'
import { PrintPreview } from '../intake/PrintBlock'
import { documents } from '../demo/catalogs'
import { StatusSelect } from '../table/StatusSelect'
import type { Props } from './OrderEditor'

export function OrderHeader({ order, send, close, comment, files, history, toggle }: Props & {
  close: () => void; comment: () => void; files: () => void; history: boolean; toggle: () => void
}) {
  const [reopen, setReopen] = useState(false)
  const [print, setPrint] = useState(false)
  return <div className="order-heading">
    <h1 tabIndex={-1} id="order-title">Заказ № {order.id}</h1>
    <span className="order-total">{money(order.total)} BYN</span>
    <StatusSelect order={order} pending={false} change={(_, status) => send({ type: 'status', status })} />
    <button className="control history-switch" aria-pressed={history} onClick={toggle}>
      <History />{history ? 'К заказу' : 'История'}
    </button>
    <div className="order-actions">
      <button className="control" onClick={() => setPrint(true)} aria-label="Печать"><Printer /><span>Печать</span></button>
      <Popover label="Ещё" trigger={<><Ellipsis /><span>Ещё</span></>}>
        {closed(order) && canReopenOrders &&
          <button onClick={() => setReopen(true)}><RotateCcw />Открыть повторно</button>}
        <button onClick={comment}><MessageSquarePlus />Комментарий</button>
        <button onClick={files}><Files />Вложения ({order.attachments.length})</button>
      </Popover>
      <button className="control" onClick={close} aria-label="Закрыть карточку" title="Закрыть (Esc)"><X /></button>
    </div>
    {reopen && <ReopenOrder order={order} send={send} close={() => setReopen(false)} />}
    {print && <PrintPreview data={{ ...order, ...order.intakeContact, prints: order.prints.length ? order.prints : [...documents] }}
      onClose={() => setPrint(false)} />}
  </div>
}
