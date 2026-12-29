import { useEffect, useRef, useState } from 'react'
import { CalendarClock, Check, Copy, MapPin, Phone } from 'lucide-react'
import { money, phoneDigits } from '../../shared/format'
import { exact } from '../deadline'
import { overdue } from '../query'
import type { Order } from '../model'
import { finance } from './finance'
import './summary.css'

export function PhoneLink({ phone }: { phone: string }) {
  const [message, setMessage] = useState('')
  const link = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => setMessage(''), 2400)
    return () => clearTimeout(id)
  }, [message])

  async function copy() {
    try {
      await navigator.clipboard.writeText(phone)
      setMessage('Телефон скопирован')
    } catch {
      const selection = window.getSelection()
      if (selection && link.current) selection.selectAllChildren(link.current)
      setMessage('Скопируйте выделенный номер')
    }
  }
  return <div className="summary-phone">
    <a ref={link} href={'tel:+' + phoneDigits(phone)} aria-label={'Позвонить · ' + phone}>
      <Phone />{phone}
    </a>
    <button className="icon" title="Скопировать телефон" aria-label="Скопировать телефон" onClick={copy}>
      {message === 'Телефон скопирован' ? <Check /> : <Copy />}
    </button>
    <span role="status">{message}</span>
  </div>
}

export function OrderSummary({ order, now, openClient }: { order: Order; now: number; openClient?: () => void }) {
  const device = [order.brand, order.model].filter(Boolean).join(' ') || order.device
  const late = overdue(order, now)
  const { debt, credit } = finance(order)
  return <div className="order-summary">
    <div className="summary-person">
      <strong title={device}>{device}</strong>
      {openClient ? <button className="client-jump" title={order.client} onClick={openClient}>{order.client}</button>
        : <span>{order.client}</span>}
    </div>
    <PhoneLink phone={order.phone} />
    <span className="summary-branch"><MapPin />{order.branch}</span>
    <div className="summary-terms">
      <span className={late ? 'summary-due late' : 'summary-due'}>
        <CalendarClock />{late ? 'Просрочен' : 'Срок до'} {exact(order.deadline)}
      </span>
      {debt > 0 ? <strong className="summary-balance">К оплате {money(debt)} BYN</strong>
        : <span className="summary-balance">{credit ? 'Переплата ' + money(credit) + ' BYN'
          : order.total ? <><Check />Оплачено</> : 'К оплате 0,00 BYN'}</span>}
    </div>
  </div>
}
