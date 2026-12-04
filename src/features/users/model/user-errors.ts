import type { AxiosBaseQueryError } from '@/lib/axios-base-query'

type UserOperation = 'list' | 'create' | 'update' | 'status'

interface UserApiError {
  code?: string
  message?: string
  fieldErrors?: Record<string, string[]>
}

export function userErrorMessage(error: unknown, operation: UserOperation) {
  const queryError = error as Partial<AxiosBaseQueryError> | undefined
  const data = queryError?.data as UserApiError | undefined

  if (queryError?.status === 'FETCH_ERROR') {
    return 'Não foi possível conectar ao servidor. Tente novamente.'
  }

  switch (data?.code) {
    case 'USER_LIMIT_REACHED':
      return 'O limite de usuários ativos da clínica foi atingido.'
    case 'USER_ALREADY_EXISTS':
    case 'LOGIN_ALREADY_EXISTS':
      return 'Este login já está cadastrado.'
    case 'USER_UNIT_CHANGE_CONFLICT':
      return 'A unidade não pode ser alterada enquanto este usuário estiver vinculado a um profissional.'
    case 'UNIT_ACCESS_DENIED':
    case 'TENANT_RESOURCE_NOT_FOUND':
      return 'A unidade ou o usuário não está disponível para esta clínica.'
    case 'VALIDATION_ERROR':
      return data.message || 'Revise os dados do usuário.'
    default:
      if (queryError?.status === 403) {
        return 'Você não tem permissão para gerenciar usuários.'
      }
      if (operation === 'list') {
        return 'Não foi possível carregar os usuários. Tente novamente.'
      }
      if (operation === 'create') {
        return 'Não foi possível cadastrar o usuário. Tente novamente.'
      }
      if (operation === 'update') {
        return 'Não foi possível atualizar o usuário. Tente novamente.'
      }
      return 'Não foi possível alterar a situação do usuário. Tente novamente.'
  }
}
