import { useSyncExternalStore } from 'react'

function listen(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function selectedId() {
  const match = /^#\/orders\/(\d+)$/.exec(location.hash)
  return match ? Number(match[1]) : null
}

export function useOrderRoute() {
  const id = useSyncExternalStore(listen, selectedId)
  function open(id: number) {
    history.pushState({ fromOrders: true }, '', '#/orders/' + id)
    window.dispatchEvent(new Event('hashchange'))
  }
  function close() {
    if (history.state?.fromOrders) history.back()
    else location.replace('#/orders')
  }
  return { id, open, close }
}
