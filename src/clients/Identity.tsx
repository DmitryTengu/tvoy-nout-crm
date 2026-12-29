import { TriangleAlert } from 'lucide-react'
import type { Client } from './model'

const colors = ['sky','orange','green','purple','teal','blue','mint']
export function Avatar({ client }: { client: Client }) {
  const initials = client.client.replace(/^(ООО|ИП)\s+/, '').replace(/[«»]/g,'').trim()
    .split(/\s+/).slice(0,2).map(s => s[0]).join('').toUpperCase()
  return <span aria-hidden="true" className="initials client-avatar" data-color={colors[client.clientId % colors.length]}>{initials}</span>
}
export function Warning({ client, compact }: { client?: Client; compact?: boolean }) {
  if (!client?.warning?.active) return null
  return compact ? <TriangleAlert className="client-flag" aria-label="Проблемный клиент" /> :
    <div className="client-warning full"><TriangleAlert /><div><strong>Проблемный клиент</strong>
      {client.warning.note && <div>{client.warning.note}</div>}</div></div>
}
