// Для генерации клиента достаточно встроенного WASM, нативный движок не запускается.
import { resolve } from 'node:path'
process.env.PRISMA_SCHEMA_ENGINE_BINARY = resolve('node_modules/prisma/build/schema_engine_bg.wasm')
process.argv = [process.execPath, resolve('node_modules/prisma/build/index.js'), 'generate']
await import('../node_modules/prisma/build/index.js')
