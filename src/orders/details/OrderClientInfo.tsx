import { contactOf } from '../demo/clients'
import { phoneDigits } from '../../shared/format'
import { maskPhone } from '../intake/validation'
import type { Contact } from '../model'
import { InfoBlock, Input, type Props } from './OrderEditor'
import { value } from './orderEditorUtils'

export function OrderClientInfo({ order, send, openClient }: Props & { openClient?: () => void }) {
  const person = order.clientType === 'Физическое лицо'
  const fields: [Exclude<keyof Contact, 'clientType'>, string][] = [
    ['client', person ? 'Имя клиента' : order.clientType === 'ИП' ? 'ФИО ИП' : 'Организация'],
    ['phone', 'Основной телефон'], ['extraPhone', 'Дополнительный телефон'], ['email', 'Электронная почта'],
    ['referral', 'Откуда узнал'], ['address', 'Адрес'], ['comment', 'Комментарий'],
  ]
  if (!person) fields.push(['unp', 'УНП'], ['contact', 'Контактное лицо'], ['legalAddress', 'Юридический адрес'], ['requisites', 'Реквизиты'])
  return <InfoBlock order={order} send={send} title="Клиент" rows={fields.map(([key, label]) => [label, key === 'client' && openClient ?
      <button className="client-jump" onClick={openClient}>{order.client}</button> : order[key]])}
    command={form => {
      const data = contactOf(order)
      for (const [key] of fields) data[key] = value(form, key)
      for (const key of ['phone', 'extraPhone'] as const) {
        if (key === 'extraPhone' && !data[key]) continue
        if (!/^(375|80)?\d{9}$/.test(data[key].replace(/[() +-]/g, ''))) throw new Error('Проверьте номер телефона')
        data[key] = maskPhone(phoneDigits(data[key]))
      }
      return { type: 'contact', data }
    }}>
    {fields.map(([key, label]) => <Input key={key} name={key} value={order[key]} label={label}
      required={key === 'phone' || key === 'client'} area={key === 'comment' || key === 'requisites'}
      type={key === 'email' ? 'email' : 'text'} full={key === 'client' || key === 'address'} />)}
  </InfoBlock>
}
