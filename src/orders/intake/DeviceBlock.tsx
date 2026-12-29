import { Laptop } from 'lucide-react'
import { accessories, appearance, brands, devices, issues } from '../demo/catalogs'
import { Catalog, Field, TextField, type FormFields } from './Fields'

export function DeviceBlock({ form }: { form: FormFields }) {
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
  </>
}
