import { kopecks } from '../intake/validation.ts'
import { minskInstant } from '../calendar.ts'

export const value = (form: FormData, key: string) => String(form.get(key) ?? '').trim()
export const priceText = (amount: number | null) => amount === null ? '' : (amount / 100).toFixed(2).replace('.', ',')

export function readMoney(input: string) {
  const result = kopecks(input)
  if (result === null) throw new Error('Введите неотрицательную сумму с точностью до копейки')
  return result
}
export function optionalMoney(form: FormData, key: string) {
  const input = value(form, key)
  return input ? readMoney(input) : null
}
export function readTime(form: FormData, key: string) {
  const input = value(form, key)
  if (!input) return null
  const stamp = minskInstant(input)
  if (!Number.isFinite(stamp)) throw new Error('Проверьте дату и время')
  return stamp
}
