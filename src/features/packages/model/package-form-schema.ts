import { z } from 'zod'

import type { PackageWeekDay, ServicePackageInput } from '../api/packages'
import { businessWeekDays } from './package-description'

const pricePattern = /^(?:0|[1-9]\d*)(?:\.\d{2})$/

export const packageWeekDays = businessWeekDays

const allWeekDays = [
  ...businessWeekDays,
  'SATURDAY',
  'SUNDAY',
] as const satisfies readonly PackageWeekDay[]

export const packageFormSchema = z
  .object({
    unitId: z.string().trim().min(1, 'Selecione uma unidade.'),
    serviceId: z.string().trim().min(1, 'Selecione um serviço.'),
    totalSessions: z.coerce
      .number()
      .int('Informe um número inteiro.')
      .min(1, 'Informe ao menos uma sessão.'),
    totalPrice: z
      .string()
      .regex(pricePattern, 'Informe o valor no formato 0.00.'),
    weekDays: z
      .array(z.enum(allWeekDays))
      .min(1, 'Selecione ao menos um dia.')
      .refine(
        (days) => new Set(days).size === days.length,
        'Os dias da semana não podem se repetir.',
      )
      .refine(
        (days) =>
          days.every((day) => businessWeekDays.some((allowed) => allowed === day)),
        'Pacotes disponíveis apenas de segunda a sexta.',
      ),
    allowWeekDayEdit: z.boolean(),
    replicate: z.boolean(),
    replicateToUnitIds: z.array(z.string().trim().min(1)),
  })
  .superRefine((value, context) => {
    if (value.totalSessions < value.weekDays.length) {
      context.addIssue({
        code: 'custom',
        message: 'Total de sessões não pode ser menor que a frequência semanal.',
        path: ['totalSessions'],
      })
    }

    if (value.replicate && value.replicateToUnitIds.length === 0) {
      context.addIssue({
        code: 'custom',
        message: 'Selecione ao menos uma unidade para replicar.',
        path: ['replicateToUnitIds'],
      })
    }

    if (
      new Set(value.replicateToUnitIds).size !== value.replicateToUnitIds.length ||
      value.replicateToUnitIds.includes(value.unitId)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Selecione outras unidades sem repetição.',
        path: ['replicateToUnitIds'],
      })
    }
  })

export type PackageFormValues = z.input<typeof packageFormSchema>

export function toServicePackageInput(
  value: PackageFormValues,
  active: boolean,
): ServicePackageInput {
  const parsed = packageFormSchema.parse(value)
  return {
    unitId: parsed.unitId,
    serviceId: parsed.serviceId,
    totalSessions: parsed.totalSessions,
    totalPrice: parsed.totalPrice,
    weekDays: businessWeekDays.filter((day) => parsed.weekDays.includes(day)),
    allowWeekDayEdit: parsed.allowWeekDayEdit,
    active,
    ...(parsed.replicate
      ? { replicateToUnitIds: parsed.replicateToUnitIds }
      : {}),
  }
}
