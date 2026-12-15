import { zonedDateTimeToDate } from './appointment-form-schema'

const slotInstantCache = new Map<string, number | null>()

interface AppointmentInterval {
  startMinutes: number
  endMinutes: number
}

export function isEmptyAppointmentHour(
  appointments: readonly AppointmentInterval[],
  hour: number,
) {
  const start = hour * 60
  const end = start + 60
  return appointments.every(
    (appointment) =>
      appointment.startMinutes >= end || appointment.endMinutes <= start,
  )
}

export function isFutureLocalAppointmentTime(
  date: string,
  time: string,
  timeZone: string,
  now: Date,
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return false
  }

  const key = `${date}|${time}|${timeZone}`
  const cached = slotInstantCache.get(key)
  if (cached !== undefined) return cached !== null && cached > now.getTime()

  try {
    const candidate = zonedDateTimeToDate(date, time, timeZone)
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(candidate)
        .map((part) => [part.type, part.value]),
    )
    const localDate = `${parts.year}-${parts.month}-${parts.day}`
    const localTime = `${parts.hour}:${parts.minute}`

    const instant = localDate === date && localTime === time
      ? candidate.getTime()
      : null
    if (slotInstantCache.size >= 512) slotInstantCache.clear()
    slotInstantCache.set(key, instant)
    return instant !== null && instant > now.getTime()
  } catch {
    if (slotInstantCache.size >= 512) slotInstantCache.clear()
    slotInstantCache.set(key, null)
    return false
  }
}
