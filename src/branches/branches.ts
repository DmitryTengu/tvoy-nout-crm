export const branches = ['Михалова', 'Пушкинская'] as const
export type Branch = typeof branches[number]
export const allBranches = 'Все филиалы'
export type BranchFilter = Branch | typeof allBranches
export const branchOptions = [allBranches, ...branches] as const
export const isBranchFilter = (value: unknown): value is BranchFilter =>
  branchOptions.some(branch => branch === value)
