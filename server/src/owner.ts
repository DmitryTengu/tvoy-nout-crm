import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { audit, db } from './db.js'
import { hashPassword, login, name } from './auth.js'

async function init() {
  if (!process.env.DATABASE_URL) throw Error()
  const tty = process.stdin.isTTY
  const lines = createInterface({input:process.stdin, terminal:!!tty,
    output:new Writable({write(_chunk,_encoding,done){done()}})})
  const iterator = lines[Symbol.asyncIterator]()
  async function ask(prompt:string) {
    process.stdout.write(prompt)
    const result = await iterator.next()
    process.stdout.write('\n')
    if (result.done) throw Error()
    return result.value
  }
  try {
    if (await db.user.count({where:{role:'OWNER'}})) {
      console.log('Владелец уже создан.')
      return
    }
    const username = login.parse(await ask('Логин (3–48, латиница, цифры, ._-): '))
    const display = name.parse(await ask('Имя владельца: '))
    const secret = await ask('Пароль (12–128 символов, ввод скрыт): ')
    if (secret !== await ask('Повторите пароль: ')) throw Error()
    const hash = await hashPassword(secret)
    await db.$transaction(async tx => {
      const owner = await tx.user.create({data:{login:username,name:display,hash,role:'OWNER',permissions:[]}})
      await audit(tx,owner.id,'owner.init','user:'+owner.id)
    })
    console.log('Владелец создан.')
  } finally { lines.close() }
}
init().catch(()=>{console.error('Не удалось создать владельца. Проверьте ввод и подключение к БД.'); process.exitCode=1})
  .finally(()=>db.$disconnect())
