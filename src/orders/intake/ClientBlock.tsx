import { useMemo, useState } from 'react'
import { UserRound, UserRoundCheck, UserRoundPlus } from 'lucide-react'
import { date } from '../../shared/format'
import { clientTypes, referrals } from '../demo/catalogs'
import { contactOf, deviceOf, directory, emptyContact, emptyDevice, findClients } from '../demo/clients'
import type { Order } from '../model'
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

export function ClientBlock({ form, orders }: Props) {
  const { data, update, errors } = form
  const clients = useMemo(() => directory(orders), [orders])
  const [creating, setCreating] = useState(false)
  const existing = data.clientId !== null ? clients.get(data.clientId) : undefined
  const person = data.clientType === 'Физическое лицо'
  const name = person ? 'Имя клиента' : data.clientType === 'ИП' ? 'ФИО ИП' : 'Название организации'
  function resetClient() {
    setCreating(true)
    if (existing) update({ ...emptyContact, clientType: data.clientType, clientId: null, originalId: null,
      ...(data.previousId && emptyDevice), previousId: null })
    document.getElementById('intake-client')?.focus()
  }
  function candidates(input: string): Suggestion[] {
    if (creating || existing || !input.trim()) return []
    const results = findClients(clients, input).map(({ latest, count }) => ({
      title: latest.client + ' · ' + latest.phone,
      detail: 'Заказов — ' + count + ' · Последнее обращение ' + date(latest.created),
      choose: () => update({ ...contactOf(latest), clientId: latest.clientId, previousId: null, originalId: null }),
    }))
    return results.length ? [...results, { title: '+ Создать нового клиента', choose: () => setCreating(true) }] : []
  }
  return <>
    <div className="section-title full">
      <h2><UserRound />Клиент</h2>
      <button type="button" className="text-button" onClick={() => creating && !existing ? setCreating(false) : resetClient()}>
        <UserRoundPlus />{creating && !existing ? 'Искать клиента' : 'Новый клиент'}</button>
    </div>
    <div className="segments full" role="group" aria-label="Тип клиента">
      {clientTypes.map(clientType => <button key={clientType} type="button" disabled={!!existing}
        aria-pressed={data.clientType === clientType} onClick={() => update({ clientType })}>{clientType}</button>)}
    </div>
    {existing && <div className="selected-client full"><UserRoundCheck />Выбран клиент · {existing.latest.client}</div>}
    {creating && !existing && <div className="selected-client full">Будет создан новый клиент</div>}
    <Lookup name="client" label={name} value={data.client} change={client => update({ client })}
      options={candidates(data.client)} placeholder="Найти или ввести имя" search full required error={errors.client} />
    {!person && <>
      <TextField form={form} name="unp" label="УНП" />
      <TextField form={form} name="contact" label="Контактное лицо" />
      <TextField form={form} name="legalAddress" label="Юридический адрес" full />
      <TextField form={form} name="requisites" label="Дополнительные реквизиты" full multiline />
    </>}
    {(['phone', 'extraPhone'] as const).map(key =>
      <Lookup key={key} name={key} label={key === 'phone' ? 'Основной телефон' : 'Дополнительный телефон'}
        phone search required={key === 'phone'} placeholder="+375 (XX) XXX-XX-XX" value={data[key]}
        change={value => update({ [key]: maskPhone(value) })} error={errors[key]} options={candidates(data[key])} />)}
    {existing && <Field name="previousId" label="Устройство клиента" full>
      <select id="intake-previousId" name="previousId" value={data.previousId ?? ''}
        onChange={event => {
          const order = orders.find(item => item.id === Number(event.target.value))
          update({ ...(order ? deviceOf(order) : { ...emptyDevice, previousId: null }), originalId: null })
        }}>
        <option value="">Новое устройство</option>
        {existing.devices.map(order => <option key={order.id} value={order.id}>
          {order.device} {order.brand} {order.model} · {order.serial || '№ ' + order.id}
        </option>)}
        {data.previousId && !existing.devices.some(d => d.id === data.previousId) &&
          <option value={data.previousId}>{data.device} {data.brand} {data.model} · № {data.previousId}</option>}
      </select>
    </Field>}
    <TextField form={form} name="email" label="Электронная почта" placeholder="name@example.com" />
    <Catalog form={form} name="referral" label="Откуда узнал" items={referrals} placeholder="Выберите источник" />
    <TextField form={form} name="address" label="Адрес" full />
    <TextField form={form} name="comment" label="Комментарий" full multiline />
  </>
}
