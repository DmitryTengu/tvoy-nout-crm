import { Laptop } from 'lucide-react'
import { accessories, appearance, brands, devices, issues, masters } from '../demo/catalogs'
import { repairs } from '../model'
import { Catalog, Field, SelectField, TextField, type FormFields } from './Fields'

export function DeviceBlock({ form }: { form: FormFields }) {
  const { data, update } = form
  return <>
    <div className="section-title full"><h2><Laptop />Информация</h2></div>
    <Catalog form={form} name="issue" label="Причина обращения" items={issues}
      full multiline required placeholder="Выберите или опишите неисправность" />
    <Catalog form={form} name="appearance" label="Внешний вид" items={appearance}
      full multi multiline placeholder="Отметьте следы эксплуатации и повреждения" />
    <Catalog form={form} name="device" label="Тип устройства" required items={devices} placeholder="Выберите тип" />
    <TextField form={form} name="serial" label="IMEI / SN" placeholder="Серийный номер" />
    <Catalog form={form} name="brand" label="Бренд" items={brands} placeholder="Выберите бренд" />
    <TextField form={form} name="model" label="Модель" />
    <Catalog form={form} name="accessories" label="Комплектация" items={accessories}
      full multi multiline required placeholder="Укажите всё, что приняли вместе с устройством" />
    <Field name="locked" label="Пароль устройства">
      <input id="intake-locked" disabled placeholder="Недоступно в демо" />
      <span className="hint">Защищённое хранение подключим позднее</span>
    </Field>
    <TextField form={form} name="estimate" label="Ориентировочная стоимость, BYN" decimal placeholder="0,00" />
    <TextField form={form} name="notes" label="Заметки" full multiline placeholder="Для сотрудников" />
    <TextField form={form} name="message" label="Информация для клиента" full multiline />
    <SelectField name="repair" label="Тип ремонта" options={repairs} full value={data.repair}
      onChange={repair => update({ repair })} />
    {data.repair === 'Компонентный' && <>
      <SelectField name="master" label="Внешний мастер" full options={masters} empty="Не назначен"
        value={data.master} onChange={master => update({ master })} />
      <TextField form={form} name="task" label="Задача мастеру" full multiline />
      <TextField form={form} name="transfer" label="Передаваемая комплектация" full multiline />
    </>}
  </>
}
