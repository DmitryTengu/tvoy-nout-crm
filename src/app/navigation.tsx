import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Dialog } from '../shared/Dialog'
import { pages } from './routes'

interface Props {
  active: string
  collapsed: boolean
  toggle: () => void
  mobile: boolean
  close: () => void
}

export function Navigation({ active, collapsed, toggle, mobile, close }: Props) {
  const links = (
    <nav aria-label="Разделы CRM">
      {pages.map(({ path, label, icon: Icon }) => (
        <a key={path} href={'#/' + path} aria-label={label} data-tip={label} onClick={close}
          aria-current={active === path ? 'page' : undefined}>
          <Icon /><span>{label}</span>
        </a>
      ))}
    </nav>
  )
  const action = collapsed ? 'Развернуть меню' : 'Свернуть меню'
  return <>
    <aside className="sidebar">
      <a href="#/orders" className="brand" aria-label="TVOY NOUT">
        <img src="/favicon.svg" width="30" height="30" alt="" />
        <span>TVOY <b>NOUT</b></span>
      </a>
      {links}
      <button className="collapse" aria-label={action} data-tip={action} onClick={toggle}>
        {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />} <span>Свернуть</span>
      </button>
    </aside>
    {mobile && <Dialog variant="drawer" title="TVOY NOUT" onClose={close}>{links}</Dialog>}
  </>
}
