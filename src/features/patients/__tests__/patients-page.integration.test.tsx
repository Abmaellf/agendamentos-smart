import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { createdPatient } from '@/test/builders/patient'
import { renderWithProviders } from '@/test/render'
import { apiScenario } from '@/test/server'

import { Patient } from '../pages/patients-page'

describe('feature de pacientes', () => {
  it('apresenta a grade padronizada com os valores reais retornados pela API', async () => {
    renderWithProviders(<Patient />, { route: '/paciente' })

    expect(await screen.findByText('Ana Paciente')).toBeVisible()
    expect(screen.getByRole('main')).toHaveClass('overflow-x-hidden')
    expect(screen.getByRole('heading', { name: 'Pacientes' })).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Nome' })).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Unidade' })).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Situação' })).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Ações' })).toBeVisible()
    expect(
      screen.queryByRole('columnheader', { name: 'Serviço' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('columnheader', { name: 'Sessões' }),
    ).not.toBeInTheDocument()
    expect(screen.getAllByText('Unidade Centro').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ativo').length).toBeGreaterThan(0)
    expect(screen.queryAllByText('21/10/2025')).toHaveLength(0)
    expect(screen.getByText('Total de 5 paciente(s)')).toBeVisible()
    expect(apiScenario.patientQueries[0]?.has('name')).toBe(false)
    expect(apiScenario.patientQueries[0]?.has('status')).toBe(false)
    expect(apiScenario.patientQueries[0]?.has('unitId')).toBe(false)
  })

  it('envia nome, unidade e situação confirmados e volta para a primeira página', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units.push({
      id: 'unit-b',
      name: 'Unidade Parque',
      tenantId: 'tenant-a',
      timeZone: 'America/Cuiaba',
    })
    apiScenario.catalogs.patients = [
      ...apiScenario.catalogs.patients,
      {
        ...createdPatient,
        id: 'patient-f',
        code: 7,
        name: 'Fernanda Lopes',
        unitIds: ['unit-b'],
        status: 'INATIVO',
      },
    ]

    renderWithProviders(<Patient />, { route: '/paciente' })
    await screen.findByText('Ana Paciente')

    await user.type(screen.getByRole('textbox', { name: 'Nome do paciente' }), 'Fernanda')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Unidade do paciente' }),
      'unit-b',
    )
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Situação do paciente' }),
      'INATIVO',
    )
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      const lastQuery = apiScenario.patientQueries[apiScenario.patientQueries.length - 1]
      expect(lastQuery?.get('name')).toBe('Fernanda')
      expect(lastQuery?.get('unitId')).toBe('unit-b')
      expect(lastQuery?.get('status')).toBe('INATIVO')
      expect(lastQuery?.get('page')).toBe('0')
    })
    expect(await screen.findByText('Fernanda Lopes')).toBeVisible()
    expect(screen.queryByText('Ana Paciente')).not.toBeInTheDocument()
  })

  it('abre o detalhe real em modal e devolve o foco ao acionador', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    await screen.findByText('Ana Paciente')
    const detailsButton = screen.getByRole('button', {
      name: 'Detalhes de Ana Paciente',
    })

    await user.click(detailsButton)

    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(dialog).toBeVisible()
    expect(within(dialog).getByText('0001')).toBeVisible()
    expect(within(dialog).getByText('Unidade Centro')).toBeVisible()
    expect(within(dialog).queryByText('Pilates')).not.toBeInTheDocument()
    expect(dialog).toContainElement(document.activeElement as HTMLElement)

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Fechar detalhe do paciente',
      }),
    )

    await waitFor(() => expect(detailsButton).toHaveFocus())
  })

  it('abre o mesmo detalhe ao selecionar a linha por teclado', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    const row = await screen.findByRole('row', { name: /ana paciente/i })
    row.focus()
    await user.keyboard('{Enter}')

    expect(
      await screen.findByRole('dialog', { name: 'Ana Paciente' }),
    ).toBeVisible()
  })

  it('mostra as ações corretas no detalhe e fecha por Escape', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    const detailsButton = await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' })
    await user.click(detailsButton)
    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(dialog).getByText('Detalhes do paciente')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Editar paciente' })).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Inativar paciente' })).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeVisible()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(detailsButton).toHaveFocus())
  })

  it('usa os metadados da API para navegar entre páginas', async () => {
    apiScenario.catalogs.patients.push({
      ...createdPatient,
      id: 'patient-f',
      code: 7,
      name: 'Fernanda Lopes',
    })
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })
    await screen.findByText('Ana Paciente')

    expect(screen.getByText('Página 1 de 2')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Próxima página' }))

    expect(await screen.findByText('Fernanda Lopes')).toBeVisible()
    await waitFor(() =>
      expect(
        apiScenario.patientQueries[apiScenario.patientQueries.length - 1]?.get(
          'page',
        ),
      ).toBe('1'),
    )
    expect(screen.getByText('Página 2 de 2')).toBeVisible()
  })

  it('apresenta estado vazio sem inventar linhas', async () => {
    apiScenario.catalogs.patients = []
    renderWithProviders(<Patient />, { route: '/paciente' })

    expect(await screen.findByText('Nenhum paciente encontrado')).toBeVisible()
    expect(screen.getByText('Total de 0 paciente(s)')).toBeVisible()
  })

  it('permite tentar novamente depois de uma falha', async () => {
    apiScenario.catalogErrors.patients = 500
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    expect(await screen.findByText('Falha ao carregar pacientes')).toBeVisible()

    delete apiScenario.catalogErrors.patients
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(await screen.findByText('Ana Paciente')).toBeVisible()
  })

  it('mantém ações administrativas reais para edição e situação', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    await screen.findByText('Ana Paciente')
    await user.click(screen.getByRole('button', { name: 'Inativar Ana Paciente' }))

    await waitFor(() =>
      expect(apiScenario.patientStatusUpdateRequests).toContainEqual({
        id: 'patient-a',
        active: false,
      }),
    )
    expect(await screen.findByRole('button', { name: 'Ativar Ana Paciente' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const inactiveDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(inactiveDialog).getByRole('button', { name: 'Ativar paciente' })).toBeVisible()
    await user.click(within(inactiveDialog).getByRole('button', { name: 'Fechar detalhe do paciente' }))

    await user.click(screen.getByRole('button', { name: 'Editar Ana Paciente' }))
    const dialog = await screen.findByRole('dialog', { name: 'Editar paciente' })
    const name = await within(dialog).findByRole('textbox', { name: 'Nome' })
    await user.clear(name)
    await user.type(name, 'Ana Atualizada')
    await user.click(
      within(dialog).getByRole('button', { name: 'Salvar alterações' }),
    )

    await waitFor(() =>
      expect(apiScenario.patientUpdateRequests).toContainEqual({
        id: 'patient-a',
        payload: { name: 'Ana Atualizada', unitIds: ['unit-a'] },
      }),
    )
    expect(await screen.findByText('Ana Atualizada')).toBeVisible()
  })

  it('não mostra mutações administrativas para BASIC e restringe unidade', async () => {
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, role: 'BASIC' },
      activeUnitId: 'unit-a',
    }
    apiScenario.catalogs.units.push({
      id: 'unit-b',
      name: 'Unidade Norte',
      tenantId: 'tenant-a',
      timeZone: 'America/Cuiaba',
    })
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    await screen.findByText('Ana Paciente')
    expect(
      screen.queryByRole('button', { name: 'Editar Ana Paciente' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Inativar Ana Paciente' }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('combobox', { name: 'Unidade do paciente' }),
    )
    expect(screen.queryByRole('option', { name: 'Unidade Norte' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeVisible()
    expect(within(dialog).queryByRole('button', { name: 'Editar paciente' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Inativar paciente' })).not.toBeInTheDocument()
  })
})
