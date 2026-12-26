import { useSyncExternalStore } from 'react'

const media = window.matchMedia('(max-width: 650px)')
function subscribe(listener: () => void) {
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
export function useMobile() {
  return useSyncExternalStore(subscribe, () => media.matches)
}
