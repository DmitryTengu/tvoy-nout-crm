import { useSyncExternalStore } from 'react'

// В history.state попадает только непрозрачный ключ. Контакты и ID клиента остаются в памяти.
type View = { order?: number; client?: number; top: 'order' | 'client' }
const views = new Map<string, View>()
function listen(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
    window.removeEventListener('popstate', onChange)
  }
}
function current() { return history.state?.view ?? location.hash }
export function useOrderRoute(root: 'clients' | 'orders') {
  const view = views.get(useSyncExternalStore(listen, current))
  const match = /^#\/(?:clients\/orders|orders)\/(\d+)$/.exec(location.hash)
  const id = view?.order ?? (match ? Number(match[1]) : null)
  function show(next: View) {
    const key = crypto.getRandomValues(new Uint32Array(4)).join('-')
    views.set(key, next)
    const suffix = next.top === 'client' ? '/card' : (root === 'clients' ? '/orders/' : '/') + next.order
    history.pushState({ view: key }, '', '#/' + root + suffix)
    window.dispatchEvent(new Event('hashchange'))
  }
  function close() {
    if (view) history.back()
    else location.replace('#/' + root)
  }
  return {
    id: view?.top === 'client' ? null : id, clientId: view?.client, close,
    open(order: number) {
      if (view?.top === 'client' && id === order) return close()
      show({ order, client: view?.client, top: 'order' })
    },
    client(client: number) {
      if (view?.top === 'order' && view.client === client) return close()
      if (view?.client !== client) show({ client, order: id ?? undefined, top: 'client' })
    },
  }
}
