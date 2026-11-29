export interface PatientAppointmentImportInput {
  file: File
  unitId?: string
  serviceId?: string
  sourceSystem?: string
}

export interface ImportCount {
  created: number
  reused: number
}

export interface ImportDefaults {
  unitId: string
  serviceId: string
  serviceCreated: boolean
  durationMinutes: number
  price: string
  capacity: number
}

export interface ImportIssue {
  row: number
  code: string
  message: string
}

export interface PatientAppointmentImportSummary {
  fileName: string
  sourceSystem: string
  rowsSeen: number
  patients: ImportCount
  appointments: ImportCount
  skipped: number
  defaults: ImportDefaults
  warnings: ImportIssue[]
  errors: ImportIssue[]
}

export interface ImportApiErrorPayload {
  code?: string
  message?: string
  fieldErrors?: Record<string, string[]>
}
