import { money } from '../../shared/format'
import type { Order } from '../model'
import { finance, marginPercent, pendingCost } from './finance'

export function OrderFinance({ order }: { order: Order }) {
  const f = finance(order)
  const pending = pendingCost(order)
  const sections: [string, [string, number | string][]][] = [
    ['Стоимость для клиента', [
      ['Работы', f.services], ['Товары', f.products], ['Скидки', f.discounts ? -f.discounts : 0], ['Итого', f.total],
    ]],
    ['Себестоимость и маржа', [
      ['Комплектующие', f.parts], ['Внешний мастер', pending ? 'Неизвестно' : order.master ? f.master : '—'], ['Себестоимость', f.cost], ['Маржа заказа', f.margin],
      ['Маржа в процентах', marginPercent(f)],
    ]],
    ['Расчёт с клиентом', [
      ['Предоплата', order.advance], ['Другие оплаты', f.paid - order.advance], ['Всего получено', f.paid],
      [f.credit ? 'Переплата' : 'Задолженность', f.credit || f.debt],
    ]],
  ]
  return <div className="finance-view">
    {sections.map(([title, rows]) => <section key={title}>
      <h3>{title}</h3>
      {pending && title === 'Себестоимость и маржа' && <p className="cost-warning" role="status">
        Стоимость работы мастера пока неизвестна. Себестоимость и маржа предварительные.
      </p>}
      <dl>{rows.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{typeof amount === 'number' ? money(amount) + ' BYN' : amount}</dd></div>)}</dl>
    </section>)}
    <p>Демонстрационный расчёт. Предоплата включена в полученную сумму. Стоимость мастера учитывается после подтверждения.</p>
  </div>
}
