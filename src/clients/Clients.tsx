import { useEffect, useRef, useState } from 'react'
import { ArrowDownUp, Check, ChevronDown, Columns3, Funnel, Plus, RotateCcw, Rows3, Search, SearchX, X } from 'lucide-react'
import { allBranches, type BranchFilter } from '../branches/branches'
import { usePreference } from '../shared/preferences'
import { useMobile } from '../shared/useMobile'
import { Dialog } from '../shared/Dialog'
import { Popover } from '../shared/Popover'
import { ColumnSettings } from '../orders/table/ColumnSettings'
import { Pagination } from '../orders/table/Pagination'
import { pageSizes, maxWidth } from '../orders/table/columns'
import { referrals } from '../orders/demo/catalogs'
import { ClientFilters } from './table/ClientFilters'
import { ClientTable } from './table/ClientTable'
import { defaultSort, defaults, fields, keys, minWidth, empty, tabs, filter, inTab, sortRows,
  readColumns, readSort, type Tab, type Key, type Column } from './table/query'
import type { Profile } from './history'

const densities = ['Компактная','Обычная'] as const
export function Clients({ clients, branch, setBranch, open, create }: {
  clients: Profile[]; branch: BranchFilter; setBranch: (branch: BranchFilter) => void
  open: (id: number) => void; create: () => void
}) {
  const mobile = useMobile()
  const input = useRef<HTMLInputElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [query, search] = useState('')
  const [filters,setFilters] = useState(empty)
  const [tab,select] = useState<Tab>(tabs[0])
  const [panel,show] = useState<'columns'|'filter'|'sort'|null>(null)
  const [page,setPage] = useState({ branch, n: 1 })
  const [columns,setColumns] = usePreference('clients.columns',defaults,readColumns)
  const [sort,setSort] = usePreference('clients.sort',defaultSort,readSort)
  const [size,setSize] = usePreference('clients.size',20,v => pageSizes.find(n => n === v) ?? 20)
  const [density,setDensity] = usePreference<typeof densities[number]>('clients.density','Обычная',
    v => densities.find(d => d === v) ?? 'Обычная')
  const filtered = clients.filter(row => (branch === allBranches || row.count) && filter(row,filters,query))
  const rows = sortRows(filtered.filter(row => inTab(row,tab)),sort)
  const current = Math.min(page.branch === branch ? page.n : 1, Math.ceil(rows.length/size) || 1)
  const count = Object.values(filters).filter(Boolean).length + Number(branch !== allBranches)
  function go(n = 1, place = branch) { setPage({ branch: place,n }) }
  function close() { show(null) }
  function reset() {
    setFilters(empty); select(tabs[0]); search(''); setBranch(allBranches); go(1,allBranches); close()
  }
  function changeSort(key: Key) {
    setSort({ key, ascending: sort.key !== key || !sort.ascending }); go(); close()
  }
  function save(next: Column[], restore: boolean) {
    setColumns(next)
    if (restore || !next.some(c => c.visible && c.key === sort.key)) setSort(defaultSort)
    if (restore) { setDensity('Обычная'); setSize(20); go() }
    viewport.current?.scrollTo(0,0)
    close()
  }
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (e.key === '/' && !document.querySelector('dialog[open]') && e.target !== input.current) {
        e.preventDefault(); input.current?.focus()
      }
    }
    window.addEventListener('keydown',focus)
    return () => window.removeEventListener('keydown',focus)
  },[])
  useEffect(() => { viewport.current?.scrollTo({ top: 0 }) },[query,branch,tab,filters,page,size,sort])
  return <section className="orders clients" aria-label="Список клиентов">
    <div className="tabs">{tabs.map((t,i) => <button key={t} aria-pressed={tab === t}
      onClick={() => { select(t); go() }}>
      {mobile ? ['Все','Повторные','Активные'][i] : t}<span>{filtered.filter(row => inTab(row,t)).length}</span>
    </button>)}</div>
    <div className="toolbar">
      <div className="search"><Search />
        <input ref={input} aria-label="Поиск клиентов" autoComplete="off" value={query}
          placeholder={mobile ? 'Поиск клиентов' : 'Имя, телефон, заказ или устройство'}
          onChange={e => { search(e.target.value); go() }} onKeyDown={e => { if (e.key === 'Escape') { search(''); go() } }} />
        {query ? <button className="icon" aria-label="Очистить поиск" onClick={() => { search(''); go(); input.current?.focus() }}><X /></button> : <kbd>/</kbd>}
      </div>
      <button className="control filter" aria-label="Фильтр" onClick={() => show('filter')}>
        <Funnel /><span>Фильтр</span>{count > 0 && <b>{count}</b>}
      </button>
      <Popover label="Ещё" trigger={<>Ещё <ChevronDown className="chevron" /></>}>
        <button onClick={() => show('sort')}><ArrowDownUp />Сортировка</button>
        <button onClick={reset}><X />Сбросить фильтры</button>
        <button onClick={() => save(defaults,true)}><RotateCcw />Сбросить таблицу</button>
        {mobile && densities.map(d => <button key={d} onClick={() => setDensity(d)}>{d}{density === d && <Check />}</button>)}
      </Popover>
      {(count > 0 || query) && <button className="text-button clear" onClick={reset}>Сбросить</button>}
      {!mobile && <Popover label="Плотность строк" buttonClass="control density-button"
        trigger={<><Rows3 /><span>{density}</span><ChevronDown className="chevron" /></>}>
        {densities.map(d => <button key={d} onClick={() => setDensity(d)}>{d}{density === d && <Check />}</button>)}
      </Popover>}
      <button className="control columns-button" aria-label="Столбцы" onClick={() => show('columns')}><Columns3 /><span>Столбцы</span></button>
    </div>
    <div className="viewport" ref={viewport} tabIndex={0} data-density={density} style={{ scrollPaddingLeft: mobile ? 0 : columns[0].width }}>
      {rows.length ? <ClientTable rows={rows.slice((current-1)*size,current*size)} columns={columns} sort={sort}
        open={open} mobile={mobile} onSort={changeSort}
        onResize={(key,width) => setColumns(prev => prev.map(c => c.key === key ? { ...c,width } : c))} /> :
        <div className="placeholder"><SearchX /><h2>Клиенты не найдены</h2>
          <button className="control" onClick={create}>Создать клиента</button>
          <button className="text-button" onClick={reset}>Сбросить фильтры</button></div>}
    </div>
    <Pagination page={current} count={rows.length} size={size} go={go} setSize={n => { setSize(n); go() }} />
    <button className="primary create" onClick={create}><Plus />Клиент</button>
    {panel === 'columns' && <ColumnSettings onClose={close} columns={columns} fields={fields} minWidth={minWidth}
      maxWidth={maxWidth} defaults={defaults} save={save} />}
    {panel === 'filter' && <ClientFilters filters={filters} branch={branch} sources={[...new Set([...referrals,...clients.map(c => c.referral).filter(Boolean)])]}
      close={close} reset={reset} apply={(values,b) => { setFilters(values); setBranch(b); go(1,b); close() }} />}
    {panel === 'sort' && <Dialog title="Сортировка" onClose={close}><div className="dialog-body sort-options">
      {keys.map(k => <button key={k} onClick={() => changeSort(k)}>{fields[k][0]} {sort.key === k && (sort.ascending ? '↑' : '↓')}</button>)}
    </div></Dialog>}
  </section>
}
