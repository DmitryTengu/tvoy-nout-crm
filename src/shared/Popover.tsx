import { useEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  label: string
  trigger: ReactNode
  children: ReactNode
  buttonClass?: string
}

export function Popover({ label, trigger, children, buttonClass = 'control' }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  return (
    <div className="popover" ref={root}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
      onKeyDown={e => {
        if (e.key === 'Escape') {
          setOpen(false)
          button.current?.focus()
        }
      }}>
      <button ref={button} className={buttonClass} aria-label={label}
        aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      {open && <div className="popup" onClick={() => { setOpen(false); button.current?.focus() }}>{children}</div>}
    </div>
  )
}
