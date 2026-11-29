import { describe, expect, it } from 'vitest'

import type { ServiceOffering } from '@/@types/service'

import {
  normalizeServiceOfferingPage,
} from './services'

const service: ServiceOffering = {
  id: 'service-1',
  name: 'Pilates',
  durationMinutes: 60,
  price: '150.00',
  capacity: 10,
}

describe('normalizeServiceOfferingPage', () => {
  it('preserva conteúdo e metadados da resposta paginada', () => {
    expect(
      normalizeServiceOfferingPage({
        content: [service],
        page: 1,
        size: 10,
        totalElements: 11,
        totalPages: 2,
        last: true,
      }),
    ).toEqual({
      content: [service],
      page: 1,
      size: 10,
      totalElements: 11,
      totalPages: 2,
      last: true,
    })
  })

  it('normaliza o envelope legado como uma única página', () => {
    expect(
      normalizeServiceOfferingPage(
        { content: [service] },
        { page: 2, size: 5 },
      ),
    ).toEqual({
      content: [service],
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
      last: true,
    })
  })

  it('aceita respostas em array', () => {
    expect(normalizeServiceOfferingPage([], { page: 0, size: 10 })).toEqual({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      last: true,
    })
  })
})
