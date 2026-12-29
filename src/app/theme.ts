import { useLayoutEffect } from 'react'
import { usePreference } from '../shared/preferences'

export function useTheme() {
  const [dark, setDark] = usePreference('dark', false, value => value === true)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  return { dark, toggleTheme: () => setDark(!dark) }
}
