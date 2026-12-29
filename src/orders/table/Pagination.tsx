import { ChevronLeft, ChevronRight } from 'lucide-react'
import { pageSizes } from './columns'

interface Props {
  page: number
  size: number
  count: number
  go: (page: number) => void
  setSize: (size: number) => void
}

export function Pagination({ page, size, count, go, setSize }: Props) {
  const pages = Math.ceil(count / size)
  const first = Math.max(1, Math.min(page - 2, pages - 4))
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, index) => first + index)
  return <footer className="pagination">
    <span>{count ? (page - 1) * size + 1 : 0}–{Math.min(page * size, count)} из {count}</span>
    <label><span>На странице</span>
      <select aria-label="Строк на странице" value={size} onChange={e => setSize(Number(e.target.value))}>
        {pageSizes.map(n => <option key={n}>{n}</option>)}
      </select>
    </label>
    <div className="pages">
      <button className="icon" aria-label="Предыдущая страница" disabled={page === 1}
        onClick={() => go(page - 1)}><ChevronLeft /></button>
      {numbers.map(n =>
        <button key={n} className="icon page" aria-label={'Страница ' + n}
          aria-current={page === n ? 'page' : undefined} onClick={() => go(n)}>{n}</button>)}
      <span>{page} / {pages || 1}</span>
      <button className="icon" aria-label="Следующая страница" disabled={page >= pages}
        onClick={() => go(page + 1)}><ChevronRight /></button>
    </div>
  </footer>
}
