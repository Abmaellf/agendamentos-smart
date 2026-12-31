import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { appointmentsApi } from '@/features/appointments/api/appointments'
import { renderWithProviders } from '@/test/render'
import { apiScenario } from '@/test/server'
import type {
  PackageContractDetail,
  PackageContractSummary,
} from '../api/package-contracts'
import { Patient } from '../pages/patients-page'

function contract(
  id: string,
  patientId = 'patient-a',
  createdAt = '2026-12-27T12:00:00Z',
): PackageContractSummary {
  return {
    id,
    patientId,
    packageId: `source-${id}`,
    createdAt,
    description: `Pacote ${id}`,
    serviceId: 'service-pilates',
    unitId: 'unit-a',
    unitName: 'Unidade Centro',
    totalSessions: 6,
    totalPrice: '300.00',
  }
}

function detail(item: PackageContractSummary): PackageContractDetail {
  return {
    contract: item,
    appointments: [
      { id: 'session-2', sequence: 2, date: '2027-01-06', time: '08:00:00', status: 'CANCELADO' },
      { id: 'session-1', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'FINALIZADO' },
      { id: 'session-3', sequence: 3, date: '2027-01-09', time: '08:00:00', status: 'FALTA' },
      { id: 'session-4', sequence: 4, date: '2027-01-12', time: '08:00:00', status: 'REAGENDADO' },
      { id: 'session-5', sequence: 5, date: '2027-01-15', time: '08:00:00', status: 'ATENDENDO' },
      { id: 'session-6', sequence: 6, date: '2027-01-16', time: '08:00:00', status: 'AGENDADO' },
    ],
  }
}

describe('histórico de pacotes do paciente', () => {
  it('pagina no detalhe e abre atendimentos com status atual e ordem de sequência', async () => {
    const user = userEvent.setup()
    apiScenario.packageContracts = Array.from({ length: 6 }, (_, index) =>
      contract(`contract-${index + 1}`, 'patient-a', `2026-12-${String(27 - index).padStart(2, '0')}T12:00:00Z`),
    )
    apiScenario.packageContractDetails['contract-6'] = detail(apiScenario.packageContracts[5])
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(await within(patientDialog).findByText('Pacote contract-1')).toBeVisible()
    expect(within(patientDialog).getByText('Contratado em 27/12/2026 · Unidade Centro')).toBeVisible()
    expect(within(patientDialog).getAllByText('6 atendimento(s) contratado(s)')).toHaveLength(5)
    expect(within(patientDialog).getByText('6 pacote(s) contratado(s) · Página 1 de 2')).toBeVisible()
    expect(within(patientDialog).queryByText('Pacote contract-6')).not.toBeInTheDocument()

    await user.click(within(patientDialog).getByRole('button', { name: 'Próxima página dos pacotes' }))
    expect(await within(patientDialog).findByText('Pacote contract-6')).toBeVisible()
    await waitFor(() =>
      expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('page')).toBe('1'),
    )
    expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('patientId')).toBe('patient-a')

    const trigger = within(patientDialog).getByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-6',
    })
    await user.click(trigger)
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Atendimento 1 · 03/01/2027 às 08:00')).toBeVisible()
    expect(within(sessionsDialog).getByText('Pacote contract-6')).toBeVisible()
    expect(within(sessionsDialog).getByText('6 atendimento(s) contratado(s)')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Atendida')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Cancelado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Falta')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Reagendado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Em atendimento')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Aguardando atendimento')).toBeVisible()
    expect(within(sessionsDialog).getAllByRole('listitem')).toHaveLength(6)
    expect(apiScenario.packageContractDetailQueries).toContain('contract-6')

    await user.click(within(sessionsDialog).getByRole('button', { name: 'Fechar atendimentos do pacote' }))
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(within(patientDialog).getByText('Pacote contract-6')).toBeVisible()
  }, 15000)

  it('não inventa atendimentos para igualar a quantidade contratada', async () => {
    const user = userEvent.setup()
    const item = { ...contract('short-list'), totalSessions: 4 }
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = {
      contract: item,
      appointments: [{
        id: 'only-session', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'AGENDADO',
      }],
    }
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    await user.click(await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote short-list',
    }))
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(within(sessionsDialog).getByText('4 atendimento(s) contratado(s)')).toBeVisible()
    expect(await within(sessionsDialog).findByText('Atendimento 1 · 03/01/2027 às 08:00')).toBeVisible()
    expect(within(sessionsDialog).getAllByRole('listitem')).toHaveLength(1)
  })

  it('mantém os campos editados e a página do histórico ao fechar atendimentos', async () => {
    const user = userEvent.setup()
    apiScenario.packageContracts = Array.from({ length: 6 }, (_, index) =>
      contract(`contract-${index + 1}`, 'patient-a', `2026-12-${String(27 - index).padStart(2, '0')}T12:00:00Z`),
    )
    apiScenario.packageContractDetails['contract-6'] = detail(apiScenario.packageContracts[5])
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Editar Ana Paciente' }))
    const editDialog = await screen.findByRole('dialog', { name: 'Editar paciente' })
    const name = within(editDialog).getByRole('textbox', { name: 'Nome' })
    await user.clear(name)
    await user.type(name, 'Ana Atualizada')
    await within(editDialog).findByText('Pacote contract-1')
    await user.click(within(editDialog).getByRole('button', { name: 'Próxima página dos pacotes' }))
    const trigger = await within(editDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-6',
    })
    await user.click(trigger)
    await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    await user.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveFocus())
    expect(name).toHaveValue('Ana Atualizada')
    expect(within(editDialog).getByText('6 pacote(s) contratado(s) · Página 2 de 2')).toBeVisible()
    await user.click(within(editDialog).getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() =>
      expect(apiScenario.patientUpdateRequests.slice(-1)[0]?.payload).toEqual({
        name: 'Ana Atualizada',
        unitIds: ['unit-a'],
      }),
    )
  }, 15000)

  it('distingue falha, vazio e acesso BASIC somente no detalhe', async () => {
    const user = userEvent.setup()
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, role: 'BASIC' },
      activeUnitId: 'unit-a',
    }
    apiScenario.packageContractListErrorStatus = 500
    renderWithProviders(<Patient />, { route: '/paciente' })
    expect(screen.queryByRole('button', { name: 'Editar Ana Paciente' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(await within(dialog).findByText('Não foi possível carregar os pacotes contratados.')).toBeVisible()
    apiScenario.packageContractListErrorStatus = null
    await user.click(within(dialog).getByRole('button', { name: 'Tentar novamente' }))
    expect(await within(dialog).findByText('Nenhum pacote contratado para este paciente.')).toBeVisible()
    expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('patientId')).toBe('patient-a')
  })

  it('permite ao perfil BASIC consultar atendimentos sem ações de edição', async () => {
    const user = userEvent.setup()
    const item = contract('basic-contract')
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, role: 'BASIC' },
      activeUnitId: 'unit-a',
    }
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = detail(item)
    renderWithProviders(<Patient />, { route: '/paciente' })

    expect(screen.queryByRole('button', { name: 'Editar Ana Paciente' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    await user.click(await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote basic-contract',
    }))
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Status: Atendida')).toBeVisible()
    expect(within(sessionsDialog).queryByRole('button', { name: /editar|salvar|cancelar atendimento/i })).not.toBeInTheDocument()
  })

  it('não mostra histórico do paciente anterior após trocar a seleção', async () => {
    const user = userEvent.setup()
    apiScenario.packageContracts = [
      contract('ana-only'),
      contract('bia-only', 'patient-b'),
    ]
    renderWithProviders(<Patient />, { route: '/paciente' })
    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const anaDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(await within(anaDialog).findByText('Pacote ana-only')).toBeVisible()
    await user.click(within(anaDialog).getByRole('button', { name: 'Fechar detalhe do paciente' }))
    await user.click(screen.getByRole('button', { name: 'Detalhes de Bia Paciente' }))
    const biaDialog = await screen.findByRole('dialog', { name: 'Bia Paciente' })
    expect(await within(biaDialog).findByText('Pacote bia-only')).toBeVisible()
    expect(within(biaDialog).queryByText('Pacote ana-only')).not.toBeInTheDocument()
    expect(apiScenario.packageContractQueries.slice(-1)[0]?.get('patientId')).toBe('patient-b')
  })

  it('mostra carregamento e permite recuperar a falha do modal de atendimentos', async () => {
    const user = userEvent.setup()
    const item = contract('contract-error')
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = detail(item)
    apiScenario.packageContractDelayMs = 80
    apiScenario.packageContractDetailErrorStatus = 500
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(patientDialog).getByText('Carregando pacotes contratados...')).toBeVisible()
    const trigger = await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-error',
    })
    await user.click(trigger)
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Não foi possível carregar os atendimentos deste pacote.')).toBeVisible()
    apiScenario.packageContractDetailErrorStatus = null
    await user.click(within(sessionsDialog).getByRole('button', { name: 'Tentar novamente' }))
    expect(await within(sessionsDialog).findByText('Status: Atendida')).toBeVisible()
    expect(apiScenario.packageContractDetailQueries).toEqual(['contract-error', 'contract-error'])
  })

  it('recarrega o status do atendimento após a mutação existente', async () => {
    const user = userEvent.setup()
    const item = contract('contract-status')
    const current = detail(item)
    current.appointments = [{
      id: 'session-1', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'AGENDADO',
    }]
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = current
    apiScenario.appointments = [{ ...apiScenario.createdAppointment, id: 'session-1', status: 'AGENDADO' }]
    const { store } = renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    await user.click(await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote contract-status',
    }))
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(await within(sessionsDialog).findByText('Status: Aguardando atendimento')).toBeVisible()

    await act(async () => {
      await store.dispatch(appointmentsApi.endpoints.updateAppointmentStatus.initiate({
        id: 'session-1', status: 'CANCELADO',
      })).unwrap()
    })

    expect(await within(sessionsDialog).findByText('Status: Cancelado')).toBeVisible()
    expect(apiScenario.packageContractDetailQueries).toEqual(['contract-status', 'contract-status'])
    expect(apiScenario.packageContractQueries).toHaveLength(2)
  })

  it('mantém o rascunho em tela estreita ao alternar contratos da mesma página', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 })
    try {
      const user = userEvent.setup()
      apiScenario.packageContracts = Array.from({ length: 7 }, (_, index) =>
        contract(`contract-${index + 1}`, 'patient-a', `2026-12-${String(27 - index).padStart(2, '0')}T12:00:00Z`),
      )
      apiScenario.packageContractDetails['contract-6'] = detail(apiScenario.packageContracts[5])
      apiScenario.packageContractDetails['contract-7'] = detail(apiScenario.packageContracts[6])
      renderWithProviders(<Patient />, { route: '/paciente' })

      await user.click(await screen.findByRole('button', { name: 'Editar Ana Paciente' }))
      const editDialog = await screen.findByRole('dialog', { name: 'Editar paciente' })
      const name = within(editDialog).getByRole('textbox', { name: 'Nome' })
      await user.clear(name)
      await user.type(name, 'Ana em edição')
      await within(editDialog).findByText('Pacote contract-1')
      await user.click(within(editDialog).getByRole('button', { name: 'Próxima página dos pacotes' }))
      const firstTrigger = await within(editDialog).findByRole('button', {
        name: 'Ver atendimentos do pacote Pacote contract-6',
      })
      await user.click(firstTrigger)
      await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
      await user.keyboard('{Escape}')
      await waitFor(() => expect(firstTrigger).toHaveFocus())

      const secondTrigger = within(editDialog).getByRole('button', {
        name: 'Ver atendimentos do pacote Pacote contract-7',
      })
      await user.click(secondTrigger)
      expect(await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })).toHaveTextContent('Pacote contract-7')
      await user.keyboard('{Escape}')
      await waitFor(() => expect(secondTrigger).toHaveFocus())
      expect(within(editDialog).getByText('7 pacote(s) contratado(s) · Página 2 de 2')).toBeVisible()
      expect(name).toHaveValue('Ana em edição')
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
    }
  })
})
