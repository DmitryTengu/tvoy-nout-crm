import { money } from '../../shared/format'
import type { Order } from '../model'
import { finance } from './finance'

export function OrderFinance({ order }: { order: Order }) {
  const f = finance(order)
  const sections: [string, [string, number][]][] = [
    ['Стоимость для клиента', [
      ['Работы', f.services], ['Товары', f.products], ['Скидки', f.discounts ? -f.discounts : 0], ['Итого', f.total],
    ]],
    ['Себестоимость и маржа', [
      ['Комплектующие', f.parts], ['Внешний мастер', f.master], ['Себестоимость', f.cost], ['Маржа заказа', f.margin],
    ]],
    ['Расчёт с клиентом', [
      ['Предоплата', order.advance], ['Другие оплаты', f.paid - order.advance], ['Всего получено', f.paid],
      [f.credit ? 'Переплата' : 'Задолженность', f.credit || f.debt],
    ]],
  ]
  return <div className="finance-view">
    {sections.map(([title, rows]) => <section key={title}>
      <h3>{title}</h3>
      <dl>{rows.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{money(amount)} BYN</dd></div>)}</dl>
    </section>)}
    <p>Демонстрационный расчёт. Предоплата включена в полученную сумму. В расчёте учтены комплектующие и итоговая стоимость работы мастера.</p>
  </div>
}
