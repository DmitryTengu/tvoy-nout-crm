import { Warning } from '../../clients/Identity'
import type { Client } from '../../clients/model'
import { useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { OrderHeader } from './OrderHeader'
import { OrderHistory } from './OrderHistory'
import { OrderItems } from './OrderItems'
import { OrderPayments } from './OrderPayments'
import { OrderDeviceInfo } from './OrderDeviceInfo'
import { OrderClientInfo } from './OrderClientInfo'
import { OrderAdditionalInfo } from './OrderAdditionalInfo'
import { OrderFinance } from './OrderFinance'
import { useMobile } from '../../shared/useMobile'
import type { HistoryFilter } from './history'
import { OrderSummary } from './OrderSummary'
import type { Props } from './OrderEditor'
import type { Dispatch } from './types'
import './details.css'

const tabs = ['Общая информация', 'Финансы'] as const
const shortTabs = ['Основное', 'Финансы']
type Tab = typeof tabs[number]

export function OrderDetails({ order, send, close, canViewFinance, notice, now, client, openClient }: Props & {
  client?: Client; openClient?: () => void; close: () => void; canViewFinance: boolean; notice: string; now: number
}) {
  const mobile = useMobile()
  const [filter, setFilter] = useState<HistoryFilter>('Все события')
  const dialog = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<Tab>(tabs[0])
  const [history, setHistory] = useState(false)
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector<HTMLElement>('#order-title')?.focus()
    return () => element.close()
  }, [])

  function select(name: Tab) {
    setTab(name)
    setHistory(false)
    setError('')
  }

  // Редакторы показывают ошибки внутри своего диалога, быстрые действия — в карточке.
  const run: Dispatch = async command => {
    setError('')
    try { return await send(command) }
    catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить изменения')
      return false
    }
  }

  const props = { order, send }
  return <dialog className="order-details" data-history={history} ref={dialog} aria-labelledby="order-title"
    onKeyDownCapture={e => {
      if (e.key === 'Escape' && dialog.current?.querySelector('.popup')) e.preventDefault()
    }}
    onCancel={e => { e.preventDefault(); close() }}>
    <div className="order-top">
      <OrderHeader order={order} send={run} close={close} history={history} toggle={() => setHistory(!history)}
        files={() => { setHistory(true); setFilter('Вложения') }} comment={() => {
          setFilter('Все события')
          setHistory(true)
          requestAnimationFrame(() => dialog.current?.querySelector<HTMLTextAreaElement>('#order-comment')?.focus())
        }} />
      <OrderSummary order={order} now={now} openClient={openClient} />
      <Warning client={client} />
      <div className="tabs order-tabs">
        {tabs.map((name, i) => (name !== 'Финансы' || canViewFinance) &&
          <button key={name} onClick={() => select(name)} aria-pressed={tab === name}>
            {mobile ? shortTabs[i] : name}
          </button>)}
      </div>
    </div>
    <OrderHistory order={order} send={run} filter={filter} setFilter={setFilter} />
    <div className="order-body" key={tab} tabIndex={0} aria-label={tab}>
      {tab === 'Общая информация' && <>
        <OrderItems {...props} />
        <OrderPayments {...props} />
        <div className="info-columns">
          <OrderDeviceInfo {...props} />
          <div>
            <OrderClientInfo {...props} openClient={openClient} />
            <OrderAdditionalInfo {...props} />
          </div>
        </div>
      </>}
      {tab === 'Финансы' && canViewFinance && <OrderFinance order={order} />}
    </div>
    {error ? <div className="toast" role="alert">{error}<button onClick={() => setError('')} aria-label="Скрыть ошибку"><X /></button></div>
      : notice && <div className="toast" role="status">{notice}</div>}
  </dialog>
}
