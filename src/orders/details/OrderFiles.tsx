import { useEffect, useRef, useState } from 'react'
import { Camera, FileText, Paperclip } from 'lucide-react'
import { Dialog } from '../../shared/Dialog'
import { closed } from '../query'
import type { Props } from './Editor'
import type { Dispatch } from './types'

export function FileButton({ send, camera, label }: { send: Dispatch; camera?: boolean; label?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const title = camera ? 'Добавить фотографию' : 'Прикрепить файлы'
  return <>
    <button className={label ? 'control' : 'icon'} aria-label={title} title={title} onClick={() => input.current?.click()}>
      {camera ? <Camera /> : <Paperclip />}{label && title}
    </button>
    <input hidden ref={input} type="file" multiple={!camera} accept={camera ? 'image/*' : undefined}
      capture={camera ? 'environment' : undefined} onChange={event => {
        const files = Array.from(event.target.files ?? [])
        if (files.length) send({ type: 'files', files })
        event.target.value = ''
      }} />
  </>
}

function ImagePreview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    ref.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img alt={file.name} ref={ref} />
}

function size(bytes: number) {
  const unit = bytes < 1024 ? 0 : bytes < 1024 ** 2 ? 1 : 2
  return (bytes / (1024 ** unit)).toLocaleString('ru-BY', { maximumFractionDigits: 1 }) + [' Б', ' КБ', ' МБ'][unit]
}

export function OrderFiles({ order, send }: Props) {
  const [preview, setPreview] = useState<File | null>(null)
  return <section className="order-files">
    <div className="group-heading">
      <h3>Вложения ({order.attachments.length})</h3>
      {!closed(order) && <FileButton send={send} label />}
    </div>
    <p>Только тестовые файлы. Вложения доступны в памяти браузера до перезагрузки страницы.</p>
    <ul>
      {order.attachments.map((file, index) => <li key={index}>
        {/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)
          ? <button className="file-thumb" aria-label={'Открыть · ' + file.name} onClick={() => setPreview(file)}>
            <ImagePreview file={file} />
          </button>
          : <div className="file-thumb"><FileText /></div>}
        <b>{file.name}</b><small>{size(file.size)}</small>
      </li>)}
    </ul>
    {preview && <Dialog variant="file-preview" title={preview.name} onClose={() => setPreview(null)}>
      <ImagePreview file={preview} />
    </Dialog>}
  </section>
}
