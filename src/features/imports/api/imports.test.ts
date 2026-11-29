import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createTestStore } from '@/test/render'
import { server } from '@/test/server'

import { importErrorMessage } from '../model/import-errors'
import {
  normalizeImportSummary,
  patientAppointmentImportsApi,
  toImportFormData,
} from './imports'

const completeSummary = {
  fileName: 'agenda.xlsx',
  sourceSystem: 'ZENFISIO',
  rowsSeen: 2,
  patients: { created: 1, reused: 0 },
  appointments: { created: 2, reused: 0 },
  skipped: 0,
  defaults: {
    unitId: 'unit-a',
    serviceId: 'service-imported',
    serviceCreated: true,
    durationMinutes: 55,
    price: 0,
    capacity: 10,
  },
  warnings: [],
  errors: [],
}

function importFile() {
  return new File(['xlsx-content'], 'agenda.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

describe('patientAppointmentImportsApi', () => {
  it('envia multipart e normaliza o resumo total', async () => {
    const requests: FormData[] = []
    server.use(
      http.post(
        'http://localhost:8080/api/imports/patients-appointments',
        async ({ request }) => {
          requests.push(await request.formData())
          return HttpResponse.json(completeSummary)
        },
      ),
    )
    const store = createTestStore()
    const file = importFile()

    expect((toImportFormData({ file }).get('file') as File).name).toBe(
      'agenda.xlsx',
    )

    const result = await store
      .dispatch(
        patientAppointmentImportsApi.endpoints.importPatientsAppointments.initiate(
          {
            file,
            unitId: 'unit-a',
            serviceId: 'service-a',
            sourceSystem: 'ZENFISIO',
          },
        ),
      )
      .unwrap()

    expect(result.defaults.price).toBe('0.00')
    expect(result.appointments).toEqual({ created: 2, reused: 0 })
    expect(requests).toHaveLength(1)
    expect(requests[0]?.get('unitId')).toBe('unit-a')
    expect(requests[0]?.get('serviceId')).toBe('service-a')
    expect(requests[0]?.get('sourceSystem')).toBe('ZENFISIO')
    expect(requests[0]?.has('file')).toBe(true)
  })

  it('preserva resumo parcial e descarta campos pessoais fora do contrato', () => {
    const result = normalizeImportSummary({
      ...completeSummary,
      skipped: 1,
      warnings: [
        { row: 2, code: 'IMPORT_DURATION_DEFAULTED', message: 'Default usado.' },
      ],
      errors: [
        { row: 3, code: 'PATIENT_AMBIGUOUS', message: 'Linha ambígua.' },
      ],
      cpf: 'não deve chegar ao modelo',
      patientName: 'não deve chegar ao modelo',
    })

    expect(result.skipped).toBe(1)
    expect(result.warnings[0]).toEqual({
      row: 2,
      code: 'IMPORT_DURATION_DEFAULTED',
      message: 'Default usado.',
    })
    expect(result.errors[0]?.code).toBe('PATIENT_AMBIGUOUS')
    expect(result).not.toHaveProperty('cpf')
    expect(result).not.toHaveProperty('patientName')
  })

  it('mantém o erro de contrato da API e produz mensagem operacional', async () => {
    server.use(
      http.post(
        'http://localhost:8080/api/imports/patients-appointments',
        () =>
          HttpResponse.json(
            { code: 'IMPORT_FILE_INVALID', message: 'Arquivo inválido.' },
            { status: 400 },
          ),
      ),
    )
    const store = createTestStore()

    const result = await store.dispatch(
      patientAppointmentImportsApi.endpoints.importPatientsAppointments.initiate(
        { file: importFile() },
      ),
    )

    expect(result).toHaveProperty('error', {
      status: 400,
      data: { code: 'IMPORT_FILE_INVALID', message: 'Arquivo inválido.' },
    })
    expect(importErrorMessage((result as { error?: unknown }).error)).toMatch(
      /não é um XLSX compatível/i,
    )
  })
})
