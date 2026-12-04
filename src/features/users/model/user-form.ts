import { z } from 'zod'

import type { CreateUserInput, UpdateUserInput } from '../api/users'

const loginSchema = z
  .string()
  .trim()
  .min(1, 'Informe o login.')
  .max(255, 'O login deve ter no máximo 255 caracteres.')

const passwordSchema = z
  .string()
  .min(8, 'A senha deve ter ao menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')

export const createUserFormSchema = z.object({
  login: loginSchema,
  password: passwordSchema,
  unitId: z.string().min(1, 'Selecione uma unidade.'),
})

export const editUserFormSchema = z.object({
  login: loginSchema,
  password: z.union([z.literal(''), passwordSchema]),
  unitId: z.string().min(1, 'Selecione uma unidade.'),
})

export interface UserFormValues {
  login: string
  password: string
  unitId: string
}

export function parseUserForm(
  value: UserFormValues,
  isEditing: false,
): CreateUserInput
export function parseUserForm(
  value: UserFormValues,
  isEditing: true,
): UpdateUserInput
export function parseUserForm(
  value: UserFormValues,
  isEditing: boolean,
): CreateUserInput | UpdateUserInput
export function parseUserForm(
  value: UserFormValues,
  isEditing: boolean,
): CreateUserInput | UpdateUserInput {
  if (!isEditing) return createUserFormSchema.parse(value)

  const parsed = editUserFormSchema.parse(value)
  return {
    login: parsed.login,
    unitId: parsed.unitId,
    ...(parsed.password ? { password: parsed.password } : {}),
  }
}
