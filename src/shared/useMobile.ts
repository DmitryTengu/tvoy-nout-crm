import { useSyncExternalStore } from 'react'

function mediaStore(query: string) {
  const media = window.matchMedia(query)
  return {
    subscribe(listener: () => void) {
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    },
    matches: () => media.matches,
  }
}

const mobile = mediaStore('(max-width: 650px)')
const compactTabs = mediaStore('(max-width: 1010px)')
export function useMobile() {
  return useSyncExternalStore(mobile.subscribe, mobile.matches)
}
export function useCompactTabs() {
  return useSyncExternalStore(compactTabs.subscribe, compactTabs.matches)
}
