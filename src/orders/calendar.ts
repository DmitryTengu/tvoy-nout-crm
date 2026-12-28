import type { Branch } from '../branches/branches.ts'
import { dateKey, time } from '../shared/format.ts'
import { schedule } from './schedule.ts'

const day = 86_400_000
// UTC здесь задаёт только нумерацию календарных дат, независимо от зоны браузера.
const calendarDay = (instant: number) => Date.parse(dateKey(instant))
export const localMinute = (instant: number) => dateKey(instant) + 'T' + time(instant)

export function minskInstant(value: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return NaN
  const wall = Date.parse(value + 'Z')
  if (!Number.isFinite(wall)) return NaN
  const offset = Date.parse(localMinute(wall) + 'Z') - wall
  const instant = wall - offset
  return Number.isFinite(instant) && localMinute(instant) === value ? instant : NaN
}

export function standardDeadline(created: number, branch: Branch) {
  const { weekdays, close, days } = schedule[branch]
  let date = calendarDay(created)
  for (let left = days; left > 0;) {
    date += day
    if (weekdays.includes(new Date(date).getUTCDay())) left--
  }
  return minskInstant(new Date(date).toISOString().slice(0, 10) + 'T' + close)
}

export function interval(from: number, to: number, branch: Branch) {
  const start = calendarDay(from)
  const calendar = (calendarDay(to) - start) / day
  const { weekdays } = schedule[branch]
  let working = Math.floor(calendar / 7) * weekdays.length
  for (let i = 1; i <= calendar % 7; i++) {
    if (weekdays.includes(new Date(start + i * day).getUTCDay())) working++
  }
  return { calendar, working }
}

// Гарантия отсчитывается от местной даты выдачи, с ограничением по последнему дню месяца.
export function warrantyEnd(issued: number, months: number) {
  const local = new Date(calendarDay(issued))
  const day = local.getUTCDate()
  local.setUTCMonth(local.getUTCMonth() + months + 1, 0)
  local.setUTCDate(Math.min(day, local.getUTCDate()))
  return local.toISOString().slice(0, 10).split('-').reverse().join('.')
}
