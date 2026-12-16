import { describe, expect, it } from 'vitest'

import {
  isEmptyAppointmentHour,
  isFutureLocalAppointmentTime,
} from '../model/agenda-cell'

describe('seleção de células da agenda', () => {
  it('considera toda a faixa da hora e ignora expansão apenas visual', () => {
    expect(isEmptyAppointmentHour([], 12)).toBe(true)
    expect(isEmptyAppointmentHour([{ startMinutes: 11 * 60, endMinutes: 12 * 60 }], 12)).toBe(true)
    expect(isEmptyAppointmentHour([{ startMinutes: 12 * 60 + 30, endMinutes: 13 * 60 }], 12)).toBe(false)
    expect(isEmptyAppointmentHour([{ startMinutes: 11 * 60 + 45, endMinutes: 12 * 60 + 15 }], 12)).toBe(false)
    const expandedVisualCard = {
      startMinutes: 11 * 60,
      endMinutes: 12 * 60,
      visualHeightPx: 150,
    }
    expect(isEmptyAppointmentHour([expandedVisualCard], 12)).toBe(true)
  })

  it('compara o instante local da unidade com agora, inclusive em fusos distintos', () => {
    const now = new Date('2026-12-16T15:30:00.000Z')
    expect(isFutureLocalAppointmentTime('2026-12-16', '12:00', 'America/Cuiaba', now)).toBe(true)
    expect(isFutureLocalAppointmentTime('2026-12-16', '11:00', 'America/Cuiaba', now)).toBe(false)
    expect(isFutureLocalAppointmentTime('2026-12-15', '19:00', 'America/Cuiaba', now)).toBe(false)
    expect(isFutureLocalAppointmentTime('2026-12-16', '08:00', 'America/Los_Angeles', now)).toBe(true)
    expect(isFutureLocalAppointmentTime('2026-12-16', '08:00', 'America/New_York', now)).toBe(false)
    expect(isFutureLocalAppointmentTime('2026-02-30', '12:00', 'America/Cuiaba', now)).toBe(false)
  })
})
