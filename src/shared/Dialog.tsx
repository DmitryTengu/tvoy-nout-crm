import { useLayoutEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  variant?: string
}

export function Dialog({ title, onClose, children, variant = '' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} className={variant}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="dialog-content">
        <header><h2 id={id}>{title}</h2>
          <button type="button" className="icon" aria-label="Закрыть" onClick={onClose}><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
