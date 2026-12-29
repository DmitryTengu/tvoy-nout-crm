import { useState } from 'react'
import { Eye, Printer } from 'lucide-react'
import { Dialog } from '../../shared/Dialog'
import { documents } from '../demo/catalogs'
import type { Intake, Order } from '../model'
import type { FormFields } from './Fields'

type Preview = Pick<Intake, 'prints' | 'branch' | 'device' | 'brand' | 'model' | 'issue' | 'accessories' | 'client' | 'serial'>
export function PrintPreview({ data, onClose }: {
  data: Omit<Preview, 'branch'> & { branch: string; id?: number; items?: Order['items'] }
  onClose: () => void
}) {
  return <Dialog title="Предпросмотр" onClose={onClose}>
    <div className="dialog-body print-preview">
      {data.prints.map(title => <section key={title}>
        <strong>Тестовый документ · Не для выдачи</strong>
        <h3>{title}</h3>
        <p>Демонстрационный образец без реквизитов. Юридическая проверка не проводилась.</p>
        <dl>
          <div><dt>Заказ</dt><dd>{data.id ? '№ ' + data.id : 'Черновик'}</dd></div>
          <div><dt>Филиал</dt><dd>{data.branch || '—'}</dd></div>
          <div><dt>Клиент</dt><dd>{data.client || '—'}</dd></div>
          <div><dt>Устройство</dt><dd>{[data.device, data.brand, data.model, data.serial].filter(Boolean).join(' ') || '—'}</dd></div>
          {title === documents[0] ? <>
            <div><dt>Неисправность</dt><dd>{data.issue || '—'}</dd></div>
            <div><dt>Комплектация</dt><dd>{data.accessories || '—'}</dd></div>
          </> : <div>
            <dt>{data.items ? 'Товары и услуги' : 'Работы'}</dt>
            <dd>{data.items?.map(item => item.name + ' × ' + item.quantity).join(', ') || 'Не указаны'}</dd>
          </div>}
        </dl>
      </section>)}
    </div>
  </Dialog>
}

export function PrintBlock({ form: { data, update } }: { form: FormFields }) {
  const [preview, setPreview] = useState(false)
  return <section className="print-block">
    <div className="section-title">
      <h2><Printer />Печать</h2>
      <button type="button" className="text-button" disabled={!data.prints.length} onClick={() => setPreview(true)}>
        <Eye />Предпросмотр
      </button>
    </div>
    {documents.map(doc => <label key={doc}>
      <input type="checkbox" checked={data.prints.includes(doc)} onChange={event => update({
        prints: event.target.checked ? [...data.prints, doc] : data.prints.filter(item => item !== doc),
      })} />{doc}
    </label>)}
    {preview && <PrintPreview data={data} onClose={() => setPreview(false)} />}
  </section>
}
