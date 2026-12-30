import { execFileSync } from 'node:child_process'
const git = (...args) => execFileSync('git', args, { maxBuffer: 8e6 })
const files = git('ls-files', '-z').toString().split('\0').filter(Boolean)
const seen = new Set()
for (const file of files) {
  const name = file.normalize('NFC').toLowerCase()
  if (seen.has(name)) throw Error('Конфликт имён для Windows: '+file)
  seen.add(name)
  if (/(^|\/)(\.env($|\.)|uploads?\/|attachments\/|backups?\/|volumes\/|pgdata\/)|\.(csv|tsv|xlsx?|dump|bak|backup|env|pem|key|log|zip|gz|sql)$/i.test(file)
    && file!=='.env.example' && !/^server\/prisma\/migrations\/\d+_\w+\/migration\.sql$/.test(file)) throw Error(file)
  if (/\.png$/i.test(file)) continue
  const body = git('show', ':'+file).toString()
  if (/-----BEGIN [^-]+PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{28,}|github_pat_\w{32,}|AKIA[A-Z\d]{16}|postgres(?:ql)?:\/\/[^\s:]+:[^$\s@]+@|^POSTGRES_PASSWORD=.+|\+375 \((?!00)\d\d\) \d{3}-\d\d-\d\d/m.test(body))
    throw Error('Проверьте конфиденциальные данные в '+file)
}
console.log('Проверено путей в индексе Git:',files.length)
