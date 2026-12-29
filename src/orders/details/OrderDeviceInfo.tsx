import { money } from '../../shared/format'
import { InfoBlock, Input, type Props } from './OrderEditor'
import { optionalMoney, priceText, value } from './orderEditorUtils'

const fields = [
  ['issue', 'Причина обращения'], ['appearance', 'Внешний вид'], ['device', 'Тип устройства'],
  ['serial', 'IMEI / SN'], ['brand', 'Бренд'], ['model', 'Модель'], ['accessories', 'Комплектация'],
  ['estimate', 'Ориентировочная стоимость'], ['notes', 'Заметки'], ['message', 'Информация для клиента'],
  ['diagnosis', 'Результат диагностики'],
] as const

export function OrderDeviceInfo({ order, send }: Props) {
  return <InfoBlock order={order} send={send} title="Информация"
    rows={fields.map(([key, label]) => [label, key === 'estimate' ?
      order.estimate === null ? '' : money(order.estimate) + ' BYN' : order[key]])}
    command={form => {
      const issue = value(form, 'issue'), device = value(form, 'device'), accessories = value(form, 'accessories')
      if (!issue || !device || !accessories) throw new Error('Проверьте обязательные поля')
      return { type: 'device', data: {
        issue, device, accessories, appearance: value(form, 'appearance'), serial: value(form, 'serial'),
        brand: value(form, 'brand'), model: value(form, 'model'), estimate: optionalMoney(form, 'estimate'),
        notes: value(form, 'notes'), message: value(form, 'message'), diagnosis: value(form, 'diagnosis'),
      } }
    }}>
    {fields.map(([key, label]) =>
      <Input key={key} name={key} label={key === 'estimate' ? label + ', BYN' : label}
        value={key === 'estimate' ? priceText(order.estimate) : order[key]}
        area={['issue', 'appearance', 'accessories', 'notes', 'message', 'diagnosis'].includes(key)}
        required={['issue', 'device', 'accessories'].includes(key)} full={key === 'estimate'} />)}
  </InfoBlock>
}
