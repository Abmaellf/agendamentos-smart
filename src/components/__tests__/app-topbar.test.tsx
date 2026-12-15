import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AppShellDateProvider } from '@/_layout/app-shell-context'
import { AgendaUnitProvider } from '@/_layout/agenda-unit-context'
import { AppTopbar } from '@/components/AppTopbar'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'
import { basicSession, units } from '@/test/builders/appointment'

function renderTopbar(
  options: Partial<React.ComponentProps<typeof AppTopbar>> = {},
) {
  return renderWithProviders(
    <AppShellDateProvider>
      <AgendaUnitProvider enabled={options.isAppointmentsRoute ?? false}>
        <AppTopbar
          isSidebarCollapsed={false}
          isCompactSidebarOpen={false}
          isCompactViewport={false}
          onToggleSidebar={vi.fn()}
          onOpenCompactSidebar={vi.fn()}
          {...options}
        />
      </AgendaUnitProvider>
    </AppShellDateProvider>,
  )
}

describe('AppTopbar', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-08-13T12:00:00-04:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('oferece o seletor de unidade entre calendário e agendamento para ADMIN', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units = [
      ...units,
      { ...units[0], id: 'unit-b', name: 'Filial Norte' },
    ]
    renderTopbar({ isAppointmentsRoute: true })

    const trigger = await screen.findByTestId('agenda-unit-trigger')
    await waitFor(() =>
      expect(trigger).toHaveTextContent('Unidade: Unidade Centro'),
    )
    const dateNavigation = screen.getByRole('navigation', {
      name: 'Navegação de data da agenda',
    })
    const appointmentAction = await screen.findByRole('button', {
      name: /agendamento de pacotes/i,
    })
    expect(
      dateNavigation.compareDocumentPosition(trigger) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      trigger.compareDocumentPosition(appointmentAction) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    trigger.focus()
    await user.keyboard('{Enter}')
    expect(
      await screen.findByRole('menuitemradio', { name: 'Unidade Centro' }),
    ).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('menuitemradio', { name: 'Filial Norte' }))
    expect(trigger).toHaveTextContent('Unidade: Filial Norte')
  })

  it('não oferece troca de unidade para BASIC ou fora da agenda', async () => {
    renderTopbar()
    expect(screen.queryByTestId('agenda-unit-trigger')).not.toBeInTheDocument()
  })

  it('não oferece troca de unidade ao BASIC na agenda', async () => {
    apiScenario.session = basicSession
    renderTopbar({ isAppointmentsRoute: true })
    expect(await screen.findByRole('button', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.queryByTestId('agenda-unit-trigger')).not.toBeInTheDocument()
  })

  it('não apresenta uma unidade de outro tenant no seletor da agenda', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units = [
      ...units,
      { ...units[0], id: 'unit-other', name: 'Outra clínica', tenantId: 'tenant-b' },
    ]
    renderTopbar({ isAppointmentsRoute: true })

    await user.click(await screen.findByTestId('agenda-unit-trigger'))
    expect(await screen.findByRole('menuitemradio', { name: 'Unidade Centro' })).toBeVisible()
    expect(screen.queryByRole('menuitemradio', { name: 'Outra clínica' })).not.toBeInTheDocument()
  })

  it('permite repetir a consulta das unidades no topo compacto', async () => {
    const user = userEvent.setup()
    apiScenario.catalogErrors.units = 503
    renderTopbar({ isAppointmentsRoute: true, isCompactViewport: true })

    const trigger = await screen.findByTestId('agenda-unit-trigger')
    expect(trigger).toHaveClass('max-[720px]:order-4', 'max-[720px]:w-full')
    trigger.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Não foi possível carregar as unidades.')).toBeVisible()
    apiScenario.catalogErrors.units = undefined
    await user.click(screen.getByRole('menuitem', { name: 'Tentar novamente' }))
    await user.click(trigger)
    expect(await screen.findByRole('menuitemradio', { name: 'Unidade Centro' })).toBeVisible()
  })

  it('compartilha a data entre Hoje, navegação semanal e seleção direta', async () => {
    const user = userEvent.setup()
    renderTopbar()

    expect(screen.getByText('13 de Agosto de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: /semana anterior/i }))
    expect(screen.getByText('06 de Agosto de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: /próxima semana/i }))
    expect(screen.getByText('13 de Agosto de 2026')).toBeVisible()

    const dateInput = screen.getByLabelText(/selecionar data da agenda/i)
    fireEvent.change(dateInput, { target: { value: '2026-08-19' } })
    expect(screen.getByText('19 de Agosto de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Hoje' }))
    expect(screen.getByText('13 de Agosto de 2026')).toBeVisible()
  })

  it('apresenta busca, notificações, perfil e atalho para focar a busca', async () => {
    const user = userEvent.setup()
    renderTopbar({ notificationCount: 3 })

    const search = screen.getByRole('searchbox', {
      name: /buscar na aplicação/i,
    })
    expect(search).toHaveAttribute(
      'placeholder',
      'Buscar paciente, serviço ou horário...',
    )
    expect(screen.getByText('⌘ K')).toBeVisible()
    expect(screen.getByRole('button', { name: /notificações/i })).toBeVisible()
    expect(screen.getByText('3')).toBeVisible()
    expect(
      await screen.findByRole('button', { name: /abrir menu do perfil/i }),
    ).toBeVisible()

    await user.type(search, 'Ana')
    expect(search).toHaveValue('Ana')

    fireEvent.keyDown(document, { key: 'k', metaKey: true })
    expect(search).toHaveFocus()

    await user.click(screen.getByRole('button', { name: /notificações/i }))
    expect(screen.getByRole('button', { name: /notificações/i })).toBeVisible()
  })

  it('simplifica o topbar da agenda mobile e navega por dia', async () => {
    const user = userEvent.setup()
    renderTopbar({ isCompactViewport: true, isAppointmentsRoute: true })

    const mobileActions = await screen.findByTestId(
      'appointments-mobile-actions',
    )
    expect(mobileActions).toBeVisible()
    expect(mobileActions).toHaveClass('max-[720px]:flex-1')
    expect(mobileActions).toHaveClass('max-[720px]:justify-end')
    expect(
      within(mobileActions).getByRole('button', { name: /notificações/i }),
    ).toHaveClass('max-[720px]:order-1')
    expect(screen.getByTestId('appointments-account-action')).toHaveClass(
      'max-[720px]:order-2',
    )
    expect(
      await within(mobileActions).findByRole('button', {
        name: /agendamento de pacotes/i,
      }),
    ).toHaveClass('max-[720px]:order-3')
    expect(screen.getByTestId('appointments-date-navigation')).toHaveClass(
      'max-[720px]:order-3',
    )

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /novo agendamento/i }),
    ).not.toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: /agendamento de pacotes/i }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Dia anterior' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Próximo dia' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Próximo dia' }))
    expect(screen.getByText('14 de Agosto de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Dia anterior' }))
    expect(screen.getByText('13 de Agosto de 2026')).toBeVisible()
  })

  it('reutiliza o diálogo de agendamento quando a sessão está disponível', async () => {
    const user = userEvent.setup()
    renderTopbar()

    await user.click(
      await screen.findByRole('button', { name: /novo agendamento/i }),
    )

    expect(
      await screen.findByRole('dialog', { name: /novo agendamento/i }),
    ).toBeVisible()
  })

  it('abre o fluxo de agendamento de pacotes', async () => {
    const user = userEvent.setup()
    renderTopbar()

    await user.click(
      await screen.findByRole('button', { name: /agendamento de pacotes/i }),
    )

    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(
      screen.queryByRole('dialog', { name: /novo agendamento/i }),
    ).not.toBeInTheDocument()
  })

  it('mantém as ações de agendamento acessíveis em viewport compacta', async () => {
    renderTopbar({ isCompactViewport: true })

    expect(
      await screen.findByRole('button', { name: /novo agendamento/i }),
    ).toBeVisible()
    expect(
      await screen.findByRole('button', { name: /agendamento de pacotes/i }),
    ).toBeVisible()
  })

  it('não exibe uma ação de agendamento sem sessão disponível', async () => {
    server.use(
      http.get('http://localhost:8080/auth/me', () => HttpResponse.error()),
    )
    renderTopbar()

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /novo agendamento/i }),
      ).not.toBeInTheDocument(),
    )
  })

  it('encerra a sessão pelo item Sair do menu de conta', async () => {
    const user = userEvent.setup()
    let logoutRequests = 0
    server.use(
      http.post('http://localhost:8080/auth/logout', () => {
        logoutRequests += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderTopbar()

    await user.click(
      await screen.findByRole('button', { name: /abrir menu do perfil/i }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Sair' }))

    await waitFor(() => expect(logoutRequests).toBe(1))
    expect(await screen.findByText('Sessão encerrada')).toBeVisible()
  })

  it('limpa a sessão local quando o logout falha na API', async () => {
    const user = userEvent.setup()
    server.use(
      http.post('http://localhost:8080/auth/logout', () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    )

    renderTopbar()

    await user.click(
      await screen.findByRole('button', { name: /abrir menu do perfil/i }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Sair' }))

    expect(await screen.findByText('Sessão encerrada localmente')).toBeVisible()
  })

  it('usa o hamburger para recolher a sidebar em tela ampla', async () => {
    const user = userEvent.setup()
    const onToggleSidebar = vi.fn()
    renderTopbar({ onToggleSidebar })

    const menu = screen.getByRole('button', { name: /recolher menu lateral/i })
    expect(menu).toHaveAttribute('aria-controls', 'app-sidebar-desktop')
    expect(menu).toHaveAttribute('aria-expanded', 'true')

    await user.click(menu)
    expect(onToggleSidebar).toHaveBeenCalledOnce()
  })

  it('usa o hamburger para abrir a sidebar em tela compacta', async () => {
    const user = userEvent.setup()
    const onOpenCompactSidebar = vi.fn()
    renderTopbar({ isCompactViewport: true, onOpenCompactSidebar })

    const menu = screen.getByRole('button', { name: /abrir menu lateral/i })
    expect(menu).toHaveAttribute('aria-controls', 'app-sidebar-compact')
    expect(menu).toHaveAttribute('aria-expanded', 'false')

    await user.click(menu)
    expect(onOpenCompactSidebar).toHaveBeenCalledOnce()
  })
})
