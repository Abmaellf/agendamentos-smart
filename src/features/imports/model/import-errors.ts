import type { ImportApiErrorPayload } from '@/@types/data-import'
import type { AxiosBaseQueryError } from '@/lib/axios-base-query'

function payloadOf(error: unknown) {
  if (!error || typeof error !== 'object' || !('data' in error)) {
    return undefined
  }
  return (error as Partial<AxiosBaseQueryError>).data as
    | ImportApiErrorPayload
    | undefined
}

export function importErrorMessage(error: unknown) {
  const queryError = error as Partial<AxiosBaseQueryError> | undefined
  if (queryError?.status === 'FETCH_ERROR') {
    return 'Não foi possível conectar ao servidor. Tente novamente.'
  }

  switch (payloadOf(error)?.code) {
    case 'IMPORT_FILE_INVALID':
      return 'O arquivo não é um XLSX compatível ou excede os limites permitidos.'
    case 'TENANT_RESOURCE_NOT_FOUND':
      return 'A unidade ou o serviço selecionado não está disponível para esta clínica.'
    case 'IMPORT_FORBIDDEN':
      return 'Somente administradores podem efetuar esta importação.'
    default:
      if (queryError?.status === 403) {
        return 'Somente administradores podem efetuar esta importação.'
      }
      return 'Não foi possível importar o arquivo. Revise os dados e tente novamente.'
  }
}
