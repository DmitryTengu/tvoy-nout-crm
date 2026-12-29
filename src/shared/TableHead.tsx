import { ArrowDown, ArrowUp } from 'lucide-react'
import { useRef } from 'react'

export interface TableColumn<K> { key: K; width: number; visible: boolean }
export interface TableConfig<K extends string> {
  fields: Record<K, [string, number]>
  minWidth: (key: K) => number
  maxWidth: number
}
interface Head<K extends string> extends TableConfig<K> {
  visible: TableColumn<K>[]
  sort: { key: K; ascending: boolean }
  isMoney: (key: K) => boolean
  onSort: (key: K) => void
  onResize: (key: K, width: number) => void
}

function Resize<K extends string>({ column, resize, fields, minWidth, maxWidth }: TableConfig<K> & {
  column: TableColumn<K>; resize: Head<K>['onResize']
}) {
  const start = useRef({ x: 0, width: 0 })
  const { key, width } = column
  function adjust(next: number) {
    resize(key, Math.max(minWidth(key), Math.min(maxWidth, Math.round(next))))
  }
  return <span className="resizer" role="separator" aria-orientation="vertical" tabIndex={0}
    aria-label={'Ширина · ' + fields[key][0]} aria-valuenow={width} aria-valuemin={minWidth(key)} aria-valuemax={maxWidth}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        adjust(width + (e.key === 'ArrowRight' ? 8 : -8))
      }
    }}
    onDoubleClick={() => adjust(fields[key][1])}
    onPointerDown={e => {
      start.current = { x: e.clientX, width }
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) adjust(start.current.width + e.clientX - start.current.x)
    }} />
}

export function TableHead<K extends string>(props: Head<K>) {
  const { visible, sort, fields, isMoney } = props
  return <>
      <colgroup>{visible.map(col => <col key={col.key} style={{ width: col.width }} />)}</colgroup>
      <thead><tr>{visible.map(col => {
        const { key } = col
        const sorted = key === sort.key
        const Arrow = sort.ascending ? ArrowUp : ArrowDown
        return <th key={key} scope="col" className={isMoney(key) ? 'number' : ''}
          aria-sort={sorted ? (sort.ascending ? 'ascending' : 'descending') : undefined}>
          <button onClick={() => props.onSort(key)} title={'Сортировать · ' + fields[key][0]}>
            <span className="clip">{fields[key][0]}</span>{sorted && <Arrow />}
          </button>
          <Resize {...props} column={col} resize={props.onResize} />
        </th>
      })}</tr></thead>
  </>
}
