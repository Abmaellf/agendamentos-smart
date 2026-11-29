import { describe, expect, it } from 'vitest'

import {
  serviceOfferingFormSchema,
  toServiceOfferingInput,
} from './service-form-schema'

describe('serviceOfferingFormSchema', () => {
  it('converte o formulário válido para o contrato da API', () => {
    expect(
      toServiceOfferingInput({
        name: '  Pilates  ',
        durationMinutes: '60',
        price: '150.00',
        capacity: '10',
      }),
    ).toEqual({
      name: 'Pilates',
      durationMinutes: 60,
      price: '150.00',
      capacity: 10,
    })
  })

  it.each([
    ['duração acima do limite', { durationMinutes: '481' }],
    ['capacidade acima do limite', { capacity: '11' }],
    ['preço sem duas casas', { price: '150' }],
  ])('rejeita %s', (_label, override) => {
    const result = serviceOfferingFormSchema.safeParse({
      name: 'Pilates',
      durationMinutes: '60',
      price: '150.00',
      capacity: '1',
      ...override,
    })

    expect(result.success).toBe(false)
  })
})
