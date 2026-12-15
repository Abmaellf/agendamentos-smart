import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'

import { useAgendaUnit } from '@/_layout/agenda-unit-context'
import { AppLayout } from '@/_layout/app'
import { baseApi } from '@/lib/base-api'
import { basicSession, units } from '@/test/builders/appointment'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'

import { AppointmentsPage } from '../pages/appointments-page'

const secondUnit = {
  ...units[0],
  id: 'unit-b',
  name: 'Filial Norte',
}

function renderAgenda(withUnitHarness = false) {
  return renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route
          path="/appointments"
          element={
            <>
              {withUnitHarness ? <UnitHarness /> : null}
              <AppointmentsPage />
            </>
          }
        />
      </Route>
    </Routes>,
  )
}

function UnitHarness() {
  const { selectUnit } = useAgendaUnit()
  return <button onClick={() => selectUnit('unit-b')}>Troca de teste</button>
}

async function chooseSecondUnit(user: ReturnType<typeof userEvent.setup>) {
  const trigger = await screen.findByTestId('agenda-unit-trigger')
  await waitFor(() => expect(trigger).toHaveTextContent('Unidade Centro'))
  await user.click(trigger)
  await user.click(screen.getByRole('menuitemradio', { name: 'Filial Norte' }))
  await waitFor(() => expect(trigger).toHaveTextContent('Filial Norte'))
}

describe('seleção da unidade exibida na agenda', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-08-13T16:30:00.000Z'))
    apiScenario.catalogs.units = [...units, secondUnit]
    server.use(
      http.get('http://localhost:8080/api/appointments', ({ request }) => {
        const params = new URL(request.url).searchParams
        apiScenario.appointmentQueries.push(params)
        const appointments = apiScenario.appointments.filter(
          (appointment) => appointment.unitId === params.get('unitId'),
        )
        if (apiScenario.appointmentErrorStatus) {
          return HttpResponse.json(
            {},
            { status: apiScenario.appointmentErrorStatus },
          )
        }
        return HttpResponse.json({ content: appointments })
      }),
    )
  })

  afterEach(() => vi.useRealTimers())

  it('consulta a nova unidade sem mudar a data e usa seu contexto na ação da hora', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-b',
        unitId: 'unit-b',
        patient: { id: 'patient-b', name: 'Bia Paciente' },
        startsAt: '2026-08-13T16:00:00.000Z',
        status: 'FALTA',
      },
    ]
    renderAgenda()

    expect(await screen.findByTestId('appointment-appointment-a')).toBeVisible()
    const firstQuery = apiScenario.appointmentQueries[0]
    const dateBefore = screen.getByLabelText('Selecionar data da agenda')
    const selectedDate = (dateBefore as HTMLInputElement).value
    await chooseSecondUnit(user)

    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar data da agenda')).toHaveValue(
      selectedDate,
    )
    expect(screen.getByTestId('weekly-appointments')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Filial Norte'),
    )
    expect(
      apiScenario.appointmentQueries[
        apiScenario.appointmentQueries.length - 1
      ]?.get('unitId'),
    ).toBe('unit-b')
    expect(
      apiScenario.appointmentQueries[
        apiScenario.appointmentQueries.length - 1
      ]?.get('from'),
    ).toBe(firstQuery?.get('from'))
    expect(
      apiScenario.appointmentQueries[
        apiScenario.appointmentQueries.length - 1
      ]?.get('to'),
    ).toBe(firstQuery?.get('to'))

    await user.click(await screen.findByTestId('start-current-hour-toggle'))
    await user.click(screen.getByTestId('start-current-hour-action'))
    await waitFor(() =>
      expect(
        apiScenario.startCurrentHourRequests[
          apiScenario.startCurrentHourRequests.length - 1
        ]?.unitId,
      ).toBe('unit-b'),
    )
  })

  it('mostra o estado vazio da unidade escolhida', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
    ]
    renderAgenda()
    expect(await screen.findByTestId('appointment-appointment-a')).toBeVisible()
    await chooseSecondUnit(user)

    expect(
      await screen.findByText('Filial Norte: Nenhum agendamento nesta semana.'),
    ).toBeVisible()
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
  })

  it('ignora resposta atrasada e fecha detalhes da unidade anterior', async () => {
    const user = userEvent.setup()
    const appointmentA = {
      ...apiScenario.createdAppointment,
      id: 'appointment-a',
      startsAt: '2026-08-13T16:00:00.000Z',
    }
    const appointmentB = {
      ...apiScenario.createdAppointment,
      id: 'appointment-b',
      unitId: 'unit-b',
      patient: { id: 'patient-b', name: 'Bia Paciente' },
      startsAt: '2026-08-13T16:00:00.000Z',
    }
    apiScenario.appointments = [appointmentA, appointmentB]
    let lateResponseFinished = false
    server.use(
      http.get(
        'http://localhost:8080/api/appointments',
        async ({ request }) => {
          const params = new URL(request.url).searchParams
          apiScenario.appointmentQueries.push(params)
          if (params.get('unitId') === 'unit-a') {
            await delay(120)
            lateResponseFinished = true
            return HttpResponse.json({ content: [appointmentA] })
          }
          return HttpResponse.json({ content: [appointmentB] })
        },
      ),
    )
    renderAgenda()
    await waitFor(() =>
      expect(apiScenario.appointmentQueries[0]?.get('unitId')).toBe('unit-a'),
    )
    await chooseSecondUnit(user)
    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
    await waitFor(() => expect(lateResponseFinished).toBe(true))
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
  })

  it('fecha detalhes abertos ao mudar o contexto da unidade', async () => {
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-b',
        unitId: 'unit-b',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
    ]
    renderAgenda(true)
    fireEvent.click(await screen.findByTestId('appointment-appointment-a'))
    expect(
      await screen.findByRole('dialog', { name: /detalhes do agendamento/i }),
    ).toBeVisible()

    fireEvent.click(screen.getByText('Troca de teste'))
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: /detalhes do agendamento/i }),
      ).not.toBeInTheDocument(),
    )
    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
  })

  it('não mantém cartões antigos quando a nova consulta falha e permite repetir', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-b',
        unitId: 'unit-b',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
    ]
    renderAgenda()
    expect(await screen.findByTestId('appointment-appointment-a')).toBeVisible()
    apiScenario.appointmentErrorStatus = 503
    await chooseSecondUnit(user)

    expect(
      await screen.findByText('Não foi possível carregar a agenda.'),
    ).toBeVisible()
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
    apiScenario.appointmentErrorStatus = null
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
  })

  it('não escolhe outra unidade se a unidade inicial não vier no catálogo', async () => {
    apiScenario.session = {
      ...apiScenario.session,
      activeUnitId: 'unit-missing',
    }
    renderAgenda()

    expect(
      await screen.findByText('Unidade inicial indisponível.'),
    ).toBeVisible()
    expect(apiScenario.appointmentQueries).toHaveLength(0)
    expect(screen.getByTestId('agenda-unit-trigger')).toHaveTextContent(
      'Unidade inicial indisponível',
    )
  })

  it('mantém BASIC na unidade da sessão sem oferecer seleção', async () => {
    apiScenario.session = basicSession
    renderAgenda()

    expect(await screen.findByTestId('weekly-appointments')).toBeVisible()
    expect(screen.queryByTestId('agenda-unit-trigger')).not.toBeInTheDocument()
    expect(screen.getByTestId('weekly-appointments')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Unidade Centro'),
    )
    await waitFor(() =>
      expect(
        apiScenario.appointmentQueries[
          apiScenario.appointmentQueries.length - 1
        ]?.get('unitId'),
      ).toBe('unit-a'),
    )
  })

  it('reinicia a escolha quando a identidade da sessão muda', async () => {
    const user = userEvent.setup()
    const { store } = renderAgenda()
    await chooseSecondUnit(user)
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, id: 'other-admin' },
    }
    store.dispatch(baseApi.util.invalidateTags(['Session']))

    await waitFor(() =>
      expect(screen.getByTestId('agenda-unit-trigger')).toHaveTextContent(
        'Unidade Centro',
      ),
    )
    expect(screen.getByTestId('weekly-appointments')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Unidade Centro'),
    )
  })
})
