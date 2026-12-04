import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { UsersPage } from '@/features/users/pages/users-page'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

import type { UserAccount } from '../api/users'

const firstUser: UserAccount = {
  id: 'user-1',
  login: 'atendente',
  role: 'USER',
  unitId: 'unit-a',
  unitName: 'Unidade Centro',
  active: true,
}

const secondUser: UserAccount = {
  id: 'user-2',
  login: 'recepcao',
  role: 'USER',
  unitId: 'unit-a',
  unitName: 'Unidade Centro',
  active: false,
}

function useUserApi(initialUsers: UserAccount[] = [firstUser], maxActiveUsers = 2) {
  let users = [...initialUsers]
  const createRequests: unknown[] = []
  const updateRequests: unknown[] = []
  const statusRequests: unknown[] = []

  server.use(
    http.get('http://localhost:8080/api/users', () =>
      HttpResponse.json({
        users,
        activeCount: users.filter((item) => item.active).length,
        maxActiveUsers,
      }),
    ),
    http.post('http://localhost:8080/api/users', async ({ request }) => {
      const body = (await request.json()) as {
        login: string
        password: string
        unitId: string
      }
      createRequests.push(body)
      const created: UserAccount = {
        id: `user-${users.length + 1}`,
        login: body.login,
        role: 'USER',
        unitId: body.unitId,
        unitName: body.unitId === 'unit-b' ? 'Unidade Norte' : 'Unidade Centro',
        active: true,
      }
      users = [...users, created]
      return HttpResponse.json(created, { status: 201 })
    }),
    http.patch('http://localhost:8080/api/users/:id/status', async ({ params, request }) => {
      const body = (await request.json()) as { active: boolean }
      statusRequests.push({ id: params.id, ...body })
      users = users.map((item) =>
        item.id === params.id ? { ...item, active: body.active } : item,
      )
      return HttpResponse.json(users.find((item) => item.id === params.id))
    }),
    http.patch('http://localhost:8080/api/users/:id', async ({ params, request }) => {
      const body = (await request.json()) as {
        login: string
        unitId: string
        password?: string
      }
      updateRequests.push({ id: params.id, ...body })
      users = users.map((item) =>
        item.id === params.id
          ? {
              ...item,
              login: body.login,
              unitId: body.unitId,
              unitName:
                body.unitId === 'unit-b' ? 'Unidade Norte' : 'Unidade Centro',
            }
          : item,
      )
      return HttpResponse.json(users.find((item) => item.id === params.id))
    }),
  )

  return { createRequests, updateRequests, statusRequests }
}

describe('UsersPage', () => {
  it('mostra a ocupação 1/2, filtra e abre o detalhe da conta', async () => {
    const user = userEvent.setup()
    useUserApi([firstUser, secondUser])
    renderWithProviders(<UsersPage />, { route: '/users' })

    expect(await screen.findByText('1 de 2')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Usuários básicos da clínica' })).toBeVisible()
    expect(screen.getByText('atendente')).toBeVisible()
    expect(screen.getByText('recepcao')).toBeVisible()

    await user.type(screen.getByRole('textbox', { name: 'Buscar por login ou unidade' }), 'recep')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    expect(screen.queryByText('atendente')).not.toBeInTheDocument()
    expect(screen.getByText('recepcao')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    const detail = await screen.findByRole('dialog', { name: 'recepcao' })
    expect(within(detail).getByText('Unidade Centro')).toBeVisible()
    expect(within(detail).getByText('Inativo')).toBeVisible()

    await user.click(within(detail).getByRole('button', { name: 'Fechar' }))
    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    expect(screen.getByText('atendente')).toBeVisible()
  })

  it('recupera uma falha de listagem sem inventar a cota', async () => {
    const user = userEvent.setup()
    let requests = 0
    server.use(
      http.get('http://localhost:8080/api/users', () => {
        requests += 1
        return requests === 1
          ? HttpResponse.json({ code: 'FAIL' }, { status: 500 })
          : HttpResponse.json({ users: [firstUser], activeCount: 1, maxActiveUsers: 2 })
      }),
    )

    renderWithProviders(<UsersPage />, { route: '/users' })
    expect(await screen.findByRole('alert')).toHaveTextContent(/não foi possível carregar os usuários/i)
    expect(screen.queryByText('1 de 2')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('1 de 2')).toBeVisible()
    expect(requests).toBe(2)
  })

  it('valida o formulário, cria USER e edita sem enviar senha vazia', async () => {
    const user = userEvent.setup()
    const requests = useUserApi()
    renderWithProviders(<UsersPage />, { route: '/users' })

    await screen.findByText('1 de 2')
    await user.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const form = await screen.findByRole('dialog', { name: 'Novo usuário' })
    await user.click(within(form).getByRole('button', { name: 'Cadastrar usuário' }))
    expect(within(form).getByText('Informe o login.')).toBeVisible()
    expect(within(form).getByText('A senha deve ter ao menos 8 caracteres.')).toBeVisible()
    expect(within(form).getByText('Selecione uma unidade.')).toBeVisible()
    expect(requests.createRequests).toEqual([])

    await user.type(within(form).getByRole('textbox', { name: 'Login' }), 'novo')
    await user.type(within(form).getByLabelText('Senha inicial'), 'senha1234')
    await user.selectOptions(within(form).getByLabelText('Unidade'), 'unit-a')
    await user.click(within(form).getByRole('button', { name: 'Cadastrar usuário' }))

    await waitFor(() =>
      expect(requests.createRequests).toEqual([
        { login: 'novo', password: 'senha1234', unitId: 'unit-a' },
      ]),
    )
    expect(await screen.findByText('2 de 2')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Novo usuário' })).toBeDisabled()

    await user.click(screen.getAllByRole('button', { name: 'Detalhes' })[0])
    const detail = await screen.findByRole('dialog', { name: 'atendente' })
    await user.click(within(detail).getByRole('button', { name: 'Editar usuário' }))
    const edit = await screen.findByRole('dialog', { name: 'Editar usuário' })
    expect(within(edit).getByLabelText('Nova senha (opcional)')).toHaveValue('')
    expect(within(edit).queryByLabelText('Clínica')).not.toBeInTheDocument()
    expect(within(edit).queryByLabelText('Perfil')).not.toBeInTheDocument()
    await user.clear(within(edit).getByRole('textbox', { name: 'Login' }))
    await user.type(within(edit).getByRole('textbox', { name: 'Login' }), 'atendente2')
    await user.click(within(edit).getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() =>
      expect(requests.updateRequests).toEqual([
        { id: 'user-1', login: 'atendente2', unitId: 'unit-a' },
      ]),
    )
    expect(await screen.findByText('atendente2')).toBeVisible()
  }, 15000)

  it('mostra login duplicado e conflito de unidade mantendo os dados anteriores', async () => {
    const user = userEvent.setup()
    useUserApi()
    server.use(
      http.get('http://localhost:8080/api/units', () =>
        HttpResponse.json({ content: [
          { id: 'unit-a', name: 'Unidade Centro', tenantId: 'tenant-a', timeZone: 'America/Cuiaba' },
          { id: 'unit-b', name: 'Unidade Norte', tenantId: 'tenant-a', timeZone: 'America/Cuiaba' },
        ] }),
      ),
      http.post('http://localhost:8080/api/users', () =>
        HttpResponse.json({ code: 'USER_ALREADY_EXISTS' }, { status: 409 }),
      ),
      http.patch('http://localhost:8080/api/users/:id', () =>
        HttpResponse.json({ code: 'USER_UNIT_CHANGE_CONFLICT' }, { status: 409 }),
      ),
    )
    renderWithProviders(<UsersPage />, { route: '/users' })

    await screen.findByText('1 de 2')
    await user.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const create = await screen.findByRole('dialog', { name: 'Novo usuário' })
    await user.type(within(create).getByRole('textbox', { name: 'Login' }), 'atendente')
    await user.type(within(create).getByLabelText('Senha inicial'), 'senha1234')
    await user.selectOptions(within(create).getByLabelText('Unidade'), 'unit-a')
    await user.click(within(create).getByRole('button', { name: 'Cadastrar usuário' }))
    expect(await screen.findByText('Este login já está cadastrado.')).toBeVisible()
    expect(create).toBeVisible()
    await user.click(within(create).getByRole('button', { name: 'Cancelar' }))

    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    await user.click(within(await screen.findByRole('dialog', { name: 'atendente' })).getByRole('button', { name: 'Editar usuário' }))
    const edit = await screen.findByRole('dialog', { name: 'Editar usuário' })
    await user.selectOptions(within(edit).getByLabelText('Unidade'), 'unit-b')
    await user.click(within(edit).getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByText(/unidade não pode ser alterada/i)).toBeVisible()
    expect(edit).toBeVisible()
    expect(screen.getByText('1 de 2')).toBeVisible()
    expect(within(screen.getByRole('table', { hidden: true })).getByText('Unidade Centro')).toBeVisible()
  }, 15000)

  it('pede confirmação, atualiza a cota e mostra recusa de reativação', async () => {
    const user = userEvent.setup()
    const requests = useUserApi()
    renderWithProviders(<UsersPage />, { route: '/users' })

    await screen.findByText('1 de 2')
    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    await user.click(within(await screen.findByRole('dialog', { name: 'atendente' })).getByRole('button', { name: 'Desativar' }))
    let confirm = await screen.findByRole('dialog', { name: 'Desativar usuário' })
    await user.click(within(confirm).getByRole('button', { name: 'Cancelar' }))
    expect(requests.statusRequests).toEqual([])
    expect(screen.getByText('1 de 2')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    await user.click(within(await screen.findByRole('dialog', { name: 'atendente' })).getByRole('button', { name: 'Desativar' }))
    confirm = await screen.findByRole('dialog', { name: 'Desativar usuário' })
    await user.click(within(confirm).getByRole('button', { name: 'Desativar usuário' }))
    await waitFor(() => expect(requests.statusRequests).toEqual([{ id: 'user-1', active: false }]))
    expect(await screen.findByText('0 de 2')).toBeVisible()

    server.use(
      http.patch('http://localhost:8080/api/users/:id/status', () =>
        HttpResponse.json({ code: 'USER_LIMIT_REACHED' }, { status: 409 }),
      ),
    )
    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    await user.click(within(await screen.findByRole('dialog', { name: 'atendente' })).getByRole('button', { name: 'Reativar' }))
    confirm = await screen.findByRole('dialog', { name: 'Reativar usuário' })
    await user.click(within(confirm).getByRole('button', { name: 'Reativar usuário' }))
    expect(await screen.findByText('O limite de usuários ativos da clínica foi atingido.')).toBeVisible()
    expect(screen.getByText('0 de 2')).toBeVisible()
  }, 15000)

  it('mostra estado vazio e permite cadastrar a primeira conta', async () => {
    const user = userEvent.setup()
    useUserApi([])
    renderWithProviders(<UsersPage />, { route: '/users' })

    expect(await screen.findByText('0 de 2')).toBeVisible()
    expect(screen.getByText('Nenhum usuário encontrado.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Novo usuário' }))
    expect(await screen.findByRole('dialog', { name: 'Novo usuário' })).toBeVisible()
  })

  it('explica o limite recusado pela API após uma criação concorrente', async () => {
    const user = userEvent.setup()
    useUserApi()
    server.use(
      http.post('http://localhost:8080/api/users', () =>
        HttpResponse.json({ code: 'USER_LIMIT_REACHED' }, { status: 409 }),
      ),
    )
    renderWithProviders(<UsersPage />, { route: '/users' })

    await screen.findByText('1 de 2')
    await user.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const form = await screen.findByRole('dialog', { name: 'Novo usuário' })
    await user.type(within(form).getByRole('textbox', { name: 'Login' }), 'novo')
    await user.type(within(form).getByLabelText('Senha inicial'), 'senha1234')
    await user.selectOptions(within(form).getByLabelText('Unidade'), 'unit-a')
    await user.click(within(form).getByRole('button', { name: 'Cadastrar usuário' }))

    expect(await screen.findByText('O limite de usuários ativos da clínica foi atingido.')).toBeVisible()
    expect(form).toBeVisible()
    expect(screen.getByText('1 de 2')).toBeVisible()
  }, 15000)

  it('reativa uma conta inativa quando a API confirma uma vaga', async () => {
    const user = userEvent.setup()
    const requests = useUserApi([{ ...firstUser, active: false }])
    renderWithProviders(<UsersPage />, { route: '/users' })

    await screen.findByText('0 de 2')
    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    await user.click(within(await screen.findByRole('dialog', { name: 'atendente' })).getByRole('button', { name: 'Reativar' }))
    const confirm = await screen.findByRole('dialog', { name: 'Reativar usuário' })
    await user.click(within(confirm).getByRole('button', { name: 'Reativar usuário' }))

    await waitFor(() =>
      expect(requests.statusRequests).toEqual([{ id: 'user-1', active: true }]),
    )
    expect(await screen.findByText('1 de 2')).toBeVisible()
  })

  it('não consulta a gestão quando o perfil não é ADMIN', async () => {
    let listRequests = 0
    server.use(
      http.get('http://localhost:8080/auth/me', () =>
        HttpResponse.json({ id: 'basic', login: 'basic', role: 'BASIC', tenantId: 'tenant-a', activeUnitId: 'unit-a' }),
      ),
      http.get('http://localhost:8080/api/users', () => {
        listRequests += 1
        return HttpResponse.json({ users: [], activeCount: 0, maxActiveUsers: 2 })
      }),
    )
    renderWithProviders(<UsersPage />, { route: '/users' })
    expect(await screen.findByRole('alert')).toHaveTextContent(/somente administradores/i)
    expect(listRequests).toBe(0)
  })
})
