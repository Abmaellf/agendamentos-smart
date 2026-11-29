import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { ServicesPage } from '@/features/services/pages/services-page'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const serviceOffering = {
  id: 'service-1',
  name: 'Pilates',
  durationMinutes: 60,
  price: '150.00',
  capacity: 10,
}

const secondService = {
  ...serviceOffering,
  id: 'service-2',
  name: 'Fisioterapia',
  durationMinutes: 45,
  price: '120.00',
  capacity: 1,
}

describe('ServicesPage', () => {
  it('apresenta a grade, pagina e envia filtros', async () => {
    const user = userEvent.setup()
    const queries: URLSearchParams[] = []
    server.use(
      http.get('http://localhost:8080/api/service-offerings', ({ request }) => {
        const params = new URL(request.url).searchParams
        queries.push(params)
        const page = Number(params.get('page') ?? 0)
        return HttpResponse.json({
          content: [page === 0 ? serviceOffering : secondService],
          page,
          size: 10,
          totalElements: 11,
          totalPages: 2,
          last: page === 1,
        })
      }),
    )

    renderWithProviders(<ServicesPage />, { route: '/services/offerings' })

    expect(
      await screen.findByRole('heading', { name: 'Serviços oferecidos' }),
    ).toBeVisible()
    expect(
      screen.getByRole('form', { name: 'Filtros de serviços oferecidos' }),
    ).toBeVisible()
    expect(await screen.findByText('Pilates')).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Nome' })).toBeVisible()
    expect(screen.getByText('60 min')).toBeVisible()
    expect(screen.getByText('R$ 150.00')).toBeVisible()
    expect(screen.getByText('10')).toBeVisible()
    expect(screen.getByText('Total de 11 serviço(s)')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(await screen.findByText('Fisioterapia')).toBeVisible()
    expect(queries[queries.length - 1]?.get('page')).toBe('1')

    await user.type(screen.getByRole('textbox', { name: 'Nome' }), 'pilates')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => {
      expect(queries[queries.length - 1]?.get('page')).toBe('0')
      expect(queries[queries.length - 1]?.get('name')).toBe('pilates')
    })
  })

  it('abre o formulário e valida dados antes de criar', async () => {
    const user = userEvent.setup()
    const requests: unknown[] = []
    server.use(
      http.get('http://localhost:8080/api/service-offerings', () =>
        HttpResponse.json({ content: [] }),
      ),
      http.post('http://localhost:8080/api/service-offerings', async ({ request }) => {
        requests.push(await request.json())
        return HttpResponse.json(serviceOffering, { status: 201 })
      }),
    )

    renderWithProviders(<ServicesPage />)
    await screen.findByRole('heading', { name: 'Serviços oferecidos' })
    const newServiceButton = screen.getByRole('button', { name: 'Novo serviço' })
    await user.click(newServiceButton)

    const dialog = await screen.findByRole('dialog', { name: 'Novo serviço' })
    await user.click(within(dialog).getByRole('button', { name: 'Salvar serviço' }))

    expect(await screen.findByText('Informe o nome do serviço.')).toBeVisible()
    expect(screen.getByText('Informe o valor no formato 0.00.')).toBeVisible()

    await user.type(within(dialog).getByLabelText('Nome'), 'Pilates')
    await user.type(within(dialog).getByLabelText('Preço padrão'), '150.00')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar serviço' }))

    await waitFor(() =>
      expect(requests).toEqual([
        {
          name: 'Pilates',
          durationMinutes: 60,
          price: '150.00',
          capacity: 1,
        },
      ]),
    )
  })

  it('abre detalhe, edita e confirma exclusão', async () => {
    const user = userEvent.setup()
    const updateRequests: unknown[] = []
    const deleteRequests: string[] = []
    server.use(
      http.get('http://localhost:8080/api/service-offerings', () =>
        HttpResponse.json({ content: [serviceOffering] }),
      ),
      http.get(
        'http://localhost:8080/api/service-offerings/service-1',
        () => HttpResponse.json(serviceOffering),
      ),
      http.patch(
        'http://localhost:8080/api/service-offerings/service-1',
        async ({ request }) => {
          updateRequests.push(await request.json())
          return HttpResponse.json({ ...serviceOffering, name: 'Pilates revisado' })
        },
      ),
      http.delete(
        'http://localhost:8080/api/service-offerings/service-1',
        ({ request }) => {
          deleteRequests.push(new URL(request.url).pathname)
          return new HttpResponse(null, { status: 204 })
        },
      ),
    )

    renderWithProviders(<ServicesPage />)
    await user.click(await screen.findByRole('button', { name: 'Detalhes' }))

    const detail = await screen.findByRole('dialog', { name: 'Pilates' })
    expect(within(detail).getByText('60 minutos')).toBeVisible()
    expect(within(detail).getByText('R$ 150.00')).toBeVisible()

    await user.click(
      within(detail).getByRole('button', { name: 'Editar serviço' }),
    )
    const editDialog = await screen.findByRole('dialog', {
      name: 'Editar serviço',
    })
    expect(within(editDialog).getByLabelText('Nome')).toHaveValue('Pilates')
    await user.clear(within(editDialog).getByLabelText('Nome'))
    await user.type(within(editDialog).getByLabelText('Nome'), 'Pilates revisado')
    await user.click(
      within(editDialog).getByRole('button', { name: 'Salvar alterações' }),
    )

    await waitFor(() =>
      expect(updateRequests).toEqual([
        {
          name: 'Pilates revisado',
          durationMinutes: 60,
          price: '150.00',
          capacity: 10,
        },
      ]),
    )

    await user.click(await screen.findByRole('button', { name: 'Excluir' }))
    const deleteDialog = await screen.findByRole('dialog', {
      name: 'Excluir serviço',
    })
    await user.click(
      within(deleteDialog).getByRole('button', { name: 'Excluir serviço' }),
    )

    await waitFor(() =>
      expect(deleteRequests).toEqual(['/api/service-offerings/service-1']),
    )
  })

  it('não apresenta a gestão para BASIC', async () => {
    server.use(
      http.get('http://localhost:8080/auth/me', () =>
        HttpResponse.json({
          id: 'user-1',
          name: 'Atendente',
          login: 'user@clinica.test',
          role: 'BASIC',
          tenantId: 'tenant-1',
          activeUnitId: 'unit-1',
        }),
      ),
    )

    renderWithProviders(<ServicesPage />)

    expect(
      await screen.findByText(
        /somente administradores podem gerenciar serviços oferecidos/i,
      ),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Novo serviço' })).not.toBeInTheDocument()
  })
})
