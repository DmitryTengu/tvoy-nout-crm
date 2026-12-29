import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Clients } from '../clients/Clients'
import { ClientCard } from '../clients/ClientCard'
import { ClientEditor, type Action } from '../clients/ClientEditor'
import type { Edit } from '../clients/model'
import { projectClients, type Profile } from '../clients/history'
import '../clients/clients.css'
import { ArrowDownUp, ChevronDown, Columns3, Rows3, Check, Funnel, Plus, RotateCcw, Search, SearchX, X } from 'lucide-react'
import { allBranches, type BranchFilter } from '../branches/branches'
import { useCompactTabs, useMobile } from '../shared/useMobile'
import { Dialog } from '../shared/Dialog'
import { Popover } from '../shared/Popover'
import { usePreference } from '../shared/preferences'
import { IntakeForm } from './intake/IntakeForm'
import { canViewFinance } from '../app/user'
import { useOrderRoute } from './details/useOrderRoute'
import { OrderDetails } from './details/OrderDetails'
import { FilterDialog } from './Dialogs'
import type { OrderSource, Order, Intake, Status } from './model'
import { emptyFilters, filterOrders, sortOrders, tabs, inTab, type Tab } from './query'
import { OrderTable } from './table/OrderTable'
import { defaults, fields, minWidth, maxWidth, keys, readColumns, readSort, defaultSort, pageSizes, type Field } from './table/columns'
import { ColumnSettings } from './table/ColumnSettings'
import { Pagination } from './table/Pagination'
import './orders.css'

interface Props {
  root: 'orders' | 'clients'
  source: OrderSource
  branch: BranchFilter
  setBranch: (value: BranchFilter) => void
}

type Panel = 'filters' | 'columns' | 'create' | 'sort' | null

const densities = ['Компактная', 'Обычная', 'Комфортная'] as const
const shortLabels: Record<Tab, string> = {
  'Все заказы': 'Все', 'В работе': 'В работе', 'Готовы к выдаче': 'Готовы',
  'У мастера': 'У мастера', 'Ожидают запчасти': 'Запчасти', 'Просрочены': 'Просрочены', 'Закрытые': 'Закрытые',
}

function QuickTabs({ tab, select, orders, now, mobile }: {
  tab: Tab; select: (name: Tab) => void; orders: Order[]; now: number; mobile: boolean
}) {
  const compact = useCompactTabs()
  const third = tabs.indexOf(tab) < 2 ? tabs[4] : tab
  const visible = compact ? [tabs[0], tabs[1], third] : tabs
  const count = (name: Tab) => orders.filter(order => inTab(order, name, now)).length
  return <div className="tabs">
    {visible.map(name => <button key={name} aria-pressed={name === tab} className={name === 'Просрочены' ? 'urgent' : ''}
      onClick={() => select(name)}>
      {mobile ? shortLabels[name] : name}<span>{count(name)}</span>
    </button>)}
    {compact && <Popover label="Все вкладки" buttonClass="icon" trigger={<ChevronDown />}>
      {tabs.map(name => <button key={name} onClick={() => select(name)}>
        {name}<span>{count(name)}</span>
      </button>)}
    </Popover>}
  </div>
}

export function Orders({ root, source, branch, setBranch }: Props) {
  const mobile = useMobile()
  const snapshot = useSyncExternalStore(source.subscribe,source.snapshot)
  const { orders } = snapshot
  const profiles = useMemo(() => projectClients(snapshot),[snapshot])
  const scoped = useMemo(() => branch === allBranches ? profiles : projectClients(snapshot,branch),[snapshot,branch,profiles])
  const [editor,edit] = useState<number | 'new' | null>(null)
  const [seed,prepare] = useState<{ client: Profile; previous?: Order }>()
  const [load, setLoad] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null)
  const [hiddenId, setHiddenId] = useState<number | null>(null)
  const [density, setDensity] = usePreference<typeof densities[number]>('density', 'Обычная',
    value => densities.find(item => item === value) ?? 'Обычная')
  const [now, setNow] = useState(Date.now)
  const [panel, setPanel] = useState<Panel>(null)
  const [tab, setTab] = useState<Tab>('Все заказы')
  const [filters, setFilters] = useState(emptyFilters)
  const [search, setSearch] = useState('')
  const [pagination, setPagination] = useState({ branch, page: 1 })
  const page = pagination.branch === branch ? pagination.page : 1
  function setPage(value: number, place = branch) {
    setPagination({ branch: place, page: value })
  }
  const [columns, setColumns] = usePreference('columns', defaults, readColumns)
  const [sort, setSort] = usePreference('sort', defaultSort, readSort)
  const [size, setSize] = usePreference('size', 20, v => pageSizes.find(n => n === v) ?? 20)
  const input = useRef<HTMLInputElement>(null)
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    source.list().then(() => {
      if (active) setLoad('ready')
    }).catch(() => { if (active) setLoad('failed') })
    return () => { active = false }
  }, [source, attempt])

  useEffect(() => {
    let timer: number
    function refresh() {
      const current = Date.now()
      setNow(current)
      scheduleTick(current)
    }
    function scheduleTick(current: number) {
      window.clearTimeout(timer)
      timer = window.setTimeout(refresh, 60001 - current % 60000)
    }
    scheduleTick(Date.now())
    document.addEventListener('visibilitychange', refresh)
    function shortcut(e: KeyboardEvent) {
      if (input.current && e.key === '/' && !document.querySelector('dialog[open]') && e.target !== input.current) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    if (!notice || hiddenId) return
    const timer = setTimeout(() => setNotice(null), 2600)
    return () => clearTimeout(timer)
  }, [notice, hiddenId])
  useEffect(() => { viewport.current?.scrollTo({ top: 0 }) }, [page, size, tab, filters, search, branch, sort])

  const route = useOrderRoute(root)
  const client = profiles.find(c => c.clientId === route.clientId)
  const editing = profiles.find(c => c.clientId === editor)
  function intake(client: Profile, previous?: Order) {
    prepare({ client,previous })
    setPanel('create')
  }
  function saveClient(data: Edit, action: Action) {
    const saved = source.saveClient(data,editing?.clientId)
    edit(null)
    setNotice({ id: 0, message: editing ? 'Контакты обновлены' : 'Клиент создан' })
    if (action !== 'save' && route.clientId !== saved.clientId) route.client(saved.clientId)
    if (action === 'order') intake(projectClients(source.snapshot()).find(c => c.clientId === saved.clientId)!)
  }
  const selected = orders.find(item => item.id === route.id)
  const filtered = filterOrders(orders, branch, filters, search)
  const inView = sortOrders(filtered.filter(order => inTab(order, tab, now)), sort)
  const current = Math.min(page, Math.ceil(inView.length / size) || 1)
  const rows = inView.slice((current - 1) * size, current * size)
  const filterCount = Object.values(filters).filter(Boolean).length + Number(branch !== allBranches)

  function clear(next: BranchFilter = allBranches) {
    setFilters(emptyFilters)
    setBranch(next)
    setSearch('')
    setTab('Все заказы')
    setPage(1, next)
    setPanel(null)
  }
  function changeSort(key: Field) {
    setPage(1)
    setSort({ key, ascending: sort.key !== key || !sort.ascending })
    setPanel(null)
  }
  function saveColumns(next: typeof columns, reset: boolean) {
    setColumns(next)
    if (reset || !next.some(item => item.visible && item.key === sort.key)) setSort(defaultSort)
    if (reset) { setSize(20); setPage(1); setDensity('Обычная') }
    viewport.current?.scrollTo({ left: 0 })
    setPanel(null)
  }
  function close() {
    if (pending) return
    prepare(undefined)
    setPanel(null)
    setError('')
  }

  async function changeStatus(id: number, status: Status) {
    setPending(true)
    setError('')
    try {
      await source.changeStatus(id, status)
      setHiddenId(null)
      setNotice({ id, message: 'Заказ № ' + id + ' · ' + status })
    } catch {
      setError('Не удалось изменить статус. Попробуйте ещё раз.')
    } finally { setPending(false) }
  }
  async function create(data: Intake, open: boolean, request: symbol) {
    setPending(true)
    setError('')
    try {
      const order = await source.create(data, request)
      prepare(undefined)
      const visible = filterOrders([order], branch, filters, search).length && inTab(order, tab, now)
      if (visible && root === 'orders') {
        const index = sortOrders([order, ...inView], sort).findIndex(item => item.id === order.id)
        setPage(Math.floor(index / size) + 1)
        requestAnimationFrame(() => viewport.current?.querySelector('[data-order="' + order.id + '"]')
          ?.scrollIntoView({ block: 'nearest' }))
      }
      setPanel(null)
      if (open) route.open(order.id)
      setHiddenId(!open && !visible && root === 'orders' ? order.id : null)
      setNotice({ id: order.id, message: 'Создан заказ № ' + order.id })
    } catch {
      setError('Не удалось создать заказ. Проверьте данные и повторите попытку.')
    } finally { setPending(false) }
  }

  function selectTab(name: Tab) {
    setTab(name)
    setPage(1)
  }

  const linked = profiles.find(c => c.clientId === selected?.clientId)
  return <>
    {root === 'clients' ? <Clients clients={scoped} branch={branch} setBranch={setBranch}
      open={route.client} create={() => edit('new')} /> :
    <section className="orders" aria-label="Список заказов">
    <QuickTabs tab={tab} select={selectTab} mobile={mobile} orders={filtered} now={now} />
    <div className="toolbar">
      <div className="search">
        <Search />
        <input aria-label="Поиск заказов" ref={input} value={search}
          placeholder={mobile ? 'Поиск заказов' : 'Поиск по заказам, клиентам, устройствам'}
          onKeyDown={event => { if (event.key === 'Escape') { setSearch(''); setPage(1) } }}
          onChange={event => { setSearch(event.target.value); setPage(1) }} />
        {search ? <button className="icon" aria-label="Очистить поиск"
          onClick={() => { setSearch(''); setPage(1); input.current?.focus() }}><X /></button> : <kbd>/</kbd>}
      </div>
      <button className="control filter" aria-label="Фильтр" title="Фильтр" onClick={() => setPanel('filters')}>
        <Funnel /><span>Фильтр</span>{filterCount > 0 && <b>{filterCount}</b>}
      </button>
      <Popover label="Ещё" trigger={<>Ещё <ChevronDown className="chevron" /></>}>
        <button onClick={() => setPanel('sort')}><ArrowDownUp />Сортировка</button>
        <button onClick={() => clear()}><X />Сбросить фильтры</button>
        <button onClick={() => saveColumns(defaults, true)}><RotateCcw />Сбросить таблицу</button>
      </Popover>
      {(filterCount > 0 || search) && <button className="text-button clear" onClick={() => clear()}>Сбросить</button>}
      {!mobile && <Popover label="Плотность строк" buttonClass="control density-button"
        trigger={<><Rows3 /><span>{density}</span><ChevronDown className="chevron" /></>}>
        {densities.map(item => <button key={item} aria-pressed={item === density} onClick={() => setDensity(item)}>
          {item}{item === density && <Check />}
        </button>)}
      </Popover>}
      <button className="control columns-button" aria-label="Столбцы" title="Настройка столбцов"
        onClick={() => setPanel('columns')}><Columns3 /><span>Столбцы</span></button>
    </div>

    <div ref={viewport} data-density={density} style={{ scrollPaddingLeft: mobile ? 0 : columns[0].width + 4 }} className="viewport" tabIndex={0} aria-label="Область прокрутки заказов">
      {load === 'loading' ? <div className="placeholder" role="status">Загрузка заказов…</div>
        : load === 'failed' ? <div className="placeholder" role="alert">Не удалось загрузить заказы
          <button className="control" onClick={() => { setLoad('loading'); setAttempt(attempt + 1) }}>Повторить</button></div>
        : !inView.length ? <div className="placeholder">
          <SearchX size={34} /><h2>{orders.length ? 'Заказы не найдены' : 'Заказов пока нет'}</h2>
          {orders.length > 0 && <button className="control" onClick={() => clear()}>Сбросить фильтры</button>}
        </div> : <OrderTable mobile={mobile} rows={rows} columns={columns} sort={sort} now={now}
          pending={pending} onStatus={changeStatus} open={route.open} onSort={changeSort}
          onResize={(key, width) => setColumns(prev => prev.map(col => col.key === key ? { ...col, width } : col))} />}
    </div>

    <Pagination page={current} size={size} count={inView.length} go={setPage}
      setSize={value => { setSize(value); setPage(1) }} />
    <button className="primary create" onClick={() => setPanel('create')} disabled={load !== 'ready'}>
      <Plus /> Заказ
    </button>
    </section>}
    <div role="status" className="toast">{notice?.message}{hiddenId && <>
      <button onClick={() => { route.open(hiddenId); setHiddenId(null); setNotice(null) }}>Открыть заказ</button>
      <button aria-label="Скрыть уведомление" onClick={() => { setHiddenId(null); setNotice(null) }}><X /></button>
    </>}</div>
    {error && !panel && <div role="alert" className="toast">{error}<button className="icon" aria-label="Закрыть" onClick={close}><X /></button></div>}
    {panel === 'filters' && <FilterDialog filters={filters} branch={branch} onClose={close}
      reset={() => clear()} apply={(next, place) => {
        setFilters(next); setBranch(place); setPage(1, place); close()
      }} />}
    {panel === 'columns' && <ColumnSettings defaults={defaults} fields={fields} minWidth={minWidth} maxWidth={maxWidth} onClose={close} columns={columns} save={saveColumns} />}
    {client && <ClientCard key={'client-' + client.clientId} client={client} close={route.close} open={route.open}
      edit={() => edit(client.clientId)} start={previous => intake(client,previous)} now={now} notice={notice?.message ?? ''} />}
    {editor && <ClientEditor key={editor} select={edit} clients={profiles} client={editing} close={() => edit(null)}
      open={id => { edit(null); route.client(id) }} save={saveClient} />}
    {panel === 'create' && <IntakeForm clients={profiles} {...seed} orders={orders} now={now} branch={branch} onClose={close} submit={create} pending={pending} error={error} />}
    {selected && <OrderDetails client={linked} openClient={linked ? () => route.client(linked.clientId) : undefined} key={'order-' + selected.id} order={selected} now={now} close={route.close} canViewFinance={canViewFinance}
      notice={notice?.id === selected.id ? notice.message : ''} send={async command => {
        await source.apply(selected.id, command)
        return true
      }} />}
    {load === 'ready' && route.id !== null && !selected && <Dialog title="Заказ не найден" onClose={route.close}>
      <div className="dialog-body">Заказа № {route.id} нет в этой демосессии.</div>
      <footer><button className="control" onClick={route.close}>К списку заказов</button></footer>
    </Dialog>}
    {panel === 'sort' && <Dialog title="Сортировка" onClose={close}>
      <div className="dialog-body sort-options">
        {keys.map(key => <button key={key} onClick={() => changeSort(key)}>
          {fields[key][0]} {sort.key === key && (sort.ascending ? '↑' : '↓')}
        </button>)}
      </div>
    </Dialog>}
  </>
}
