import { describe, expect, it } from 'vitest'

import {
  packageFormSchema,
  toServicePackageInput,
  type PackageFormValues,
} from './package-form-schema'

const validForm = {
  unitId: 'unit-1',
  serviceId: 'service-1',
  totalSessions: '10',
  totalPrice: '400.00',
  weekDays: ['MONDAY', 'FRIDAY'],
  allowWeekDayEdit: false,
  replicate: false,
  replicateToUnitIds: [],
} satisfies PackageFormValues

describe('packageFormSchema', () => {
  it('aceita sessões iguais ou superiores à frequência, mesmo sem múltiplo exato', () => {
    expect(packageFormSchema.safeParse({
      ...validForm,
      totalSessions: '5',
      weekDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
    }).success).toBe(true)
    expect(packageFormSchema.safeParse({
      ...validForm,
      totalSessions: '3',
    }).success).toBe(true)
  })

  it('converte o formulário em contrato sem nome ou descrição livres', () => {
    expect(toServicePackageInput(validForm, true)).toEqual({
      unitId: 'unit-1',
      serviceId: 'service-1',
      totalSessions: 10,
      totalPrice: '400.00',
      weekDays: ['MONDAY', 'FRIDAY'],
      allowWeekDayEdit: false,
      active: true,
    })
  })

  it('envia apenas destinos marcados quando a replicação está ativa', () => {
    expect(toServicePackageInput({
      ...validForm,
      replicate: true,
      replicateToUnitIds: ['unit-2', 'unit-3'],
    }, true).replicateToUnitIds).toEqual(['unit-2', 'unit-3'])
  })

  it.each([
    [{ ...validForm, totalSessions: '0' }, 'totalSessions'],
    [{ ...validForm, totalSessions: '2', weekDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY'] }, 'totalSessions'],
    [{ ...validForm, totalPrice: '400' }, 'totalPrice'],
    [{ ...validForm, weekDays: [] }, 'weekDays'],
    [{ ...validForm, weekDays: ['MONDAY', 'MONDAY'] }, 'weekDays'],
    [{ ...validForm, weekDays: ['SUNDAY'] }, 'weekDays'],
    [{ ...validForm, weekDays: ['MONDAY', 'SATURDAY'] }, 'weekDays'],
    [{ ...validForm, replicate: true, replicateToUnitIds: [] }, 'replicateToUnitIds'],
    [{ ...validForm, replicate: true, replicateToUnitIds: ['unit-1'] }, 'replicateToUnitIds'],
  ] as const)('rejeita valor inválido no campo %s', (value, field) => {
    const parsed = packageFormSchema.safeParse(value)
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors[field]).toBeTruthy()
    }
  })
})
