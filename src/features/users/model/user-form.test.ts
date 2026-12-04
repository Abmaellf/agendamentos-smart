import { describe, expect, it } from 'vitest'

import { createUserFormSchema, editUserFormSchema, parseUserForm } from './user-form'
import { userErrorMessage } from './user-errors'

describe('formulário de usuários básicos', () => {
  it('exige login, senha inicial de 8 a 72 caracteres e uma unidade', () => {
    const invalid = createUserFormSchema.safeParse({
      login: ' ',
      password: 'curta',
      unitId: '',
    })
    expect(invalid.success).toBe(false)
    if (invalid.success) return
    expect(invalid.error.flatten().fieldErrors).toMatchObject({
      login: ['Informe o login.'],
      password: ['A senha deve ter ao menos 8 caracteres.'],
      unitId: ['Selecione uma unidade.'],
    })

    expect(
      parseUserForm(
        { login: '  atendente  ', password: 'senha1234', unitId: 'unit-1' },
        false,
      ),
    ).toEqual({ login: 'atendente', password: 'senha1234', unitId: 'unit-1' })
  })

  it('omite senha vazia na edição e aceita nova senha válida', () => {
    expect(
      parseUserForm(
        { login: 'atendente', password: '', unitId: 'unit-2' },
        true,
      ),
    ).toEqual({ login: 'atendente', unitId: 'unit-2' })
    expect(
      parseUserForm(
        { login: 'atendente', password: 'novaSenha123', unitId: 'unit-2' },
        true,
      ),
    ).toEqual({
      login: 'atendente',
      password: 'novaSenha123',
      unitId: 'unit-2',
    })
    expect(
      editUserFormSchema.safeParse({
        login: 'atendente',
        password: 'curta',
        unitId: 'unit-2',
      }).success,
    ).toBe(false)
  })
})

describe('erros do contrato administrativo', () => {
  it('explica cota, login duplicado e conflito de unidade', () => {
    expect(
      userErrorMessage(
        { status: 409, data: { code: 'USER_LIMIT_REACHED' } },
        'create',
      ),
    ).toMatch(/limite de usuários ativos/i)
    expect(
      userErrorMessage(
        { status: 409, data: { code: 'USER_ALREADY_EXISTS' } },
        'create',
      ),
    ).toMatch(/login já está cadastrado/i)
    expect(
      userErrorMessage(
        { status: 409, data: { code: 'USER_UNIT_CHANGE_CONFLICT' } },
        'update',
      ),
    ).toMatch(/vinculado a um profissional/i)
  })
})
