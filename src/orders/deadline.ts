import { date, time } from '../shared/format.ts'
import { interval } from './calendar.ts'
import type { Order } from './model.ts'
import { inProgress, overdue } from './query.ts'

export const exact = (stamp: number) => date(stamp) + ' · ' + time(stamp)
const plural = new Intl.PluralRules('ru')

function days(n: number) {
  const unit = plural.select(n)
  return n + (unit === 'one' ? ' день' : unit === 'few' ? ' дня' : ' дней')
}

export function remaining(order: Order, now: number) {
  const { deadline, branch } = order
  if (!inProgress(order)) return { label: date(deadline), tone: 'muted' }
  if (overdue(order, now)) {
    const { working, calendar } = interval(deadline, now, branch)
    if (!calendar) return { label: 'Просрочен', tone: 'late' }
    return { label: 'Просрочен на ' + days(Math.max(1, working)), tone: 'late' }
  }
  const { working, calendar } = interval(now, deadline, branch)
  if (calendar < 2) return { label: calendar ? 'Завтра' : 'Сегодня', tone: 'soon' }
  if (working <= 1) return { label: date(deadline), tone: 'soon' }
  return { label: days(working), tone: working === 2 ? 'warning' : '' }
}
