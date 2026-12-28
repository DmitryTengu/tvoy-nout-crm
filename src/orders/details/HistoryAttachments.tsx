import { useEffect, useRef, useState } from 'react'
import { Camera, Download, FileText, Paperclip } from 'lucide-react'
import { Dialog } from '../../shared/Dialog'
import type { Dispatch } from './types'

export function FileButton({ send, camera }: { send: Dispatch; camera?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const title = camera ? 'Добавить фотографию' : 'Прикрепить файлы'
  return <>
    <button className="icon" aria-label={title} title={title} onClick={() => input.current?.click()}>
      {camera ? <Camera /> : <Paperclip />}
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

function download(file: File) {
  const link = document.createElement('a')
  link.download = file.name
  link.href = URL.createObjectURL(new Blob([file], { type: 'application/octet-stream' }))
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function HistoryAttachments({ files }: { files: File[] }) {
  const [preview, setPreview] = useState<File | null>(null)
  return <>
    {files.map((file, index) => <div className="history-attachment" key={index}>
      {/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)
        ? <button className="file-thumb" aria-label={'Открыть · ' + file.name} onClick={() => setPreview(file)}>
          <ImagePreview file={file} />
        </button>
        : <div className="file-thumb"><FileText /></div>}
      <div>{file.name}<small>{size(file.size)}</small></div>
      <button className="icon" title="Скачать" aria-label={'Скачать · ' + file.name}
        onClick={() => download(file)}><Download /></button>
    </div>)}
    {preview && <Dialog variant="file-preview" title={preview.name} onClose={() => setPreview(null)}>
      <ImagePreview file={preview} />
    </Dialog>}
  </>
}
