interface Master {
  id: string
  name: string
  specialty: string
  archived: boolean
}

export const masters: readonly Master[] = [
  { id: 'm1', name: 'Мастер 1', specialty: 'Ноутбуки', archived: false },
  { id: 'm2', name: 'Мастер 2', specialty: 'Телефоны и прочая техника', archived: false },
]

export function masterName(id: string | null) {
  return masters.find(entry => entry.id === id)?.name ?? 'Не назначен'
}
