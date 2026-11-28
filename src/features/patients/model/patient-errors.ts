import { AxiosBaseQueryError } from "@/lib/axios-base-query"

export type { AxiosBaseQueryError } from "@/lib/axios-base-query"

interface PatientApiErrorPayload {
    code?: string
    message?: string
    fieldErrors?: Record<string, string[]>
}

type PatientOperation = 'create' | 'list' | 'detail' | 'update' | 'status'

function payloaddOf(error: unknown) {
    if (!error || typeof error !== 'object' || !('data' in error)) {
        return undefined
    }

    return (error as Partial<AxiosBaseQueryError>).data as
        | PatientApiErrorPayload
        | undefined
}

export function patientErrorMessage(
    error: unknown,
    operation: PatientOperation
) {
    const queryError = error as Partial<AxiosBaseQueryError> | undefined

    if (queryError?.status === 'FETCH_ERROR') {
        return 'Não foi possivel conectar ao servidor. Tente novamente.'
    }
    switch (payloaddOf(error)?.code) {
        case 'PATIENT_ALREADY_EXISTS':
            return 'Já existe um paciente cadastrado com esse nome.'
        case 'CLINIC_ACCESS_DENIED':
            return 'Sua sessão não pode cadastrar paciente nesta clínica.'
        case 'UNIT_ACCESS_DENIED':
            return 'Você só pode consultar ou cadastrar pacientes na sua unidade autorizada.'
        case 'TENANT_RESOURCE_NOT_FOUND':
            return 'O paciente ou a unidade selecionada não está disponível para esta clínica.'
        case 'PATIENT_FORBIDDEN':
            return 'Você não tem permissão para alterar este paciente.'
        case 'VALIDATION_ERROR':
            return 'Revise o nome e as unidades selecionadas.'
        default:
            switch (operation) {
                case 'create':
                    return 'Não foi possível cadastrar o paciente. Tente novamente.'
                case 'detail':
                    return 'Não foi possível carregar o detalhe do paciente. Tente novamente.'
                case 'update':
                    return 'Não foi possível atualizar o paciente. Tente novamente.'
                case 'status':
                    return 'Não foi possível alterar a situação do paciente. Tente novamente.'
                default:
                    return 'Não foi possível carregar a lista de pacientes. Tente novamente.'
            }
    }
}
