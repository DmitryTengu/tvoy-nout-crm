import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

writeFileSync(new URL('../.env', import.meta.url),
  'POSTGRES_PASSWORD=' + randomBytes(32).toString('hex') + '\nCRM_PORT=8090\n',
  { flag: 'wx', mode: 0o600 })
console.log('Локальный файл .env создан. Сохраните его в безопасном месте.')
