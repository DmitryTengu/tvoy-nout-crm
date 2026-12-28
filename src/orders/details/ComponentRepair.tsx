import { ArrowLeftRight, Bike, Store, Wrench } from 'lucide-react'
import { money } from '../../shared/format'
import { localMinute } from '../calendar'
import { exact } from '../deadline'
import { masters } from '../demo/catalogs'
import { closed } from '../query'
import { Choice, InfoBlock, Input, type Props } from './Editor'
import { optionalMoney, priceText, readTime, value } from './editor'
import { formatDuration, masterDuration } from './masterTime'
import { moves } from './types'

const icons = [Bike, Wrench, ArrowLeftRight, Store]
const sum = (price: number | null) => price === null ? '' : money(price) + ' BYN'

export function ComponentRepair({ order, send, run, now }: Props & { now: number; run: Props['send'] }) {
  return <div className="component-view">
    <section>
      <div className="group-heading"><h3>Местонахождение</h3></div>
      <p className="where">{order.location}</p>
      {!closed(order) && <div className="move-actions">
        {moves.map((step, index) => {
          const Icon = icons[index]
          return <button key={step} className="control" disabled={order.movement === step}
            aria-pressed={order.movement === step} onClick={() => run({ type: 'move', step })}>
            <Icon />{step}
          </button>
        })}
      </div>}
      <p>Передача меняет местонахождение. Статус и срок ремонта сохраняются.</p>
    </section>
    <InfoBlock title="Компонентный ремонт" order={order} send={send} rows={[
      ['Внешний мастер', order.master], ['Задача мастеру', order.task],
      ['Предмет передачи', (order.partOnly ? 'Компонент · ' : 'Устройство · ') + (order.transfer || order.device)],
      ['Дата передачи', order.sentAt ? exact(order.sentAt) : ''], ['Результат диагностики', order.masterDiagnosis],
      ['Время у мастера', formatDuration(masterDuration(order, now))],
      ['Согласовано с клиентом', sum(order.agreedPrice)],
      ['Предварительная стоимость мастера', sum(order.preliminary)], ['Итоговая стоимость мастера', sum(order.finalCost)],
      ['Результат ремонта', order.result], ['Дата возврата', order.returnedAt ? exact(order.returnedAt) : ''],
      ['Гарантия мастера', order.masterWarranty], ['Комментарий', order.masterComment],
    ]} command={form => ({ type: 'component', data: {
      master: value(form, 'master'), task: value(form, 'task'), transfer: value(form, 'transfer'),
      partOnly: value(form, 'subject') === 'Компонент', sentAt: readTime(form, 'sentAt'),
      agreedPrice: optionalMoney(form, 'agreedPrice'),
      masterDiagnosis: value(form, 'masterDiagnosis'), preliminary: optionalMoney(form, 'preliminary'),
      finalCost: optionalMoney(form, 'finalCost'), result: value(form, 'result'), returnedAt: readTime(form, 'returnedAt'),
      masterWarranty: value(form, 'masterWarranty'), masterComment: value(form, 'masterComment'),
    } })}>
      <Choice label="Внешний мастер" name="master" value={order.master} options={masters} empty="Не назначен" />
      <Choice label="Что передаём" name="subject" value={order.partOnly ? 'Компонент' : 'Устройство'}
        options={['Устройство', 'Компонент']} />
      <Input name="task" label="Задача мастеру" value={order.task} area />
      <Input name="transfer" label="Устройство или компонент" value={order.transfer} full />
      <Input name="sentAt" label="Дата передачи" value={order.sentAt ? localMinute(order.sentAt) : ''} type="datetime-local" />
      <Input name="returnedAt" label="Дата возврата" value={order.returnedAt ? localMinute(order.returnedAt) : ''} type="datetime-local" />
      <Input name="masterDiagnosis" label="Результат диагностики" area value={order.masterDiagnosis} />
      <Input name="agreedPrice" label="Согласовано с клиентом, BYN" value={priceText(order.agreedPrice)} full />
      <Input name="preliminary" label="Оценка мастера, BYN" value={priceText(order.preliminary)} />
      <Input name="finalCost" label="Итог мастера, BYN" value={priceText(order.finalCost)} />
      <Input name="result" label="Результат ремонта" value={order.result} area />
      <Input name="masterWarranty" label="Гарантия мастера" value={order.masterWarranty} full />
      <Input name="masterComment" label="Комментарий" area value={order.masterComment} />
    </InfoBlock>
  </div>
}
