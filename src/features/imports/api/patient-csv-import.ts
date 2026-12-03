import { baseApi } from '@/lib/base-api'

export interface PatientCsvImportSummary {
  fileName: string
  rowsSeen: number
  patients: { created: number; reused: number }
  skipped: number
  errors: { row: number; code: string; message: string }[]
}

export function normalizePatientCsvImportSummary(value: unknown): PatientCsvImportSummary {
  if (!value || typeof value !== 'object') throw new Error('Resumo de importação inválido.')
  const result = value as Record<string, unknown>
  const patients = result.patients as Record<string, unknown> | undefined
  if (typeof result.fileName !== 'string' ||
      !Number.isInteger(result.rowsSeen) ||
      !patients || !Number.isInteger(patients.created) || !Number.isInteger(patients.reused) ||
      !Number.isInteger(result.skipped) || !Array.isArray(result.errors)) {
    throw new Error('Resumo de importação inválido.')
  }
  const errors = result.errors.map((issue) => {
    if (!issue || typeof issue !== 'object') throw new Error('Resumo de importação inválido.')
    const item = issue as Record<string, unknown>
    if (!Number.isInteger(item.row) || typeof item.code !== 'string' || typeof item.message !== 'string') {
      throw new Error('Resumo de importação inválido.')
    }
    return { row: item.row as number, code: item.code, message: item.message }
  })
  return {
    fileName: result.fileName,
    rowsSeen: result.rowsSeen as number,
    patients: { created: patients.created as number, reused: patients.reused as number },
    skipped: result.skipped as number,
    errors,
  }
}

export const patientCsvImportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    importPatientCsv: builder.mutation<PatientCsvImportSummary, { file: File; unitId: string }>({
      query: ({ file, unitId }) => {
        const data = new FormData()
        data.append('file', file, file.name)
        data.append('unitId', unitId)
        return { url: '/api/imports/patients', method: 'POST', data }
      },
      transformResponse: normalizePatientCsvImportSummary,
      invalidatesTags: [{ type: 'PatientCatalog', id: 'LIST' }],
    }),
  }),
})

export const { useImportPatientCsvMutation } = patientCsvImportsApi
