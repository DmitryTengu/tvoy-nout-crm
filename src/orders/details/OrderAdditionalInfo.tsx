import { useState } from 'react'
import { CalendarDays, RotateCcw } from 'lucide-react'
import { branches, type Branch } from '../../branches/branches'
import { money } from '../../shared/format'
import { localMinute, minskInstant, standardDeadline } from '../calendar'
import { exact } from '../deadline'
import { managers, orderTypes, technicians } from '../demo/catalogs'
import { masterName, masters } from '../demo/masters'
import { locations, type Intake, type Location, type Order } from '../model'
import { Choice, InfoBlock, Input, type Props } from './OrderEditor'
import { optionalMoney, priceText, value } from './orderEditorUtils'

function AdditionalFields({ order }: { order: Order }) {
  const [master, setMaster] = useState(order.master)
  const [cost, setCost] = useState(priceText(order.masterCost))
  const [branch, setBranch] = useState(order.branch)
  const [deadline, setDeadline] = useState(localMinute(order.deadline))
  const stamp = minskInstant(deadline)
  const standard = localMinute(standardDeadline(order.created, branch))
  return <>
    <Choice name="kind" label="Тип заказа" options={orderTypes} value={order.kind} />
    <label>Филиал приёмки
      <select name="branch" value={branch} onChange={e => setBranch(e.target.value as Branch)}>
        {branches.map(name => <option key={name}>{name}</option>)}
      </select>
    </label>
    <Choice name="manager" label="Менеджер" options={managers} value={order.manager} />
    <Choice name="technician" label="Исполнитель" empty="Не назначен" options={technicians} value={order.technician} />
    <Choice name="location" label="Местонахождение" options={locations} value={order.location} full />
    <label className={master ? '' : 'full'}>Внешний мастер
      <select name="master" value={master ?? ''} onChange={event => {
        setMaster(event.target.value || null)
        setCost(event.target.value === order.master ? priceText(order.masterCost) : '')
      }}>
        <option value="">Не назначен</option>
        {masters.filter(m => !m.archived || m.id === order.master).map(m =>
          <option value={m.id} key={m.id} title={m.specialty}>{m.name}</option>)}
      </select>
      {master && <small>{masters.find(m => m.id === master)?.specialty}</small>}
    </label>
    {master && <label>Стоимость работы мастера, BYN
      <input name="masterCost" inputMode="decimal" value={cost} placeholder="Пока неизвестна"
        onChange={e => setCost(e.target.value)} />
    </label>}
    <div className="full deadline-control">
      <label>Срок выполнения по Минску
        <span className="deadline-picker">
          <input type="datetime-local" name="deadline" required value={deadline} onChange={e => setDeadline(e.target.value)} />
          {Number.isFinite(stamp) && <span aria-hidden="true">{exact(stamp)}<CalendarDays /></span>}
        </span>
      </label>
      <button type="button" className="text-button" disabled={standard === deadline} onClick={() => setDeadline(standard)}>
        <RotateCcw />Стандартный срок
      </button>
    </div>
    {deadline !== localMinute(order.deadline) &&
      <Input name="reason" label="Комментарий к изменению срока (необязательно)" value="" full />}
  </>
}

export function OrderAdditionalInfo({ order, send }: Props) {
  const rows: [string, string][] = [
    ['Тип заказа', order.kind + (order.originalId ? ' · № ' + order.originalId : '')],
    ['Филиал приёмки', order.branch], ['Местонахождение', order.location],
    ['Менеджер', order.manager], ['Исполнитель', order.technician],
  ]
  if (order.master) {
    rows.push(['Внешний мастер', masterName(order.master)],
      ['Стоимость работы мастера', order.masterCost === null ? 'Пока неизвестна' : money(order.masterCost) + ' BYN'])
  }
  rows.push(['Срок выполнения', exact(order.deadline)], ['Дата создания', exact(order.created)])
  if (order.issues.length) rows.push(['Первая выдача', exact(order.issues[0].at)])
  if (order.closedAt && order.issues.length > 1) rows.push(['Последняя выдача', exact(order.closedAt)])
  if (order.previousId && order.previousId !== order.originalId) rows.push(['Предыдущий заказ', '№ ' + order.previousId])
  return <InfoBlock order={order} send={send} title="Дополнительно" rows={rows}
    command={form => ({ type: 'additional', data: {
      kind: value(form, 'kind') as Intake['kind'],
      branch: value(form, 'branch') as Branch, location: value(form, 'location') as Location,
      manager: value(form, 'manager'), technician: value(form, 'technician'),
      master: value(form, 'master') || null, masterCost: optionalMoney(form, 'masterCost'),
      deadline: minskInstant(value(form, 'deadline')), reason: value(form, 'reason'),
    } })}>
    <AdditionalFields order={order} />
  </InfoBlock>
}
