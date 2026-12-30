import { money } from '../../shared/format.ts'
import { masters } from '../demo/masters.ts'
import { amount } from './finance.ts'
import type { MasterTerms } from './types.ts'

export function masterChange(previous: MasterTerms, next: MasterTerms, directory = masters) {
  const { master, masterCost } = next
  if (master !== null && !directory.some(m => m.id === master && (!m.archived || m.id === previous.master))) {
    throw new Error('Выберите мастера из справочника')
  }
  if (masterCost !== null) {
    if (!master) throw new Error('Выберите мастера перед вводом стоимости')
    amount(masterCost)
  }
  if (previous.master === master && previous.masterCost === masterCost) return null
  const before = { master: previous.master, masterCost: previous.masterCost }
  const after = { master, masterCost }
  return { kind: 'master' as const, before, after, text: describeChange(before, after, directory) }
}

function describeChange(before: MasterTerms, after: MasterTerms, directory: typeof masters) {
  const label = ({ master, masterCost }: MasterTerms) => !master ? 'не назначен' :
    (directory.find(m => m.id === master)?.name ?? 'Мастер') + ' · ' + (masterCost === null ? 'стоимость неизвестна' : money(masterCost) + ' BYN')
  return 'Внешний мастер · ' + label(before) + ' → ' + label(after)
}
