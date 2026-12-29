import { useState } from 'react'
import { Box, Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import { money } from '../../shared/format'
import { issuedTerms } from './issue'
import { technicians } from '../demo/catalogs'
import { itemCatalog } from '../demo/items'
import { closed } from '../query'
import { Choice, Editor, type Props } from './OrderEditor'
import { priceText, readMoney, value } from './orderEditorUtils'
import { lineTotal } from './finance'
import type { Item } from './types'

function ItemEditor({ order, send, item, onClose }: Props & { item: Item | null; onClose: () => void }) {
  const [selection, setSelection] = useState(0)
  const chosen = item ?? itemCatalog[selection]
  return <Editor title={item ? 'Изменить позицию' : 'Добавить позицию'} onClose={onClose}
    action={item ? 'Сохранить' : 'Добавить'} save={form => send({ type: 'item', item: {
      ...chosen, id: item?.id ?? 0, quantity: Number(value(form, 'quantity')),
      price: readMoney(value(form, 'price')), discount: readMoney(value(form, 'discount') || '0'),
      months: item && issuedTerms(order, item.id) ? item.months : Number(value(form, 'months')), employee: value(form, 'employee'),
    } })}>
    {item ? <h3 className="full">{item.name}</h3> :
      <label className="full">Товар или услуга
        <select data-focus value={selection} onChange={e => setSelection(Number(e.target.value))}>
          {(['Работа', 'Товар'] as const).map(type => <optgroup key={type} label={type === 'Работа' ? 'Услуги' : 'Товары'}>
            {itemCatalog.map((entry, i) => entry.type === type && <option value={i} key={i}>{entry.name}</option>)}
          </optgroup>)}
        </select>
      </label>}
    <Choice name="employee" label="Исполнитель" options={technicians} empty="Не назначен" full
      value={item?.employee ?? order.technician} />
    <label>Количество, шт.<input type="number" name="quantity" required min={1} max={9999} defaultValue={item?.quantity ?? 1} /></label>
    <label>Гарантия, мес.<input key={'w' + selection} type="number" name="months" required min={0} max={120}
      readOnly={!!item && !!issuedTerms(order, item.id)} defaultValue={chosen.months} /></label>
    <label>Цена, BYN<input key={selection} name="price" inputMode="decimal" required defaultValue={priceText(chosen.price)} /></label>
    <label>Скидка за позицию, BYN<input name="discount" inputMode="decimal" defaultValue={priceText(item?.discount ?? 0)} /></label>
    <p className="full">Демо · Товар не списывается со склада. Гарантия отсчитывается от даты выдачи.</p>
  </Editor>
}

export function OrderItems({ order, send }: Props) {
  const [editor, setEditor] = useState<Item | null | undefined>()
  const [remove, setRemove] = useState<Item | null>(null)
  const locked = closed(order)
  return <section>
    <div className="group-heading"><h3>Товары и услуги</h3></div>
    <div className="ledger">
      <table aria-label="Товары и услуги">
        <thead><tr>
          {['Название', 'Исполнитель', 'Количество', 'Гарантия', 'Цена, BYN', 'Скидка, BYN', 'Итого, BYN'].map(name =>
            <th key={name}>{name}</th>)}
          {!locked && <th aria-label="Действия" />}
        </tr></thead>
        <tbody>
          {order.items.map(item => {
            const until = issuedTerms(order, item.id)?.until
            const Icon = item.type === 'Работа' ? Tag : Box
            return <tr key={item.id}>
              <td><span className="item-name"><Icon aria-label={item.type} />{item.name}</span></td>
              <td>{item.employee || '—'}</td>
              <td>{item.quantity} шт.</td>
              <td data-label="Гарантия · ">{item.months ? item.months + ' мес.' : '—'}
                {until && <small>до {until}</small>}
              </td>
              <td data-label="Цена · ">{money(item.price)}</td><td data-label="Скидка · ">{money(item.discount)}</td>
              <td className="line-price" data-label="Итого, BYN · "><b>{money(lineTotal(item))}</b></td>
              {!locked && <td className="item-tools">
                <button className="icon" aria-label={'Изменить · ' + item.name} onClick={() => setEditor(item)}><Pencil /></button>
                <button className="icon" aria-label={'Удалить · ' + item.name} onClick={() => setRemove(item)}><Trash2 /></button>
              </td>}
            </tr>
          })}
          {!order.items.length && <tr><td className="ledger-empty" colSpan={locked ? 7 : 8}>Товары и услуги пока не добавлены</td></tr>}
        </tbody>
      </table>
      {!locked && <div className="ledger-action"><button className="text-button" onClick={() => setEditor(null)}>
        <Plus />Добавить позицию</button></div>}
    </div>
    {editor !== undefined && <ItemEditor item={editor} order={order} send={send} onClose={() => setEditor(undefined)} />}
    {remove && <Editor title="Удалить позицию?" action="Удалить" onClose={() => setRemove(null)}
      save={() => send({ type: 'remove', id: remove.id })}><span className="full">{remove.name} · {money(lineTotal(remove))} BYN</span></Editor>}
  </section>
}
