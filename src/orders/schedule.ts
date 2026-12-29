import { branches, type Branch } from '../branches/branches.ts'

const regular = { weekdays: [1, 2, 3, 4, 5, 6], open: '12:00', close: '20:00', days: 5 }
export const schedule: Record<Branch, typeof regular> = {
  [branches[0]]: regular,
  [branches[1]]: regular,
}
