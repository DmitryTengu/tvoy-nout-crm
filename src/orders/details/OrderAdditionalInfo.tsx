import { branches, type Branch } from '../../branches/branches'
import { localMinute, minskInstant } from '../calendar'
import { exact } from '../deadline'
import { managers, orderTypes, technicians } from '../demo/catalogs'
import { repairs, type Intake, type Repair } from '../model'
import { Choice, InfoBlock, Input, type Props } from './Editor'
import { value } from './editor'

export function OrderAdditionalInfo({ order, send }: Props) {
  const away = order.movement && order.movement !== 'Получено в сервисе'
  return <InfoBlock order={order} send={send} title="Дополнительно" rows={[
    ['Тип заказа', order.kind + (order.originalId ? ' · № ' + order.originalId : '')],
    ['Тип ремонта', order.repair], ['Филиал', order.branch], ['Местонахождение', order.location],
    ['Менеджер', order.manager], ['Исполнитель', order.technician], ['Срок выполнения', exact(order.deadline)],
    ['Дата создания', exact(order.created)], ['Дата закрытия', order.closedAt ? exact(order.closedAt) : ''],
    ...(order.previousId && order.previousId !== order.originalId ?
      [['Предыдущий заказ', '№ ' + order.previousId] as [string, string]] : []),
  ]} command={form => ({ type: 'additional', data: {
    kind: value(form, 'kind') as Intake['kind'], repair: value(form, 'repair') as Repair,
    branch: value(form, 'branch') as Branch, location: away ? order.location : value(form, 'location'),
    manager: value(form, 'manager'), technician: value(form, 'technician'),
    deadline: minskInstant(value(form, 'deadline')),
  } })}>
    <Choice name="kind" label="Тип заказа" options={orderTypes} value={order.kind} />
    <Choice name="repair" label="Тип ремонта" options={repairs} value={order.repair} />
    <Choice name="branch" label="Филиал" options={branches} value={order.branch} />
    {away ? <p>Передачу можно изменить на вкладке «Компонентный ремонт».</p> :
      <Choice name="location" label="Местонахождение" options={[...branches, 'У клиента']} value={order.location} />}
    <Choice name="manager" label="Менеджер" options={managers} value={order.manager} />
    <Choice name="technician" label="Исполнитель" empty="Не назначен" options={technicians} value={order.technician} />
    <Input name="deadline" label="Срок выполнения по Минску" type="datetime-local" value={localMinute(order.deadline)} required full />
  </InfoBlock>
}
