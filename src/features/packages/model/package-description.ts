import type { PackageWeekDay, ServicePackage } from '../api/packages'

export const businessWeekDays = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
] as const satisfies readonly PackageWeekDay[]

const abbreviations: Record<(typeof businessWeekDays)[number], string> = {
  MONDAY: 'SEG',
  TUESDAY: 'TER',
  WEDNESDAY: 'QUA',
  THURSDAY: 'QUI',
  FRIDAY: 'SEX',
}

export function formatPackageDescription({
  totalSessions,
  serviceName,
  weekDays,
  unitCode,
}: {
  totalSessions: number | string
  serviceName?: string | null
  weekDays: readonly PackageWeekDay[]
  unitCode?: string | null
}): string | null {
  const sessions = Number(totalSessions)
  const service = serviceName?.trim().toLocaleUpperCase('pt-BR')
  const code = unitCode?.trim()
  const selected = businessWeekDays.filter((day) => weekDays.includes(day))

  if (
    !Number.isInteger(sessions) ||
    sessions < 1 ||
    !service ||
    !code ||
    selected.length === 0 ||
    selected.length !== weekDays.length
  ) {
    return null
  }

  const labels = selected.map((day) => abbreviations[day])
  const dayText =
    labels.length === 5
      ? 'SEG A SEX'
      : labels.length === 1
        ? labels[0]
        : `${labels.slice(0, -1).join(', ')} E ${labels[labels.length - 1]}`

  return `${sessions}-${service}-${selected.length}-${dayText}-${code}`
}

export function packageDisplayDescription(
  item: Pick<ServicePackage, 'name' | 'description'>,
) {
  return item.description && item.description === item.name
    ? item.description
    : item.name
}
