import { z } from 'zod'

import type { ServiceOfferingInput } from '@/@types/service'

const pricePattern = /^(?:0|[1-9]\d*)(?:\.\d{2})$/

export const serviceOfferingFormSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do serviço.'),
  durationMinutes: z.coerce
    .number()
    .int('Informe um número inteiro.')
    .min(1, 'Informe ao menos 1 minuto.')
    .max(480, 'A duração máxima é de 480 minutos.'),
  price: z
    .string()
    .regex(pricePattern, 'Informe o valor no formato 0.00.'),
  capacity: z.coerce
    .number()
    .int('Informe um número inteiro.')
    .min(1, 'Informe ao menos 1 pessoa.')
    .max(10, 'A capacidade máxima é de 10 pessoas.'),
})

export type ServiceOfferingFormValues = z.input<
  typeof serviceOfferingFormSchema
>

export function toServiceOfferingInput(
  value: ServiceOfferingFormValues,
): ServiceOfferingInput {
  const parsed = serviceOfferingFormSchema.parse(value)

  return {
    name: parsed.name.trim(),
    durationMinutes: parsed.durationMinutes,
    price: parsed.price,
    capacity: parsed.capacity,
  }
}
