import { allBranches, branches, type Branch, type BranchFilter } from '../../branches/branches.ts'
import { currentUser, workBranch } from '../../app/user.ts'
import { emptyContact, emptyDevice } from '../demo/clients.ts'
import { documents, paymentMethods } from '../demo/catalogs.ts'
import type { Contact, Intake } from '../model.ts'

export interface Draft extends Omit<Intake, 'branch' | 'advance' | 'estimate'> {
  branch: Intake['branch'] | ''
  advance: string
  estimate: string
}

export function initialDraft(branch: BranchFilter, workplace: Branch | null = workBranch): Draft {
  return {
    ...emptyContact, ...emptyDevice, branch: branch === allBranches ? workplace ?? '' : branch,
    clientId: null, previousId: null, kind: 'Платный', originalId: null,
    advance: '0', payment: '', manager: currentUser, technician: '',
    issue: '', appearance: '', accessories: '', estimate: '', notes: '', message: '',
    prints: [documents[0]], attachments: [],
  }
}

export function kopecks(text: string) {
  if (!/^\d{1,10}([.,]\d{1,2})?$/.test(text.trim())) return null
  const [whole, fraction = ''] = text.trim().split(/[.,]/)
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

export function maskPhone(input: string) {
  const digits = input.replace(/\D/g, '')
  if (!digits) return input === '+' ? '+' : ''
  if (digits === '3' || digits === '37') return '+' + digits
  if (digits === '8' || digits === '80') return digits
  const local = digits.replace(/^375|^80(?=\d)/, '').slice(0, 9)
  if (!local) return '+375'
  return '+375 (' + local.slice(0, 2) + (local.length > 2 ? ') ' + local.slice(2, 5) : '')
    + (local.length > 5 ? '-' + local.slice(5, 7) : '') + (local.length > 7 ? '-' + local.slice(7) : '')
}

export type Errors = Partial<Record<keyof Draft, string>>
export function validateContact(data: Contact): Errors {
  const errors: Errors = {}
  if (!data.client.trim()) errors.client = 'Укажите имя или название'
  for (const key of ['phone', 'extraPhone'] as const) {
    if ((key === 'phone' || data[key]) && !/^\+375 \(\d{2}\) \d{3}-\d{2}-\d{2}$/.test(data[key])) {
      errors[key] = 'Введите номер полностью с кодом оператора'
    }
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) errors.email = 'Проверьте электронный адрес'
  return errors
}

export function validate(data: Draft): Errors {
  const errors = validateContact(data)
  if (data.branch === '' || !branches.includes(data.branch)) errors.branch = 'Выберите филиал приёмки'
  if (!data.issue.trim()) errors.issue = 'Опишите неисправность'
  if (!data.device.trim()) errors.device = 'Укажите тип устройства'
  if (!data.accessories.trim()) errors.accessories = 'Перечислите принятые предметы'
  for (const key of ['advance', 'estimate'] as const) {
    if (data[key] && kopecks(data[key]) === null) errors[key] = 'Укажите сумму от 0 с точностью до копейки'
  }
  if (Number(kopecks(data.advance)) > 0 && (!data.payment || !paymentMethods.includes(data.payment))) {
    errors.payment = 'Выберите способ предоплаты'
  }
  return errors
}

export function toIntake(data: Draft): Intake {
  const { branch, ...rest } = data
  if (!branch || Object.keys(validate(data)).length) throw new Error('Проверьте данные заказа')
  const advance = kopecks(data.advance) ?? 0
  return {
    ...rest, branch, advance, payment: advance ? data.payment : '', estimate: kopecks(data.estimate),
    client: data.client.trim(), device: data.device.trim(), issue: data.issue.trim(), accessories: data.accessories.trim(),
    originalId: data.kind === 'Гарантийный' ? data.originalId : null,
    ...(data.clientType === 'Физическое лицо' && { unp: '', contact: '', legalAddress: '', requisites: '' }),
  }
}
