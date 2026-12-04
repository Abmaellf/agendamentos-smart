import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { Router } from '@/Router'
import { RoleProtectedRoute } from '@/components/role-protected-route'
import { UsersPage } from '@/features/users/pages/users-page'
import { api } from '@/lib/axios'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const apiOrigin = 'http://localhost:8080'

function withProfile(role: 'ADMIN' | 'BASIC' | 'SUPER_ADMIN_GLOBAL') {
  server.use(
    http.get(`${apiOrigin}/auth/me`, () =>
      HttpResponse.json({
        id: 'account-1',
        login: 'conta@clinica.test',
        role,
        tenantId: 'clinic-1',
        activeUnitId: 'unit-1',
        clinicName: 'Clínica exemplo',
        unitName: 'Matriz',
      }),
    ),
  )
}

describe('rotas administrativas por perfil', () => {
  it('abre usuários para ADMIN e apresenta apenas o destino administrativo no menu', async () => {
    withProfile('ADMIN')
    let userRequests = 0
    server.use(
      http.get(`${apiOrigin}/api/users`, () => {
        userRequests += 1
        return HttpResponse.json({ users: [], activeCount: 0, maxActiveUsers: 2 })
      }),
    )

    renderWithProviders(<Router />, { route: '/users' })

    expect(await screen.findByRole('heading', { name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Usuários' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: 'Configuração global da clínica' })).not.toBeInTheDocument()
    await waitFor(() => expect(userRequests).toBeGreaterThan(0))
  })

  it('nega acesso direto a usuários para BASIC sem consultar contas', async () => {
    withProfile('BASIC')
    let userRequests = 0
    server.use(
      http.get(`${apiOrigin}/api/users`, () => {
        userRequests += 1
        return HttpResponse.json({ users: [], activeCount: 0, maxActiveUsers: 2 })
      }),
    )

    renderWithProviders(<Router />, { route: '/users' })

    expect(await screen.findByRole('heading', { name: 'Acesso não autorizado' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuários' })).not.toBeInTheDocument()
    expect(userRequests).toBe(0)
  })

  it('não abre a gestão quando o perfil não pode ser confirmado', async () => {
    let userRequests = 0
    server.use(
      http.get(`${apiOrigin}/auth/me`, () => HttpResponse.json({}, { status: 503 })),
      http.get(`${apiOrigin}/api/users`, () => {
        userRequests += 1
        return HttpResponse.json({ users: [], activeCount: 0, maxActiveUsers: 2 })
      }),
    )

    renderWithProviders(<Router />, { route: '/users' })

    expect(await screen.findByRole('heading', { name: 'Não foi possível confirmar seu perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuários' })).not.toBeInTheDocument()
    expect(userRequests).toBe(0)
  })

  it('não consulta usuários quando a sessão está ausente', async () => {
    let userRequests = 0
    let refreshRequests = 0
    server.use(
      http.get(`${apiOrigin}/auth/me`, () => HttpResponse.json({}, { status: 401 })),
      http.post(`${apiOrigin}/auth/refresh`, () => {
        refreshRequests += 1
        return HttpResponse.json({}, { status: 401 })
      }),
      http.get(`${apiOrigin}/api/users`, () => {
        userRequests += 1
        return HttpResponse.json({ users: [], activeCount: 0, maxActiveUsers: 2 })
      }),
    )

    renderWithProviders(
      <Routes>
        <Route
          path="/users"
          element={<RoleProtectedRoute allowedRole="ADMIN"><UsersPage /></RoleProtectedRoute>}
        />
      </Routes>,
      { route: '/users' },
    )

    await waitFor(() => expect(refreshRequests).toBeGreaterThan(0))
    expect(screen.queryByRole('heading', { name: 'Usuários' })).not.toBeInTheDocument()
    expect(userRequests).toBe(0)
  })

  it('mostra a prévia global somente para SUPER_ADMIN_GLOBAL e não grava os campos', async () => {
    withProfile('SUPER_ADMIN_GLOBAL')
    const requestSpy = vi.spyOn(api, 'request')
    const user = userEvent.setup()

    renderWithProviders(<Router />, { route: '/platform/clinic-settings' })

    expect(await screen.findByRole('heading', { name: 'Configuração global da clínica' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Configuração global da clínica' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: 'Usuários' })).not.toBeInTheDocument()
    expect(screen.getByText(/nenhuma alteração é salva nesta etapa/i)).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Clínica (mock)' }), 'Clínica teste')
    await user.clear(screen.getByRole('spinbutton', { name: 'Limite de usuários USER ativos (mock)' }))
    await user.type(screen.getByRole('spinbutton', { name: 'Limite de usuários USER ativos (mock)' }), '5')

    expect(screen.getByRole('textbox', { name: 'Clínica (mock)' })).toHaveValue('Clínica teste')
    expect(screen.getByRole('spinbutton', { name: 'Limite de usuários USER ativos (mock)' })).toHaveValue(5)
    expect(screen.queryByRole('button', { name: /salvar/i })).not.toBeInTheDocument()
    expect(requestSpy.mock.calls.filter(([config]) => config.method && config.method.toUpperCase() !== 'GET')).toHaveLength(0)
  })

  it.each(['ADMIN', 'BASIC'] as const)('nega a prévia global para %s', async (role) => {
    withProfile(role)

    renderWithProviders(<Router />, { route: '/platform/clinic-settings' })

    expect(await screen.findByRole('heading', { name: 'Acesso não autorizado' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Configuração global da clínica' })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Clínica (mock)' })).not.toBeInTheDocument()
  })

  it('preserva a configuração operacional na rota existente', async () => {
    withProfile('ADMIN')

    renderWithProviders(<Router />, { route: '/configuration' })

    const configurationLink = await screen.findByRole('link', { name: 'Configurações' })
    expect(configurationLink).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('heading', { name: 'Acesso não autorizado' })).not.toBeInTheDocument()
  })
})
