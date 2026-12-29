import { currentUser } from './user'
import { ChevronDown, MapPin, Menu, Moon, Sun, Settings } from 'lucide-react'
import { branchOptions, type BranchFilter } from '../branches/branches'
import { Popover } from '../shared/Popover'

interface Props {
  title: string
  branch: BranchFilter
  select: (branch: BranchFilter) => void
  dark: boolean
  toggleTheme: () => void
  openMenu: () => void
}

export function Header({ title, branch, select, dark, toggleTheme, openMenu }: Props) {
  const theme = dark ? 'Включить светлую тему' : 'Включить тёмную тему'
  return (
    <header className="top">
      <button className="icon hamburger" aria-label="Открыть меню" onClick={openMenu}><Menu /></button>
      <h1>{title}</h1>
      <label className="branch">
        <MapPin /><span>{branch}</span><ChevronDown className="chevron" />
        <select aria-label="Филиал" value={branch} onChange={event => select(event.target.value as BranchFilter)}>
          {branchOptions.map(option => <option key={option}>{option}</option>)}
        </select>
      </label>
      <button className="icon theme" aria-label={theme} title={theme} onClick={toggleTheme}>
        {dark ? <Sun /> : <Moon />}
      </button>
      <Popover label="Профиль сотрудника" buttonClass="profile"
        trigger={<><span className="avatar">АМ</span><span>{currentUser}</span><ChevronDown className="chevron" /></>}>
        <div className="identity"><strong>{currentUser}</strong>Менеджер · Демо</div>
        <a href="#/settings"><Settings /> Настройки</a>
      </Popover>
    </header>
  )
}
