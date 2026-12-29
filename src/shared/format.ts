const options = { timeZone: 'Europe/Minsk' }
const day = new Intl.DateTimeFormat('ru-BY', { ...options, year: 'numeric', month: '2-digit', day: '2-digit' })
const clock = new Intl.DateTimeFormat('ru-BY', { ...options, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const decimal = new Intl.NumberFormat('ru-BY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const date = (timestamp: number) => day.format(timestamp)
export const time = (timestamp: number) => clock.format(timestamp)
export const dateKey = (timestamp: number) => date(timestamp).split('.').reverse().join('-')
export const money = (kopecks: number) => decimal.format(kopecks / 100)

export function phoneDigits(input: string) {
  const digits = input.replace(/\D/g, '')
  if (digits.startsWith('80') && digits.length === 11) return '375' + digits.slice(2)
  if (digits.length === 9) return '375' + digits
  return digits
}
