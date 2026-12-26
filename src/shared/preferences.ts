import { useEffect, useState } from 'react'

export function usePreference<T>(name: string, initial: T, parse: (data: unknown) => T) {
  const key = 'tvoy-nout.demo.' + name
  const [value, setValue] = useState<T>(() => {
    try {
      return parse(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // При запрете хранилища оставляем настройки до закрытия страницы.
    }
  }, [key, value])
  return [value, setValue] as const
}
