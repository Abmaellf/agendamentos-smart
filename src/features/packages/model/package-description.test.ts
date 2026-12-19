import { describe, expect, it } from 'vitest'

import { formatPackageDescription, packageDisplayDescription } from './package-description'

describe('descrição do pacote', () => {
  const base = { totalSessions: 10, serviceName: 'Fisioterapia', unitCode: '001' }

  it.each([
    [['MONDAY', 'FRIDAY'], '10-FISIOTERAPIA-2-SEG E SEX-001'],
    [['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'], '10-FISIOTERAPIA-5-SEG A SEX-001'],
    [['TUESDAY'], '10-FISIOTERAPIA-1-TER-001'],
    [['MONDAY', 'WEDNESDAY', 'FRIDAY'], '10-FISIOTERAPIA-3-SEG, QUA E SEX-001'],
    [['THURSDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY'], '10-FISIOTERAPIA-4-SEG, TER, QUA E QUI-001'],
  ] as const)('ordena os dias e compõe a identificação %j', (weekDays, expected) => {
    expect(formatPackageDescription({ ...base, weekDays })).toBe(expected)
  })

  it('preserva acentos e os zeros do código', () => {
    expect(formatPackageDescription({
      totalSessions: 3,
      serviceName: '  Reabilitação  ',
      weekDays: ['TUESDAY'],
      unitCode: '010',
    })).toBe('3-REABILITAÇÃO-1-TER-010')
  })

  it('não inventa código ou descrição com dados incompletos', () => {
    expect(formatPackageDescription({ ...base, unitCode: null, weekDays: ['MONDAY'] })).toBeNull()
    expect(formatPackageDescription({ ...base, weekDays: ['SUNDAY'] })).toBeNull()
    expect(formatPackageDescription({ ...base, weekDays: [] })).toBeNull()
  })

  it('mantém nome histórico e usa a descrição canônica para pacotes novos', () => {
    expect(packageDisplayDescription({ name: 'Pilates antigo', description: 'Descrição antiga' })).toBe('Pilates antigo')
    expect(packageDisplayDescription({ name: '3-PILATES-1-TER-002', description: '3-PILATES-1-TER-002' })).toBe('3-PILATES-1-TER-002')
  })
})
