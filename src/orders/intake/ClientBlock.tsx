import { clearSelection, selection } from '../../clients/intake'
import { coveredDevice, matchContact, type Profile } from '../../clients/history'
import { Warning } from '../../clients/Identity'
import { useState } from 'react'
import { UserRound, UserRoundCheck, X } from 'lucide-react'
import { date } from '../../shared/format'
import { clientTypes, referrals } from '../demo/catalogs'
import { contactOf, deviceOf, emptyDevice } from '../demo/clients'
import type { Equipment, Order } from '../model'
import { matches } from '../query'
import { Catalog, Field, Lookup, TextField, type FormFields, type Suggestion } from './Fields'
import { maskPhone } from './validation'

interface Props { form: FormFields; orders: Order[] }

export function Warranty({ form: { data, update }, orders }: Props) {
  const [query, setQuery] = useState('')
  const original = orders.find(item => item.id === data.originalId)
  if (original) return <div className="selected-client">
    Исходный заказ № {original.id} · {original.client} · {original.device} {original.brand} {original.model}
    <button className="text-button" type="button" onClick={() => update({ originalId: null })}>Изменить</button>
  </div>
  return <Lookup name="original" label="Исходный заказ" value={query} change={setQuery} search
    placeholder="Номер, клиент, телефон или устройство"
    options={orders.filter(item => matches(item, query)).map(order => ({
      title: '№ ' + order.id + ' · ' + order.client + ' · ' + date(order.created),
      detail: [order.device, order.brand, order.model, order.serial].join(' '),
      choose: () => update({ ...contactOf(order), clientId: order.clientId, ...deviceOf(order), originalId: order.id }),
    }))} />
}

export function ClientBlock({ form, clients, now, manual = emptyDevice, standalone = false }: {
  form: FormFields; clients: Profile[]; now: number; standalone?: boolean; manual?: Equipment
}) {
  const { data, update, errors } = form
  const existing = standalone ? undefined : clients.find(c => c.clientId === data.clientId)
  const previous = existing?.history.find(o => o.id === data.previousId)
  const devices = existing?.history.filter((o,i,rows) => rows.findIndex(d => d.deviceId === o.deviceId) === i) ?? []
  const terms = existing ? coveredDevice(existing, data.previousId, data.serial, now) : []
  const person = data.clientType === 'Физическое лицо'
  const name = person ? 'Имя клиента' : data.clientType === 'ИП' ? 'ФИО ИП' : 'Название организации'
  function candidates(input: string): Suggestion[] {
    if (standalone || existing || !input.trim()) return []
    return clients.filter(c => matchContact(c, input)).map(c => ({
      title: <>{c.client} · {c.phone} <Warning client={c} compact /></>,
      detail: 'Заказов — ' + c.count + (c.last ? ' · ' + date(c.last) : '') + (c.warning?.active ? ' · Проблемный клиент' : ''),
      choose: () => update(selection(c)),
    }))
  }
  return <>
    {!standalone && <div className="section-title full"><h2><UserRound />Клиент</h2></div>}
    <div className="segments full" role="group" aria-label="Тип клиента">
      {clientTypes.map(clientType => <button key={clientType} type="button" disabled={!!existing}
        aria-pressed={data.clientType === clientType} onClick={() => update({ clientType })}>{clientType}</button>)}
    </div>
    {existing && <>
      <div className="selected-client full"><UserRoundCheck />Выбран клиент · {existing.client}
        <button type="button" className="icon" aria-label="Отменить выбор клиента" title="Выбрать другого клиента"
          onClick={() => {
            update(clearSelection(data, previous, manual))
            requestAnimationFrame(() => document.getElementById('intake-client')?.focus())
          }}><X /></button>
      </div>
      <Warning client={existing} />
    </>}
    <fieldset className="client-fields full" disabled={!!existing}>
    <Lookup name="client" label={name} value={data.client} change={client => update({ client })}
      options={candidates(data.client)} placeholder={standalone ? name : 'Найти или ввести имя'} search full required error={errors.client} />
    {!person && <>
      <TextField form={form} name="unp" label="УНП" />
      <TextField form={form} name="contact" label="Контактное лицо" />
      <TextField form={form} name="legalAddress" label="Юридический адрес" full />
      <TextField form={form} name="requisites" label="Банковские реквизиты" full multiline />
    </>}
    {(['phone', 'extraPhone'] as const).map(key =>
      <Lookup key={key} name={key} label={key === 'phone' ? 'Основной телефон' : 'Дополнительный телефон'}
        phone search required={key === 'phone'} placeholder="+375 (XX) XXX-XX-XX" value={data[key]}
        change={value => update({ [key]: maskPhone(value) })} error={errors[key]} options={candidates(data[key])} />)}
    </fieldset>
    {existing && <Field name="previousId" label="Устройство клиента" full>
      <select id="intake-previousId" name="previousId" value={data.previousId ?? ''}
        onChange={event => {
          const order = existing.history.find(item => item.id === Number(event.target.value))
          update({ ...(order ? deviceOf(order) : { ...manual, previousId: null }), originalId: null })
        }}>
        <option value="">Новое устройство</option>
        {devices.map(order => <option key={order.id} value={order.id}>
          {order.device} {order.brand} {order.model} · {order.serial || '№ ' + order.id}
        </option>)}
        {data.previousId && !devices.some(d => d.id === data.previousId) &&
          <option value={data.previousId}>{data.device} {data.brand} {data.model} · № {data.previousId}</option>}
      </select>
    </Field>}
    {terms.length > 0 && <div className="coverage full"><strong>Действует гарантия</strong>
      {terms.map((t,i) => <div key={i}>{t.name} · до {t.until}</div>)}</div>}
    <fieldset className="client-fields full" disabled={!!existing}>
    <TextField form={form} name="email" label="Электронная почта" placeholder="name@example.com" />
    <Catalog form={form} name="referral" label="Откуда узнал" items={referrals} placeholder="Выберите источник" />
    <TextField form={form} name="address" label="Адрес" full />
    <TextField form={form} name="comment" label="Комментарий" full multiline />
    </fieldset>
  </>
}
