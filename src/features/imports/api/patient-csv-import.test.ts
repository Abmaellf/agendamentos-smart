import { describe, expect, it } from 'vitest'
import { normalizePatientCsvImportSummary } from './patient-csv-import'

describe('normalizePatientCsvImportSummary', () => {
  it('aceita contadores e erros sem campos pessoais', () => {
    expect(normalizePatientCsvImportSummary({ fileName: 'patients.csv', rowsSeen: 2,
      patients: { created: 1, reused: 0 }, skipped: 1,
      errors: [{ row: 3, code: 'IMPORT_DATE_INVALID', message: 'Data inválida.' }] }))
      .toMatchObject({ rowsSeen: 2, skipped: 1, patients: { created: 1 } })
  })
  it('rejeita contrato incompleto', () => {
    expect(() => normalizePatientCsvImportSummary({ rowsSeen: 2 })).toThrow('Resumo de importação inválido.')
  })
})
