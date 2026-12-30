import { SchemaEngine } from '@prisma/schema-engine-wasm'
import { PrismaPg } from '@prisma/adapter-pg'
import { bindMigrationAwareSqlAdapterFactory } from '@prisma/driver-adapter-utils'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const path = 'prisma/schema.prisma'
const content = readFileSync(path, 'utf8')
const filters = { externalTables: [], externalEnums: [] }
const connectionString = process.env.DATABASE_URL
const adapter = new PrismaPg({ connectionString, max: 1, idleTimeoutMillis: 100 })
const engine = await SchemaEngine.new({ datamodels: [[path,content]] }, () => {},
  bindMigrationAwareSqlAdapterFactory(adapter))
try {
  if (process.argv[2] === '--initial-sql') {
    const diff = await engine.diff({ from: { tag:'empty' },
      to:{ tag:'schemaDatamodel', files:[{path,content}] }, script:true, exitCode:false, filters })
    console.log(diff.stdout)
  } else {
    if (!connectionString) throw Error('DATABASE_URL отсутствует')
    const baseDir = resolve('prisma/migrations')
    const read = name => readFileSync(resolve(baseDir, name),'utf8')
    const migrationDirectories = readdirSync(baseDir).filter(name => /^\d+_/.test(name)).sort().map(path => ({
      path, migrationFile: { path:'migration.sql', content:{ tag:'ok', value:read(path+'/migration.sql') } },
    }))
    const result = await engine.applyMigrations({ filters, migrationsList:{
      baseDir, migrationDirectories, shadowDbInitScript:'',
      lockfile:{ path:'migration_lock.toml', content:read('migration_lock.toml') },
    } })
    console.log(result.appliedMigrationNames)
  }
} finally { engine.free() }
