import { useState } from 'react'
import { Plus } from 'lucide-react'
import { money } from '../../shared/format'
import { exact } from '../deadline'
import { paymentMethods } from '../demo/catalogs'
import { closed } from '../query'
import { Choice, Editor, type Props } from './OrderEditor'
import { priceText, readMoney, value } from './orderEditorUtils'
import { finance, paymentRows } from './finance'
import type { Payment } from './types'

export function OrderPayments({ order, send }: Props) {
  const [edit, setEdit] = useState(false)
  const { paid, debt, credit } = finance(order)
  const rows = paymentRows(order)
  return <section>
    <div className="group-heading"><h3>Платежи</h3></div>
    <div className="ledger">
      <table aria-label="Платежи">
        <thead><tr>{['Статья', 'Способ оплаты', 'Чек', 'Сотрудник', 'Дата', 'Сумма, BYN'].map(name =>
          <th key={name}>{name}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>
            <td>{row.title}</td><td>{row.method}</td><td data-label="Чек · ">Нет</td><td>{row.by}</td><td>{exact(row.at)}</td><td className="line-price" data-label="BYN · ">{money(row.amount)}</td>
          </tr>)}
          {!rows.length && <tr><td colSpan={6} className="ledger-empty">Платежей пока нет</td></tr>}
        </tbody>
      </table>
      <div className="ledger-action totals">
        {!closed(order) && <button className="text-button" disabled={!debt} onClick={() => setEdit(true)}>
          <Plus />Добавить оплату</button>}
        <span>Всего <b>{money(order.total)}</b></span>
        <span>Предоплата <b>{money(order.advance)}</b></span>
        <span>Оплачено <b>{money(paid)}</b></span>
        <span>Остаток к оплате <b>{money(debt)} BYN</b></span>
        {credit > 0 && <span>Переплата <b>{money(credit)} BYN</b></span>}
      </div>
    </div>
    {edit && <Editor title="Добавить оплату" action="Добавить" onClose={() => setEdit(false)}
      save={form => send({ type: 'pay', amount: readMoney(value(form, 'amount')), method: value(form, 'method') as Payment['method'] })}>
      <label>Сумма, BYN<input required data-focus name="amount" inputMode="decimal" defaultValue={priceText(debt)} /></label>
      <Choice label="Способ оплаты" name="method" options={paymentMethods} value={paymentMethods[0]} />
      <p className="full">Демо · Остаток к оплате {money(debt)} BYN. Деньги не списываются, чек не формируется.</p>
    </Editor>}
  </section>
}
