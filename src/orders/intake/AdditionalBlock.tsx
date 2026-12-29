import { CalendarDays, ClipboardList } from 'lucide-react'
import { branches } from '../../branches/branches'
import { standardDeadline } from '../calendar'
import { exact } from '../deadline'
import { schedule } from '../schedule'
import { managers, technicians, paymentMethods } from '../demo/catalogs'
import { SelectField, TextField, type FormFields } from './Fields'
import { kopecks } from './validation'

export function AdditionalBlock({ form, now }: { form: FormFields; now: number }) {
  const { data, update, errors } = form
  const branch = data.branch || branches[0]
  const auto = standardDeadline(now, branch)
  const days = schedule[branch].days
  return <>
    <div className="section-title extra-title full"><h2><ClipboardList />Дополнительно</h2></div>
    <SelectField name="branch" label="Филиал" required options={branches} value={data.branch}
      empty="Выберите филиал" error={errors.branch} onChange={branch => update({ branch })} />
    <TextField form={form} name="advance" label="Предоплата, BYN" decimal placeholder="0,00" />
    {Number(kopecks(data.advance)) > 0 &&
      <SelectField name="payment" label="Способ предоплаты" options={paymentMethods} empty="Выберите способ"
        required full value={data.payment} error={errors.payment} onChange={payment => update({ payment })} />}
    <SelectField name="technician" label="Исполнитель" options={technicians} empty="Не назначен"
      value={data.technician} onChange={technician => update({ technician })} />
    <SelectField name="manager" label="Менеджер" options={managers}
      value={data.manager} onChange={manager => update({ manager })} />
    <p className="deadline-hint full"><CalendarDays />
      <span>Срок до {exact(auto)} · <span className="deadline-duration">{days} рабочих дней по Минску</span></span>
    </p>
  </>
}
