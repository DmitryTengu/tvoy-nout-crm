import type { Status } from '../model'
import { activeStatuses } from '../query'
import { Choice, Editor, Input, type Props } from './OrderEditor'
import { value } from './orderEditorUtils'

export function ReopenOrder({ order, send, close }: Props & { close: () => void }) {
  return <Editor title={'Повторно открыть заказ №' + order.id + '?'} action="Открыть повторно" onClose={close}
    save={form => send({ type: 'reopen', status: value(form, 'status') as Status, reason: value(form, 'reason') })}>
    <p className="full">Заказ станет доступен для редактирования. Существующие платежи и история будут сохранены.</p>
    <Choice name="status" label="Новый статус" options={activeStatuses} value="В ремонте" full />
    <Input name="reason" label="Причина повторного открытия (необязательно)" value="" area />
    <p className="full">Срок и местонахождение не изменятся. Для нового гарантийного обращения создайте отдельный заказ.</p>
  </Editor>
}
