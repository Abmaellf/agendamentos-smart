import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import { PackagesPage } from '@/features/packages/pages/packages-page'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'

const servicePackage = {
  id: 'package-1',
  unitId: 'unit-a',
  unitName: 'Unidade Centro',
  unitCode: '001',
  serviceId: 'service-fisio',
  serviceName: 'Fisioterapia',
  name: 'Fisioterapia 10 sessões',
  description: 'Recuperação funcional',
  totalSessions: 10,
  totalPrice: '400.00',
  weekDays: ['MONDAY', 'WEDNESDAY'],
  weeklyFrequency: 2,
  allowWeekDayEdit: true,
  active: true,
}

const secondPackage = {
  ...servicePackage,
  id: 'package-2',
  name: 'Pilates 20 sessões',
  serviceName: 'Pilates',
}

async function fillNewPackage(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Novo pacote' }))
  const dialog = await screen.findByRole('dialog', { name: 'Novo pacote' })
  await within(dialog).findByRole('option', { name: 'Unidade Centro (001)' })
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Unidade do pacote' }),
    'unit-a',
  )
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Serviço do pacote' }),
    'service-fisio',
  )
  await user.type(within(dialog).getByRole('textbox', { name: 'Valor total' }), '400.00')
  await user.click(within(dialog).getByRole('checkbox', { name: 'Segunda' }))
  await user.click(within(dialog).getByRole('checkbox', { name: 'Sexta' }))
  return dialog
}

describe('PackagesPage', () => {
  it('apresenta a listagem em tabela, pagina e envia filtros', async () => {
    const user = userEvent.setup()
    const queries: URLSearchParams[] = []
    server.use(
      http.get('http://localhost:8080/api/service-packages', ({ request }) => {
        const params = new URL(request.url).searchParams
        queries.push(params)
        const page = Number(params.get('page') ?? 0)
        return HttpResponse.json({
          content: [page === 0 ? servicePackage : secondPackage],
          page,
          size: 10,
          totalElements: 11,
          totalPages: 2,
          last: page === 1,
        })
      }),
    )

    renderWithProviders(<PackagesPage />, { route: '/services/packages' })

    expect(
      await screen.findByRole('heading', { name: /pacotes de serviços/i }),
    ).toBeVisible()
    expect(screen.getByRole('main')).toHaveClass('overflow-x-hidden')
    expect(screen.getByRole('form', { name: 'Filtros de pacotes' })).toBeVisible()
    expect(await screen.findByText('Fisioterapia 10 sessões')).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Descrição' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Detalhes' })).toBeVisible()
    expect(screen.getByText('Total de 11 pacote(s)')).toBeVisible()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.getByText('10')).toBeVisible()
    expect(screen.getByText('2 por semana')).toBeVisible()
    expect(screen.getByText('R$ 400.00')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(await screen.findByText('Pilates 20 sessões')).toBeVisible()
    expect(queries[queries.length - 1]?.get('page')).toBe('1')
    expect(queries[queries.length - 1]?.get('size')).toBe('10')

    await user.type(screen.getByRole('textbox', { name: 'Descrição' }), 'pilates')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(queries[queries.length - 1]?.get('page')).toBe('0')
      expect(queries[queries.length - 1]?.get('name')).toBe('pilates')
    })
  })

  it('abre o formulário no modal e mostra validações locais antes de criar', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: [] }),
      ),
    )
    renderWithProviders(<PackagesPage />)

    await screen.findByRole('heading', { name: /pacotes de serviços/i })
    const newPackageButton = screen.getByRole('button', { name: 'Novo pacote' })
    await user.click(newPackageButton)

    const dialog = await screen.findByRole('dialog', { name: 'Novo pacote' })
    expect(dialog).toBeVisible()
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(newPackageButton).toHaveFocus())
    await user.click(newPackageButton)
    await user.click(screen.getByRole('button', { name: 'Salvar pacote' }))

    expect(within(screen.getByRole('dialog', { name: 'Novo pacote' })).getByRole('textbox', { name: 'Descrição' })).toHaveAttribute('readonly')
    expect(screen.getByText('Selecione uma unidade.')).toBeVisible()
    expect(screen.getByText('Selecione um serviço.')).toBeVisible()
    expect(screen.getByText('Informe o valor no formato 0.00.')).toBeVisible()
    expect(screen.getByText('Selecione ao menos um dia.')).toBeVisible()
  })

  it('gera descrição, replica apenas para destinos marcados e envia chave de idempotência', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units.push(
      { id: 'unit-b', name: 'Unidade Parque', code: '002' },
      { id: 'unit-c', name: 'Unidade Norte', code: '003' },
      { id: 'unit-d', name: 'Unidade Sem Código' },
    )
    const requests: Array<{ body: unknown; key: string | null }> = []
    let created = false
    const canonical = '10-FISIOTERAPIA-2-SEG E SEX-001'
    server.use(
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: created ? [{ ...servicePackage, name: canonical, description: canonical, weekDays: ['MONDAY', 'FRIDAY'] }] : [] }),
      ),
      http.post('http://localhost:8080/api/service-packages', async ({ request }) => {
        requests.push({ body: await request.json(), key: request.headers.get('Idempotency-Key') })
        created = true
        return HttpResponse.json({
          ...servicePackage,
          name: canonical,
          description: canonical,
          weekDays: ['MONDAY', 'FRIDAY'],
          allowWeekDayEdit: true,
          replicatedPackages: [
            { id: 'copy-b', unitId: 'unit-b', unitCode: '002', description: '10-FISIOTERAPIA-2-SEG E SEX-002' },
            { id: 'copy-c', unitId: 'unit-c', unitCode: '003', description: '10-FISIOTERAPIA-2-SEG E SEX-003' },
          ],
        }, { status: 201 })
      }),
    )
    renderWithProviders(<PackagesPage />)

    const dialog = await fillNewPackage(user)
    expect(within(dialog).getByRole('textbox', { name: 'Descrição' })).toHaveValue(canonical)
    expect(within(dialog).getByRole('textbox', { name: 'Descrição' })).toHaveAttribute('readonly')
    expect(within(dialog).getByRole('checkbox', { name: 'Sábado' })).toBeDisabled()
    expect(within(dialog).getByRole('checkbox', { name: 'Domingo' })).toBeDisabled()
    await user.click(within(dialog).getByRole('checkbox', { name: 'Permitir edição dos dias da semana no agendamento' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Replicar para outras unidades' }))
    expect(within(dialog).queryByRole('checkbox', { name: 'Unidade Centro (001)' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('checkbox', { name: 'Unidade Sem Código (código indisponível)' })).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))
    expect(within(dialog).getByText('Selecione ao menos uma unidade para replicar.')).toBeVisible()
    await user.click(within(dialog).getByRole('checkbox', { name: 'Unidade Parque (002)' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Unidade Norte (003)' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))

    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0].body).toEqual({
      unitId: 'unit-a',
      serviceId: 'service-fisio',
      totalSessions: 10,
      totalPrice: '400.00',
      weekDays: ['MONDAY', 'FRIDAY'],
      allowWeekDayEdit: true,
      active: true,
      replicateToUnitIds: ['unit-b', 'unit-c'],
    })
    expect(requests[0].key).toMatch(/^[0-9a-f-]{36}$/i)
    expect(await screen.findByText('3 pacotes criados nas unidades selecionadas.')).toBeVisible()
    expect(await screen.findByText(canonical)).toBeVisible()
  })

  it('retira a unidade de destino ao escolhê-la como nova origem', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units.push({ id: 'unit-b', name: 'Unidade Parque', code: '002' })
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [] })),
    )
    renderWithProviders(<PackagesPage />)

    const dialog = await fillNewPackage(user)
    await user.click(within(dialog).getByRole('checkbox', { name: 'Replicar para outras unidades' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Unidade Parque (002)' }))
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Unidade do pacote' }),
      'unit-b',
    )

    expect(within(dialog).getByRole('textbox', { name: 'Descrição' })).toHaveValue('10-FISIOTERAPIA-2-SEG E SEX-002')
    expect(within(dialog).queryByRole('checkbox', { name: 'Unidade Parque (002)' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('checkbox', { name: 'Unidade Centro (001)' })).not.toBeChecked()
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))
    expect(within(dialog).getByText('Selecione ao menos uma unidade para replicar.')).toBeVisible()
  })

  it('desabilita replicação sem destinos e limpa o formulário após cancelar', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [] })),
    )
    renderWithProviders(<PackagesPage />)

    const dialog = await fillNewPackage(user)
    expect(within(dialog).getByRole('checkbox', { name: 'Replicar para outras unidades' })).toBeDisabled()
    expect(within(dialog).getByText('Não há outra unidade disponível para replicação.')).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await user.click(screen.getByRole('button', { name: 'Novo pacote' }))
    const reopened = await screen.findByRole('dialog', { name: 'Novo pacote' })
    expect(within(reopened).getByRole('textbox', { name: 'Descrição' })).toHaveValue('')
    expect(within(reopened).getByRole('checkbox', { name: 'Replicar para outras unidades' })).not.toBeChecked()
  })

  it('bloqueia o cadastro quando o catálogo de unidades falha', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('http://localhost:8080/api/units', () => HttpResponse.json({ message: 'Falha' }, { status: 500 })),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Novo pacote' }))
    const dialog = await screen.findByRole('dialog', { name: 'Novo pacote' })
    expect(await within(dialog).findByText('Não foi possível carregar as unidades. Tente novamente.')).toBeVisible()
    expect(within(dialog).getByRole('checkbox', { name: 'Replicar para outras unidades' })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Salvar pacote' })).toBeDisabled()
  })

  it('preserva formulário e chave após falha para repetir a mesma criação', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units.push({ id: 'unit-b', name: 'Unidade Parque', code: '002' })
    const requests: Array<{ body: unknown; key: string | null }> = []
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [] })),
      http.post('http://localhost:8080/api/service-packages', async ({ request }) => {
        requests.push({ body: await request.json(), key: request.headers.get('Idempotency-Key') })
        return requests.length === 1
          ? HttpResponse.json({ message: 'Resposta indisponível' }, { status: 500 })
          : HttpResponse.json({ ...servicePackage, replicatedPackages: [{ id: 'copy-b', unitId: 'unit-b', unitCode: '002', description: '10-FISIOTERAPIA-2-SEG E SEX-002' }] }, { status: 201 })
      }),
    )
    renderWithProviders(<PackagesPage />)

    const dialog = await fillNewPackage(user)
    await user.click(within(dialog).getByRole('checkbox', { name: 'Replicar para outras unidades' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Unidade Parque (002)' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))
    expect(await screen.findByText('Resposta indisponível')).toBeVisible()
    expect(dialog).toBeVisible()
    expect(within(dialog).getByRole('checkbox', { name: 'Unidade Parque (002)' })).toBeChecked()
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))

    await waitFor(() => expect(requests).toHaveLength(2))
    expect(requests[1]).toEqual(requests[0])
    expect(await screen.findByText('2 pacotes criados nas unidades selecionadas.')).toBeVisible()
  })

  it('não informa sucesso de replicação quando a API omite a confirmação das cópias', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units.push({ id: 'unit-b', name: 'Unidade Parque', code: '002' })
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [] })),
      http.post('http://localhost:8080/api/service-packages', () => HttpResponse.json(servicePackage, { status: 201 })),
    )
    renderWithProviders(<PackagesPage />)

    const dialog = await fillNewPackage(user)
    await user.click(within(dialog).getByRole('checkbox', { name: 'Replicar para outras unidades' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Unidade Parque (002)' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))

    expect(await screen.findByText('A API não confirmou todas as cópias. Confira a lista antes de tentar novamente.')).toBeVisible()
    expect(screen.queryByText('2 pacotes criados nas unidades selecionadas.')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Novo pacote' })).not.toBeInTheDocument()
  })

  it('impede salvar sem código da unidade e quando sessões são menores que a frequência', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units[0] = { id: 'unit-a', name: 'Unidade Centro' }
    const requests: unknown[] = []
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [] })),
      http.post('http://localhost:8080/api/service-packages', async ({ request }) => {
        requests.push(await request.json())
        return HttpResponse.json(servicePackage)
      }),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Novo pacote' }))
    const dialog = await screen.findByRole('dialog', { name: 'Novo pacote' })
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Unidade do pacote' }), 'unit-a')
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Serviço do pacote' }), 'service-fisio')
    await user.type(within(dialog).getByRole('textbox', { name: 'Valor total' }), '400.00')
    for (const day of ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta']) {
      await user.click(within(dialog).getByRole('checkbox', { name: day }))
    }
    await user.clear(within(dialog).getByRole('spinbutton', { name: 'Total de sessões' }))
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Total de sessões' }), '2')
    expect(within(dialog).getByText('Total de sessões não pode ser menor que a frequência semanal.')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Salvar pacote' })).toBeDisabled()
    await user.clear(within(dialog).getByRole('spinbutton', { name: 'Total de sessões' }))
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Total de sessões' }), '5')
    expect(within(dialog).getByRole('button', { name: 'Salvar pacote' })).toBeEnabled()
    expect(within(dialog).getByRole('textbox', { name: 'Descrição' })).toHaveValue('')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar pacote' }))
    expect(within(dialog).getByText('A unidade selecionada não possui código disponível.')).toBeVisible()
    expect(requests).toHaveLength(0)
  })

  it('mostra o fim de semana legado e exige remoção explícita antes de editar', async () => {
    const user = userEvent.setup()
    const legacy = { ...servicePackage, weekDays: ['MONDAY', 'SATURDAY'], weeklyFrequency: 2 }
    const updates: unknown[] = []
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [legacy] })),
      http.get('http://localhost:8080/api/service-packages/package-1', () => HttpResponse.json(legacy)),
      http.patch('http://localhost:8080/api/service-packages/package-1', async ({ request }) => {
        updates.push(await request.json())
        return HttpResponse.json({ ...legacy, weekDays: ['MONDAY'], weeklyFrequency: 1 })
      }),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Editar pacote' })
    expect(within(dialog).getByRole('combobox', { name: 'Unidade do pacote' })).toBeDisabled()
    expect(within(dialog).queryByText('Replicação')).not.toBeInTheDocument()
    expect(within(dialog).getByRole('checkbox', { name: 'Sábado' })).toBeChecked()
    expect(within(dialog).getByRole('checkbox', { name: 'Sábado' })).toBeDisabled()
    expect(within(dialog).getByRole('checkbox', { name: 'Permitir edição dos dias da semana no agendamento' })).toBeChecked()
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }))
    expect(within(dialog).getByText('Pacotes disponíveis apenas de segunda a sexta.', { selector: '[role="alert"]' })).toBeVisible()
    expect(updates).toHaveLength(0)
    await user.click(within(dialog).getByRole('button', { name: 'Remover Sábado' }))
    expect(within(dialog).getByRole('textbox', { name: 'Descrição' })).toHaveValue('10-FISIOTERAPIA-1-SEG-001')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() => expect(updates).toHaveLength(1))
    expect(updates[0]).toMatchObject({ unitId: 'unit-a', weekDays: ['MONDAY'], allowWeekDayEdit: true })
  })

  it('não presume política de edição quando a resposta legada a omite', async () => {
    const user = userEvent.setup()
    const legacyWithoutPolicy: Partial<typeof servicePackage> = { ...servicePackage }
    delete legacyWithoutPolicy.allowWeekDayEdit
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [legacyWithoutPolicy] })),
      http.get('http://localhost:8080/api/service-packages/package-1', () => HttpResponse.json(legacyWithoutPolicy)),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Detalhes' }))
    const dialog = await screen.findByRole('dialog', { name: 'Fisioterapia 10 sessões' })
    expect(within(dialog).getByText('Edição dos dias no agendamento: indisponível')).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Editar pacote' }))
    expect(await screen.findByText('A política de edição dos dias deste pacote está indisponível. Atualize os dados.')).toBeVisible()
    expect(screen.queryByRole('dialog', { name: 'Editar pacote' })).not.toBeInTheDocument()
  })

  it('bloqueia a edição se o detalhe perder a política presente na lista', async () => {
    const user = userEvent.setup()
    const detailWithoutPolicy: Partial<typeof servicePackage> = { ...servicePackage }
    delete detailWithoutPolicy.allowWeekDayEdit
    server.use(
      http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [servicePackage] })),
      http.get('http://localhost:8080/api/service-packages/package-1', () => HttpResponse.json(detailWithoutPolicy)),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Editar pacote' })
    expect(await within(dialog).findByText('A política de edição dos dias deste pacote está indisponível. Atualize os dados.')).toBeVisible()
    expect(within(dialog).getByRole('checkbox', { name: 'Permitir edição dos dias da semana no agendamento' })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Salvar alterações' })).toBeDisabled()
  })

  it('abre o detalhe em modal e preserva a origem ao editar', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: [servicePackage] }),
      ),
      http.get(
        'http://localhost:8080/api/service-packages/package-1',
        () => HttpResponse.json(servicePackage),
      ),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(
      await screen.findByRole('button', { name: 'Detalhes' }),
    )
    const detailDialog = await screen.findByRole('dialog', {
      name: 'Fisioterapia 10 sessões',
    })
    expect(detailDialog).toBeVisible()
    expect(detailDialog).toContainElement(document.activeElement as HTMLElement)
    expect(within(detailDialog).getByText('Recuperação funcional')).toBeVisible()
    expect(within(detailDialog).getByText('Segunda, Quarta')).toBeVisible()
    expect(within(detailDialog).getByText('Unidade Centro (001)')).toBeVisible()
    expect(within(detailDialog).getByText('Edição dos dias no agendamento: permitida')).toBeVisible()

    await user.click(
      within(detailDialog).getByRole('button', { name: 'Editar pacote' }),
    )
    const editDialog = await screen.findByRole('dialog', { name: 'Editar pacote' })
    expect(editDialog).toBeVisible()
    expect(within(editDialog).getByLabelText('Descrição')).toHaveValue(
      '10-FISIOTERAPIA-2-SEG E QUA-001',
    )

    await user.click(within(editDialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Detalhes' })).toHaveFocus(),
    )

    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    const reopenedDetail = await screen.findByRole('dialog', {
      name: 'Fisioterapia 10 sessões',
    })
    await user.click(
      within(reopenedDetail).getByRole('button', {
        name: 'Fechar detalhe do pacote',
      }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Fisioterapia 10 sessões' })).not.toBeInTheDocument(),
    )
  })

  it('preserva descrição longa e aplica quebra de texto na lista e no detalhe em tela estreita', async () => {
    const user = userEvent.setup()
    const description = `10-${'FISIOTERAPIA FUNCIONAL '.repeat(8).trim()}-2-SEG E SEX-001`
    const item = { ...servicePackage, name: description, description }
    vi.stubGlobal('innerWidth', 320)
    try {
      server.use(
        http.get('http://localhost:8080/api/service-packages', () => HttpResponse.json({ content: [item] })),
        http.get('http://localhost:8080/api/service-packages/package-1', () => HttpResponse.json(item)),
      )
      renderWithProviders(<PackagesPage />)

      const label = await screen.findByText(description)
      expect(label).toHaveClass('break-words')
      await user.click(screen.getByRole('button', { name: 'Detalhes' }))
      const dialog = await screen.findByRole('dialog', { name: description })
      expect(within(dialog).getByRole('heading', { name: description })).toHaveClass('break-words')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('abre o detalhe pela seleção de teclado e comunica carregamento', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: [servicePackage] }),
      ),
      http.get(
        'http://localhost:8080/api/service-packages/package-1',
        async () => {
          await new Promise((resolve) => setTimeout(resolve, 50))
          return HttpResponse.json(servicePackage)
        },
      ),
    )
    renderWithProviders(<PackagesPage />)

    const row = await screen.findByRole('row', {
      name: /fisioterapia 10 sessões/i,
    })
    row.focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Carregando detalhe do pacote',
    )
    expect(
      await screen.findByRole('dialog', { name: 'Fisioterapia 10 sessões' }),
    ).toBeVisible()
  })

  it('mantém a listagem e informa erro ao carregar o detalhe', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: [servicePackage] }),
      ),
      http.get(
        'http://localhost:8080/api/service-packages/package-1',
        () => HttpResponse.json({ message: 'Falha' }, { status: 500 }),
      ),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Detalhes' }))

    expect(
      await screen.findByText('Não foi possível carregar o detalhe deste pacote.'),
    ).toBeVisible()
    expect(screen.getByRole('alert')).toBeVisible()
    expect(
      within(screen.getByRole('main', { hidden: true })).getByRole('columnheader', {
        name: 'Descrição',
        hidden: true,
      }),
    ).toBeInTheDocument()
  })

  it('altera a situação sem remover o pacote da tabela', async () => {
    const user = userEvent.setup()
    let active = true
    const statusRequests: unknown[] = []
    server.use(
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: [{ ...servicePackage, active }] }),
      ),
      http.patch(
        'http://localhost:8080/api/service-packages/package-1/status',
        async ({ request }) => {
          statusRequests.push(await request.json())
          active = false
          return HttpResponse.json({ ...servicePackage, active })
        },
      ),
    )
    renderWithProviders(<PackagesPage />)

    await user.click(await screen.findByRole('button', { name: 'Desativar' }))

    await waitFor(() => expect(statusRequests).toEqual([{ active: false }]))
    expect(await screen.findByText('Inativo')).toBeVisible()
    expect(screen.getByText('Fisioterapia 10 sessões')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ativar' })).toBeVisible()
  })

  it('não consulta nem apresenta a gestão para usuário sem papel administrativo', async () => {
    server.use(
      http.get('http://localhost:8080/auth/me', () =>
        HttpResponse.json({
          id: 'user-1',
          name: 'Atendente',
          login: 'user@clinica.test',
          role: 'BASIC',
          tenantId: 'tenant-1',
          activeUnitId: 'unit-1',
          clinicName: 'Equilíbrio',
          unitName: 'Matriz',
        }),
      ),
      http.get('http://localhost:8080/api/service-packages', () =>
        HttpResponse.json({ content: [servicePackage] }),
      ),
    )
    renderWithProviders(<PackagesPage />)

    expect(
      await screen.findByText(
        /somente administradores podem gerenciar pacotes/i,
      ),
    ).toBeVisible()
    expect(screen.queryByText('Fisioterapia 10 sessões')).not.toBeInTheDocument()
  })
})
