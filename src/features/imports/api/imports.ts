import type {
  ImportCount,
  ImportIssue,
  PatientAppointmentImportInput,
  PatientAppointmentImportSummary,
} from '@/@types/data-import'
import { baseApi } from '@/lib/base-api'

function recordOf(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function requiredString(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Resposta de importação inválida: ${field}.`)
  }
  return value
}

function nonNegativeInteger(value: unknown, field: string) {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    throw new Error(`Resposta de importação inválida: ${field}.`)
  }
  return value
}

function normalizeCount(value: unknown, field: string): ImportCount {
  const record = recordOf(value)
  if (!record) throw new Error(`Resposta de importação inválida: ${field}.`)
  return {
    created: nonNegativeInteger(record.created, `${field}.created`),
    reused: nonNegativeInteger(record.reused, `${field}.reused`),
  }
}

function normalizeIssue(value: unknown): ImportIssue | null {
  const record = recordOf(value)
  if (!record) return null
  try {
    return {
      row: nonNegativeInteger(record.row, 'issue.row'),
      code: requiredString(record.code, 'issue.code'),
      message: requiredString(record.message, 'issue.message'),
    }
  } catch {
    return null
  }
}

function normalizeIssues(value: unknown) {
  return Array.isArray(value)
    ? value
        .map(normalizeIssue)
        .filter((issue): issue is ImportIssue => issue !== null)
    : []
}

function normalizePrice(value: unknown) {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value.toFixed(2)
  }
  throw new Error('Resposta de importação inválida: defaults.price.')
}

export function normalizeImportSummary(
  value: unknown,
): PatientAppointmentImportSummary {
  const record = recordOf(value)
  const defaults = recordOf(record?.defaults)
  if (!record || !defaults) {
    throw new Error('Resposta de importação inválida.')
  }

  return {
    fileName: requiredString(record.fileName, 'fileName'),
    sourceSystem: requiredString(record.sourceSystem, 'sourceSystem'),
    rowsSeen: nonNegativeInteger(record.rowsSeen, 'rowsSeen'),
    patients: normalizeCount(record.patients, 'patients'),
    appointments: normalizeCount(record.appointments, 'appointments'),
    skipped: nonNegativeInteger(record.skipped, 'skipped'),
    defaults: {
      unitId: requiredString(defaults.unitId, 'defaults.unitId'),
      serviceId: requiredString(defaults.serviceId, 'defaults.serviceId'),
      serviceCreated: Boolean(defaults.serviceCreated),
      durationMinutes: nonNegativeInteger(
        defaults.durationMinutes,
        'defaults.durationMinutes',
      ),
      price: normalizePrice(defaults.price),
      capacity: nonNegativeInteger(defaults.capacity, 'defaults.capacity'),
    },
    warnings: normalizeIssues(record.warnings),
    errors: normalizeIssues(record.errors),
  }
}

export function toImportFormData(input: PatientAppointmentImportInput) {
  const formData = new FormData()
  formData.append('file', input.file, input.file.name)
  if (input.unitId) formData.append('unitId', input.unitId)
  if (input.serviceId) formData.append('serviceId', input.serviceId)
  if (input.sourceSystem) formData.append('sourceSystem', input.sourceSystem)
  return formData
}

export const patientAppointmentImportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    importPatientsAppointments: builder.mutation<
      PatientAppointmentImportSummary,
      PatientAppointmentImportInput
    >({
      query: (input) => ({
        url: '/api/imports/patients-appointments',
        method: 'POST',
        data: toImportFormData(input),
      }),
      transformResponse: normalizeImportSummary,
      invalidatesTags: [
        { type: 'Appointment', id: 'LIST' },
        { type: 'PatientCatalog', id: 'LIST' },
        'ServiceCatalog',
      ],
    }),
  }),
})

export const { useImportPatientsAppointmentsMutation } =
  patientAppointmentImportsApi
