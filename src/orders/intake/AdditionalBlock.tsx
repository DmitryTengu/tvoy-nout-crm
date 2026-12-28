import { CalendarDays, ClipboardList, RotateCcw } from 'lucide-react'
import { branches } from '../../branches/branches'
import { localMinute, minskInstant, standardDeadline } from '../calendar'
import { exact } from '../deadline'
import { schedule } from '../schedule'
import { managers, technicians, paymentMethods } from '../demo/catalogs'
import { Field, SelectField, TextField, type FormFields } from './Fields'
import { kopecks } from './validation'

export function AdditionalBlock({ form, now }: { form: FormFields; now: number }) {
  const { data, update, errors } = form
  const auto = localMinute(standardDeadline(now, data.branch || branches[0]))
  const value = data.deadline ?? auto
  const days = schedule[data.branch || branches[0]].days
  const manual = data.deadline !== null && data.deadline !== auto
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
    <Field name="deadline" label="Срок выполнения" full error={errors.deadline}>
      <div className="deadline-edit">
        <div className="deadline-picker">
          <input type="datetime-local" name="deadline" id="intake-deadline" value={value}
            aria-invalid={!!errors.deadline} aria-describedby={errors.deadline ? 'error-deadline' : undefined}
            onChange={e => update({ deadline: e.target.value === auto ? null : e.target.value })} />
          {Number.isFinite(minskInstant(value)) && <div aria-hidden="true">{exact(minskInstant(value))}<CalendarDays /></div>}
        </div>
        {manual ? <button className="text-button" type="button" onClick={() => update({ deadline: null, reason: '' })}>
          <RotateCcw />Сбросить</button> : <span>{days} рабочих дней · Минск</span>}
      </div>
    </Field>
    {manual && <TextField form={form} name="reason" label="Причина изменения срока" placeholder="Необязательно" full />}
  </>
}
