import { allBranches, branches, type BranchFilter } from '../../branches/branches.ts'
import { currentUser } from '../../app/user.ts'
import { minskInstant } from '../calendar.ts'
import { emptyContact, emptyDevice } from '../demo/clients.ts'
import { documents, paymentMethods } from '../demo/catalogs.ts'
import type { Intake } from '../model.ts'

export interface Draft extends Omit<Intake, 'branch' | 'advance' | 'estimate' | 'customDeadline'> {
  branch: Intake['branch'] | ''
  advance: string
  estimate: string
  deadline: string | null
}

export function initialDraft(branch: BranchFilter): Draft {
  return {
    ...emptyContact, ...emptyDevice, branch: branch === allBranches ? '' : branch,
    clientId: null, previousId: null, kind: 'Платный', originalId: null,
    advance: '', payment: '', manager: currentUser, technician: '', deadline: null, reason: '',
    issue: '', appearance: '', accessories: '', estimate: '', notes: '', message: '',
    repair: 'Не определён', master: '', task: '', transfer: '', prints: [documents[0]], attachments: [],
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
export function validate(data: Draft): Errors {
  const errors: Errors = {}
  if (!data.client.trim()) errors.client = 'Укажите имя или название'
  for (const key of ['phone', 'extraPhone'] as const) {
    if ((key === 'phone' || data[key]) && !/^\+375 \(\d{2}\) \d{3}-\d{2}-\d{2}$/.test(data[key])) {
      errors[key] = 'Введите номер полностью с кодом оператора'
    }
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) errors.email = 'Проверьте электронный адрес'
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
  if (data.deadline !== null && !Number.isFinite(minskInstant(data.deadline))) errors.deadline = 'Проверьте дату и время'
  return errors
}

export function toIntake(data: Draft): Intake {
  const { branch, deadline, ...rest } = data
  if (!branch || Object.keys(validate(data)).length) throw new Error('Проверьте данные заказа')
  const advance = kopecks(data.advance) ?? 0
  return {
    ...rest, branch, advance, payment: advance ? data.payment : '', estimate: kopecks(data.estimate),
    client: data.client.trim(), device: data.device.trim(), issue: data.issue.trim(), accessories: data.accessories.trim(),
    customDeadline: deadline ? minskInstant(deadline) : null, reason: deadline ? data.reason.trim() : '',
    originalId: data.kind === 'Гарантийный' ? data.originalId : null,
    ...(data.clientType === 'Физическое лицо' && { unp: '', contact: '', legalAddress: '', requisites: '' }),
    ...(data.repair !== 'Компонентный' && { master: '', task: '', transfer: '' }),
  }
}
