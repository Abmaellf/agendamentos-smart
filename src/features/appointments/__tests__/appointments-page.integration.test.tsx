import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  backendAppointmentFixtures,
  createdAppointment,
} from '@/test/builders/appointment'
import { AppLayout } from '@/_layout/app'
import { renderWithProviders } from '@/test/render'
import { apiScenario } from '@/test/server'
import { Route, Routes } from 'react-router-dom'

import { AppointmentsPage } from '../pages/appointments-page'

function renderAppointmentsPage() {
  return renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/appointments" element={<AppointmentsPage />} />
      </Route>
    </Routes>,
  )
}

function setCompactViewport(matches = true) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    ({
      matches: query === '(max-width: 980px)' ? matches : false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList,
  )
}

async function chooseOption(
  user: UserEvent,
  label: RegExp,
  optionName: RegExp,
) {
  const combobox = await screen.findByRole('combobox', { name: label })
  if (combobox instanceof HTMLSelectElement) {
    const option = await screen.findByRole('option', { name: optionName })
    await user.selectOptions(combobox, (option as HTMLOptionElement).value)
    return
  }
  await user.click(combobox)
  await user.click(await screen.findByRole('option', { name: optionName }))
}

async function fillAndSubmitAppointment(
  user: UserEvent,
  patientName: RegExp = /ana paciente/i,
) {
  await user.click(screen.getByRole('button', { name: /novo agendamento/i }))
  await chooseOption(user, /^unidade/i, /unidade centro/i)
  await chooseOption(user, /^paciente/i, patientName)
  await chooseOption(user, /^serviço/i, /pilates/i)

  const date = screen.getByLabelText(/^data/i)
  await user.clear(date)
  await user.type(date, '2026-08-14')
  const time = screen.getByLabelText(/^horário/i)
  await user.clear(time)
  await user.type(time, '08:30')
  await user.click(screen.getByRole('button', { name: /criar agendamento/i }))
}

describe('integração da criação com a agenda semanal', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-08-13T12:00:00-04:00'))
    apiScenario.createdAppointment = {
      ...createdAppointment,
      startsAt: '2026-08-14T12:30:00.000Z',
    }
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('WB-16 refaz a consulta e apresenta uma única vez o agendamento criado', async () => {
    const user = userEvent.setup()
    renderAppointmentsPage()
    expect(
      await screen.findByText(/nenhum agendamento nesta semana/i),
    ).toBeVisible()

    await fillAndSubmitAppointment(user)

    expect(
      await screen.findByText(/agendamento criado com sucesso/i),
    ).toBeVisible()
    await waitFor(() =>
      expect(
        screen.getAllByTestId('appointment-appointment-created'),
      ).toHaveLength(1),
    )
    expect(screen.getByText('Ana')).toBeVisible()
    expect(screen.getByText('08:30')).toBeVisible()
    expect(screen.getByText('AGENDADO')).toBeVisible()
    expect(screen.getByText(/60 min/i)).toBeVisible()
    expect(screen.getByText(/R\$\s*150,00/i)).toBeVisible()
    expect(apiScenario.appointments).toHaveLength(1)
    await waitFor(() => expect(apiScenario.appointmentQueries).toHaveLength(2))
  })

  it('permite criar para outro paciente em um horário já ocupado quando a API aceita a vaga', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...createdAppointment,
        id: 'appointment-existing-group',
        startsAt: '2026-08-14T12:30:00.000Z',
      },
    ]
    apiScenario.createdAppointment = {
      ...createdAppointment,
      id: 'appointment-new-group',
      patient: { id: 'patient-b', name: 'Bia Paciente' },
      patientId: 'patient-b',
      startsAt: '2026-08-14T12:30:00.000Z',
    }
    renderAppointmentsPage()

    await screen.findByTestId('appointment-appointment-existing-group')
    await fillAndSubmitAppointment(user, /bia paciente/i)

    await waitFor(() => expect(apiScenario.createRequests).toHaveLength(1))
    expect(apiScenario.createRequests[0]).toMatchObject({
      patientId: 'patient-b',
    })
    expect(
      await screen.findByTestId('appointment-appointment-new-group'),
    ).toHaveAttribute('data-lane-count', '2')
    expect(screen.getByText('Ana')).toBeVisible()
    expect(screen.getByText('Bia')).toBeVisible()
  })

  it('WB-17 apresenta carregamento da agenda', () => {
    apiScenario.appointmentDelayMs = 1_000

    renderAppointmentsPage()

    expect(screen.getByText(/carregando agenda/i)).toBeVisible()
  })

  it('WB-17 apresenta erro e permite repetir a consulta', async () => {
    apiScenario.appointmentErrorStatus = 500
    const user = userEvent.setup()
    renderAppointmentsPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /não foi possível carregar a agenda/i,
    )
    apiScenario.appointmentErrorStatus = null
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))

    expect(
      await screen.findByText(/nenhum agendamento nesta semana/i),
    ).toBeVisible()
  })

  it('WB-17 apresenta estado vazio sem usar os fixtures antigos de CardDay', async () => {
    renderAppointmentsPage()

    expect(
      await screen.findByText(/nenhum agendamento nesta semana/i),
    ).toBeVisible()
    expect(screen.queryByText('Abmael')).not.toBeInTheDocument()
  })

  it('apresenta o cabeçalho e o menu central da referência visual', async () => {
    renderAppointmentsPage()

    expect(
      await screen.findByRole('heading', { name: 'Agendamentos' }),
    ).toBeVisible()
    expect(
      screen.getByText('Visualize e gerencie os atendimentos da semana.'),
    ).toBeVisible()

    const menu = screen.getByRole('group', {
      name: 'Visualização da agenda',
    })
    expect(menu).toBeVisible()

    const week = within(menu).getByRole('button', { name: 'Semana' })
    expect(week).toHaveAttribute('aria-pressed', 'true')
    expect(week).toHaveAttribute('data-state', 'active')
    expect(week).toHaveAttribute('data-view', 'week')
    expect(within(menu).getByRole('button', { name: 'Dia' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(within(menu).getByRole('button', { name: 'Lista' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('mantém a agenda semanal sem consulta nova ao interagir com modos futuros', async () => {
    const user = userEvent.setup()
    renderAppointmentsPage()

    expect(
      await screen.findByText(/nenhum agendamento nesta semana/i),
    ).toBeVisible()
    const queryCount = apiScenario.appointmentQueries.length
    const menu = screen.getByRole('group', {
      name: 'Visualização da agenda',
    })

    await user.click(within(menu).getByRole('button', { name: 'Dia' }))
    await user.click(within(menu).getByRole('button', { name: 'Lista' }))

    expect(apiScenario.appointmentQueries).toHaveLength(queryCount)
    expect(screen.getByText(/nenhum agendamento nesta semana/i)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('reorganiza o cabeçalho em viewport estreita', async () => {
    renderAppointmentsPage()

    await screen.findByRole('heading', { name: 'Agendamentos' })

    expect(screen.getByTestId('appointments-header')).toHaveClass(
      'max-[720px]:flex-col',
    )
    expect(screen.getByTestId('appointments-view-menu')).toHaveClass(
      'max-[720px]:w-full',
    )
  })

  it('renderiza somente o dia selecionado e simplifica os controles no mobile', async () => {
    setCompactViewport()
    apiScenario.appointments = [
      {
        ...createdAppointment,
        startsAt: '2026-08-13T14:00:00.000Z',
      },
      {
        ...createdAppointment,
        id: 'appointment-next-day',
        startsAt: '2026-08-14T14:00:00.000Z',
      },
    ]
    const user = userEvent.setup()
    renderAppointmentsPage()

    const dailyGrid = await screen.findByTestId('weekly-appointments')
    expect(dailyGrid).toHaveAttribute('data-agenda-mode', 'day')
    expect(dailyGrid).toHaveAttribute('aria-label', 'Agenda do dia')
    expect(within(dailyGrid).getAllByRole('columnheader')).toHaveLength(1)
    expect(
      within(dailyGrid).getByTestId('appointments-day-header-2026-08-13'),
    ).toBeVisible()
    expect(
      within(dailyGrid).queryByTestId('appointments-day-header-2026-08-14'),
    ).not.toBeInTheDocument()
    expect(within(dailyGrid).getAllByRole('region')).toHaveLength(1)
    expect(screen.queryByTestId('appointments-header-icon')).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Visualização da agenda' })).not.toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /novo agendamento/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.getByText('Visualize e gerencie os atendimentos do dia.')).toBeVisible()

    const timeRuler = within(dailyGrid).getByTestId(
      'weekly-appointments-time-ruler',
    )
    expect(timeRuler).toHaveAttribute('data-ruler-position', 'sticky')
    expect(timeRuler).toHaveAttribute('data-ruler-width', 'compact')
    expect(timeRuler).toHaveClass('sticky', 'left-0')
    expect(timeRuler).toHaveTextContent('07:00')
    expect(timeRuler).toHaveTextContent('20:00')

    await user.click(screen.getByRole('button', { name: 'Próximo dia' }))

    expect(
      await within(screen.getByTestId('weekly-appointments')).findByTestId(
        'appointments-day-header-2026-08-14',
      ),
    ).toBeVisible()
    expect(
      screen.queryByTestId('appointments-day-header-2026-08-13'),
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('appointment-appointment-next-day')).toBeVisible()
  })

  it('mantém a legenda de status recolhida e abre a lista informativa no mobile', async () => {
    setCompactViewport()
    const user = userEvent.setup()
    renderAppointmentsPage()

    const dailyGrid = await screen.findByTestId('weekly-appointments')
    const legend = within(dailyGrid).getByTestId('appointments-legend')
    const toggle = within(dailyGrid).getByTestId('appointments-status-toggle')
    const queryCount = apiScenario.appointmentQueries.length

    expect(legend).toHaveAttribute('data-legend-position', 'fixed')
    expect(legend).toHaveAttribute('data-legend-reserved-space', 'true')
    expect(legend).toHaveClass(
      'pointer-events-none',
      'fixed',
      'right-4',
      'bottom-4',
      'z-40',
    )
    expect(toggle).toHaveClass(
      'pointer-events-auto',
      'h-11',
      'rounded-full',
    )
    expect(
      within(dailyGrid).getByTestId('weekly-appointments-scroll'),
    ).toHaveClass('pb-24', 'max-[639px]:pb-24', 'sm:pb-24')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument()

    await user.click(toggle)

    const list = await screen.findByTestId('appointments-status-list')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(list.querySelectorAll('li')).toHaveLength(5)
    expect(list).toHaveTextContent('Aguardando atendimento')
    expect(list).toHaveTextContent('Em atendimento')
    expect(list).toHaveTextContent('Atendida')
    expect(list).toHaveTextContent('Cancelado')
    expect(list).toHaveTextContent('Falta')
    expect(list.querySelector('[data-statuses="AGENDADO, REAGENDADO"]')).toBeTruthy()
    expect(list.querySelector('[data-statuses="ATENDENDO"]')).toBeTruthy()
    expect(list.querySelector('[data-statuses="FINALIZADO"]')).toBeTruthy()
    expect(list.querySelector('[data-statuses="CANCELADO"]')).toBeTruthy()
    expect(list.querySelector('[data-statuses="FALTA"]')).toBeTruthy()
    expect(apiScenario.appointmentQueries).toHaveLength(queryCount)

    await user.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument(),
    )
    expect(toggle).toHaveFocus()

    await user.click(toggle)
    expect(await screen.findByTestId('appointments-status-list')).toBeVisible()
    await user.click(toggle)
    await waitFor(() =>
      expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument(),
    )

    await user.click(toggle)
    await user.click(screen.getByTestId('appointments-header'))
    await waitFor(() =>
      expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument(),
    )
  })

  it('refaz a consulta quando a navegação diária atravessa outra semana', async () => {
    setCompactViewport()
    const user = userEvent.setup()
    renderAppointmentsPage()

    await screen.findByTestId('weekly-appointments')
    const initialQueryCount = apiScenario.appointmentQueries.length

    for (let index = 0; index < 4; index += 1) {
      await user.click(screen.getByRole('button', { name: 'Próximo dia' }))
    }

    await waitFor(() =>
      expect(apiScenario.appointmentQueries.length).toBeGreaterThan(
        initialQueryCount,
      ),
    )
    expect(
      await screen.findByTestId('appointments-day-header-2026-08-17'),
    ).toBeVisible()
  })

  it('renderiza a matriz semanal com régua horária, cabeçalhos e o dia atual', async () => {
    apiScenario.appointments = [
      {
        ...createdAppointment,
        startsAt: '2026-08-13T14:00:00.000Z',
      },
      {
        ...createdAppointment,
        id: 'appointment-near-grid-end',
        startsAt: '2026-08-13T23:30:00.000Z',
        durationMinutes: 30,
      },
    ]
    renderAppointmentsPage()

    const weeklyGrid = await screen.findByTestId('weekly-appointments')
    const headers = within(weeklyGrid).getAllByRole('columnheader')

    expect(
      headers.map((header) => header.textContent?.replace(/\s+/g, ' ').trim()),
    ).toEqual([
      'Segunda10 de Agosto',
      'Terça11 de Agosto',
      'Quarta12 de Agosto',
      'Quinta13 de AgostoHoje',
      'Sexta14 de Agosto',
    ])
    expect(
      within(weeklyGrid).getByTestId('appointments-day-header-2026-08-13'),
    ).toHaveAttribute('data-selected', 'true')
    expect(
      within(weeklyGrid).getByTestId('appointments-day-header-2026-08-13'),
    ).toHaveAttribute('data-today', 'true')
    expect(
      within(weeklyGrid).getByTestId('appointments-day-header-2026-08-12'),
    ).toHaveAttribute('data-today', 'false')
    expect(
      within(weeklyGrid).getByTestId('weekly-appointments-time-ruler'),
    ).toHaveTextContent('07:00')
    expect(
      within(weeklyGrid).getByTestId('weekly-appointments-time-ruler'),
    ).toHaveTextContent('20:00')
    expect(
      within(weeklyGrid).getByTestId('appointment-appointment-near-grid-end'),
    ).toHaveAttribute('data-top-minutes', '750')
    expect(within(weeklyGrid).getAllByRole('region')).toHaveLength(5)
    expect(within(weeklyGrid).getAllByLabelText('Calendário')).toHaveLength(5)
  })

  it('mantém a indicação Hoje somente na data corrente ao navegar entre semanas', async () => {
    renderAppointmentsPage()

    const dateInput = await screen.findByLabelText(/selecionar data da agenda/i)
    const currentWeek = await screen.findByTestId('weekly-appointments')
    expect(
      within(currentWeek).getByTestId('appointments-day-header-2026-08-13'),
    ).toHaveAttribute('data-today', 'true')

    fireEvent.change(dateInput, { target: { value: '2026-08-05' } })

    const previousWeek = await screen.findByTestId('weekly-appointments')
    expect(
      within(previousWeek).getByTestId('appointments-day-header-2026-08-05'),
    ).toHaveAttribute('data-selected', 'true')
    expect(
      within(previousWeek).getAllByRole('columnheader').every(
        (header) => header.getAttribute('data-today') === 'false',
      ),
    ).toBe(true)
    expect(within(previousWeek).queryByText('Hoje')).not.toBeInTheDocument()

    fireEvent.change(dateInput, { target: { value: '2026-08-12' } })
    const currentWeekAgain = await screen.findByTestId('weekly-appointments')
    expect(
      within(currentWeekAgain).getByTestId(
        'appointments-day-header-2026-08-13',
      ),
    ).toHaveAttribute('data-today', 'true')
    expect(
      within(currentWeekAgain).getByTestId(
        'appointments-day-header-2026-08-12',
      ),
    ).toHaveAttribute('data-selected', 'true')
    expect(
      within(currentWeekAgain).getByTestId(
        'appointments-day-header-2026-08-12',
      ),
    ).toHaveAttribute('data-today', 'false')
  })

  it('mantém os divisores horizontais na coluna de hoje e nas demais colunas', async () => {
    renderAppointmentsPage()

    const weeklyGrid = await screen.findByTestId('weekly-appointments')
    const matrix = within(weeklyGrid).getByTestId('weekly-appointments-matrix')
    const lines = within(matrix).getByTestId('weekly-appointments-grid-lines')

    expect(
      lines.querySelectorAll('[data-testid^="weekly-grid-line-"]'),
    ).toHaveLength(13)
    expect(
      within(weeklyGrid).getByTestId('appointments-day-2026-08-13'),
    ).toHaveAttribute('data-today', 'true')
    expect(
      within(weeklyGrid).getByTestId('appointments-day-2026-08-12'),
    ).toHaveAttribute('data-today', 'false')
  })

  it('posiciona cards por duração e distribui sobreposições lateralmente', async () => {
    apiScenario.appointments = [
      {
        ...createdAppointment,
        id: 'appointment-first',
        patient: { ...createdAppointment.patient, name: 'Primeiro paciente' },
        startsAt: '2026-08-13T14:00:00.000Z',
        durationMinutes: 60,
      },
      {
        ...createdAppointment,
        id: 'appointment-second',
        patient: { ...createdAppointment.patient, name: 'Segundo paciente' },
        startsAt: '2026-08-13T14:30:00.000Z',
        durationMinutes: 60,
      },
      {
        ...createdAppointment,
        id: 'appointment-after-hours',
        patient: {
          ...createdAppointment.patient,
          name: 'Paciente fora da janela',
        },
        startsAt: '2026-08-13T21:30:00.000Z',
        durationMinutes: 120,
      },
    ]
    renderAppointmentsPage()

    const first = await screen.findByTestId('appointment-appointment-first')
    const second = screen.getByTestId('appointment-appointment-second')
    const afterHours = screen.getByTestId('appointment-appointment-after-hours')

    expect(first).toHaveAttribute('data-top-minutes', '180')
    expect(first).toHaveAttribute('data-height-minutes', '60')
    expect(first).toHaveAttribute('data-card-inset-px', '4')
    expect(first).toHaveStyle({ top: '196px', height: '56px' })
    expect(first).toHaveAttribute('data-lane', '0')
    expect(second).toHaveAttribute('data-lane', '1')
    expect(first).toHaveAttribute('data-lane-count', '2')
    expect(second).toHaveAttribute('data-lane-count', '2')
    expect(afterHours).toHaveAttribute('data-top-minutes', '630')
    expect(afterHours).toHaveAttribute('data-height-minutes', '120')
  })

  it('mantém a borda da célula visível para horários intermediários', async () => {
    apiScenario.appointments = [
      {
        ...createdAppointment,
        id: 'appointment-intermediate-time',
        startsAt: '2026-08-13T11:10:00.000Z',
        durationMinutes: 30,
      },
    ]
    renderAppointmentsPage()

    const weeklyGrid = await screen.findByTestId('weekly-appointments')
    const card = await screen.findByTestId(
      'appointment-appointment-intermediate-time',
    )
    const hourCell = within(weeklyGrid)
      .getByTestId('appointments-day-2026-08-13')
      .querySelector('[data-hour="7"]') as HTMLElement

    expect(card).toHaveAttribute('data-top-minutes', '10')
    expect(card).toHaveAttribute('data-card-inset-px', '4')
    expect(Number.parseFloat(card.style.top)).toBeGreaterThan(0)
    expect(Number.parseFloat(card.style.top)).toBeGreaterThan(
      Number.parseFloat(hourCell.style.top || '0'),
    )
    expect(
      Number.parseFloat(card.style.top) + Number.parseFloat(card.style.height),
    ).toBeLessThan(Number.parseFloat(hourCell.style.height))
  })

  it('quebra uma turma simultânea em linhas e exibe somente o primeiro nome', async () => {
    apiScenario.appointments = Array.from({ length: 5 }, (_, index) => ({
      ...createdAppointment,
      id: `appointment-group-${index + 1}`,
      patient: {
        id: `patient-group-${index + 1}`,
        name: `Paciente${index + 1} da turma`,
      },
      startsAt: '2026-08-13T11:00:00.000Z',
      durationMinutes: 60,
    }))
    renderAppointmentsPage()

    for (let index = 0; index < 5; index += 1) {
      const patientFullName = `Paciente${index + 1} da turma`
      const patientName = `Paciente${index + 1}`
      const card = await screen.findByTestId(
        `appointment-appointment-group-${index + 1}`,
      )

      expect(card).toHaveAttribute('data-lane', String(index))
      expect(card).toHaveAttribute('data-lane-count', '5')
      expect(card).toHaveAttribute('data-density', 'compact')
      expect(card).toHaveAttribute(
        'title',
        expect.stringContaining(patientFullName),
      )
      expect(card).toHaveAttribute(
        'aria-label',
        expect.stringContaining(patientFullName),
      )
      expect(within(card).getByText(patientName)).toBeVisible()
      expect(within(card).getByText('Pilates')).toBeVisible()
      expect(card).toHaveClass('overflow-hidden')
    }

    expect(
      screen.getByTestId('appointment-appointment-group-1'),
    ).toHaveAttribute('data-visual-row', '0')
    expect(
      screen.getByTestId('appointment-appointment-group-3'),
    ).toHaveAttribute('data-visual-column', '2')
    expect(
      screen.getByTestId('appointment-appointment-group-4'),
    ).toHaveAttribute('data-visual-row', '1')
    expect(
      screen.getByTestId('appointment-appointment-group-4'),
    ).toHaveAttribute('data-visual-column', '0')

    const timeRuler = screen.getByTestId('weekly-appointments-time-ruler')
    expect(timeRuler.querySelector('[data-hour="7"]')).toHaveAttribute(
      'data-row-height',
      '132',
    )
    expect(timeRuler.querySelector('[data-hour="8"]')).toHaveAttribute(
      'data-row-top',
      '132',
    )
  })

  it('destaca somente a célula de dia e hora sob o cursor', async () => {
    renderAppointmentsPage()

    const weeklyGrid = await screen.findByTestId('weekly-appointments')
    const mondayCell = weeklyGrid.querySelector(
      '[data-testid="appointments-day-2026-08-10"] [data-hour="7"]',
    ) as HTMLElement
    const tuesdayCell = weeklyGrid.querySelector(
      '[data-testid="appointments-day-2026-08-11"] [data-hour="7"]',
    ) as HTMLElement

    expect(
      within(weeklyGrid).queryByTestId('weekly-appointments-hover-border'),
    ).not.toBeInTheDocument()

    fireEvent.mouseEnter(mondayCell)

    const hoverBorder = within(weeklyGrid).getByTestId(
      'weekly-appointments-hover-border',
    )
    expect(mondayCell).toHaveAttribute('data-hovered', 'true')
    expect(mondayCell).toHaveClass('border-[#6F3CFF]')
    expect(mondayCell).toHaveClass('bg-[#dff7eb]/70')
    expect(hoverBorder).toHaveAttribute('data-hover-day', '2026-08-10')
    expect(hoverBorder).toHaveAttribute('data-hover-hour', '7')
    expect(hoverBorder).toHaveClass(
      'box-border',
      'border',
      'border-[#6F3CFF]',
      'z-[5]',
    )
    expect(tuesdayCell).toHaveAttribute('data-hovered', 'false')
    expect(tuesdayCell).toHaveClass('border-transparent')
    expect(tuesdayCell).toHaveClass('bg-[#dff7eb]/70')

    fireEvent.mouseLeave(mondayCell)

    expect(mondayCell).toHaveAttribute('data-hovered', 'false')
    expect(mondayCell).toHaveClass('border-transparent')
    expect(mondayCell).not.toHaveClass('bg-[#dff7eb]/70')
    expect(
      within(weeklyGrid).queryByTestId('weekly-appointments-hover-border'),
    ).not.toBeInTheDocument()
  })

  it('destaca a célula correspondente quando o cursor está sobre o card do paciente', async () => {
    apiScenario.appointments = [
      {
        ...createdAppointment,
        startsAt: '2026-08-13T11:00:00.000Z',
      },
    ]
    renderAppointmentsPage()

    const weeklyGrid = await screen.findByTestId('weekly-appointments')
    const card = await screen.findByTestId('appointment-appointment-created')
    const cardCell = weeklyGrid.querySelector(
      '[data-testid="appointments-day-2026-08-13"] [data-hour="7"]',
    ) as HTMLElement

    fireEvent.mouseEnter(card)

    const hoverBorder = within(weeklyGrid).getByTestId(
      'weekly-appointments-hover-border',
    )
    expect(cardCell).toHaveAttribute('data-hovered', 'true')
    expect(cardCell).toHaveClass('border-[#6F3CFF]')
    expect(cardCell).toHaveClass('bg-[#dff7eb]/70')
    expect(hoverBorder).toHaveAttribute('data-hover-day', '2026-08-13')
    expect(hoverBorder).toHaveAttribute('data-hover-hour', '7')
    expect(hoverBorder).toHaveClass('border', 'border-[#6F3CFF]', 'z-[5]')

    fireEvent.mouseLeave(card)

    expect(cardCell).toHaveAttribute('data-hovered', 'false')
    expect(cardCell).toHaveClass('border-transparent')
    expect(
      within(weeklyGrid).queryByTestId('weekly-appointments-hover-border'),
    ).not.toBeInTheDocument()
  })

  it('exibe a tarja compacta afixada e mantém a matriz rolável em telas estreitas', async () => {
    renderAppointmentsPage()

    const weeklyGrid = await screen.findByTestId('weekly-appointments')
    const legend = within(weeklyGrid).getByTestId('appointments-legend')

    expect(legend).toHaveTextContent('Aguardando atendimento')
    expect(legend).toHaveTextContent('Paciente agendado')
    expect(legend).toHaveTextContent('Em atendimento')
    expect(legend).toHaveTextContent('Atendimento em andamento')
    expect(legend).toHaveTextContent('Atendida')
    expect(legend).toHaveTextContent('Atendimento realizado')
    expect(legend).toHaveTextContent('Cancelado')
    expect(legend).toHaveTextContent('Agendamento cancelado')
    expect(legend).toHaveTextContent('Falta')
    expect(legend).toHaveTextContent('Paciente não compareceu')
    expect(legend.querySelectorAll('li')).toHaveLength(5)
    expect(legend).toHaveAttribute('data-legend-position', 'fixed')
    expect(legend).toHaveAttribute('data-legend-density', 'compact')
    expect(legend).toHaveAttribute('data-legend-reserved-space', 'true')
    expect(legend).toHaveClass('fixed', 'bottom-0', 'bg-white/95')
    expect(legend.className).toContain(
      'min-[981px]:left-[var(--app-sidebar-width)]',
    )
    expect(legend.querySelectorAll('li > span[aria-hidden="true"]')).toHaveLength(5)
    expect(
      legend.querySelectorAll('li > span[aria-hidden="true"].size-8'),
    ).toHaveLength(5)
    expect(
      within(weeklyGrid).getByTestId('weekly-appointments-scroll'),
    ).toHaveClass('overflow-x-auto', 'pb-20', 'sm:pb-32')
    expect(
      within(weeklyGrid).getByTestId('weekly-appointments-scroll'),
    ).toHaveClass('max-[639px]:pb-56')
    expect(
      within(weeklyGrid).getByTestId('weekly-appointments-scroll')
        .firstElementChild,
    ).toHaveClass('min-w-[70rem]')
  })

  it('WB-17 apresenta os dados retornados pela API no fuso da unidade', async () => {
    apiScenario.appointments = [
      {
        ...createdAppointment,
        startsAt: '2026-08-13T14:00:00.000Z',
      },
    ]
    renderAppointmentsPage()

    expect(await screen.findByText('Ana')).toBeVisible()
    expect(
      within(screen.getByTestId('weekly-appointments-time-ruler')).getByText(
        '10:00',
      ),
    ).toBeVisible()
    expect(apiScenario.appointmentQueries[0]?.get('unitId')).toBe('unit-a')
    expect(apiScenario.appointmentQueries[0]?.get('from')).toBeTruthy()
    expect(apiScenario.appointmentQueries[0]?.get('to')).toBeTruthy()
  })

  it('interpreta o envelope real e renderiza os três agendamentos da resposta', async () => {
    vi.setSystemTime(new Date('2026-11-09T12:00:00-04:00'))
    apiScenario.appointments = [...backendAppointmentFixtures]

    renderAppointmentsPage()

    expect(await screen.findAllByText('Ana')).toHaveLength(2)
    expect(screen.getByText('Carla')).toBeVisible()
    expect(screen.getAllByText('Turma de reabilitação')).toHaveLength(2)
    expect(screen.getByText('Pilates')).toBeVisible()
    expect(screen.getAllByText('R$ 150,00')).toHaveLength(3)
    expect(
      screen.getByTestId('appointment-50000000-0000-4000-8000-000000000001'),
    ).toHaveAttribute('data-status', 'AGENDADO')
    expect(apiScenario.appointmentQueries[0]?.get('unitId')).toBe('unit-a')
  })

  it('atualiza a semana por meio do seletor de data', async () => {
    renderAppointmentsPage()

    const dateInput = await screen.findByLabelText(/selecionar data da agenda/i)
    fireEvent.change(dateInput, { target: { value: '2026-08-19' } })

    expect(screen.getByText('19 de Agosto de 2026')).toBeVisible()
    const selectedDay = await screen.findByRole('region', {
      name: 'Quarta - 19',
    })
    expect(selectedDay).toBeVisible()
    expect(selectedDay).toHaveAttribute('data-selected', 'true')
  })

  it('navega entre semanas pelos botões do cabeçalho', async () => {
    const user = userEvent.setup()
    renderAppointmentsPage()

    expect(screen.getAllByLabelText(/selecionar data da agenda/i)).toHaveLength(
      1,
    )
    expect(
      await screen.findAllByRole('button', { name: /novo agendamento/i }),
    ).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: /semana anterior/i }))
    expect(screen.getByText('06 de Agosto de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: /próxima semana/i }))
    expect(screen.getByText('13 de Agosto de 2026')).toBeVisible()
  })

  it.each([
    ['AGENDADO', 'bg-appointment-yellow', 'text-black'],
    ['FALTA', 'bg-appointment-red', 'text-white'],
    ['REAGENDADO', 'bg-appointment-yellow', 'text-black'],
    ['CANCELADO', 'bg-appointment-graphite', 'text-white'],
    ['ATENDENDO', 'bg-appointment-blue', 'text-white'],
    ['FINALIZADO', 'bg-appointment-green', 'text-white'],
  ] as const)(
    'aplica o token visual e o contraste do status %s',
    async (status, colorToken, textToken) => {
      apiScenario.appointments = [
        {
          ...createdAppointment,
          id: `appointment-${status.toLowerCase()}`,
          startsAt: '2026-08-13T14:00:00.000Z',
          status,
        },
      ]

      renderAppointmentsPage()

      const card = await screen.findByTestId(
        `appointment-appointment-${status.toLowerCase()}`,
      )
      expect(card).toHaveAttribute('data-status', status)
      expect(card).toHaveClass(colorToken, textToken)
    },
  )

  it('mantém o nome completo acessível sem rolagem interna em conteúdo longo', async () => {
    const patientName = 'Paciente com nome completo para coluna estreita'
    const serviceName = 'Atendimento individual de reabilitação funcional'
    apiScenario.appointments = [
      {
        ...createdAppointment,
        patient: { ...createdAppointment.patient, name: patientName },
        service: { ...createdAppointment.service, name: serviceName },
        startsAt: '2026-08-13T14:00:00.000Z',
      },
    ]

    renderAppointmentsPage()

    const card = await screen.findByTestId('appointment-appointment-created')
    expect(within(card).getByText('Paciente')).toHaveClass('truncate')
    expect(within(card).getByText(serviceName)).toHaveClass('truncate')
    expect(within(card).getByText('AGENDADO')).toHaveClass('sr-only')
    expect(card).toHaveClass('overflow-hidden')
    expect(card).not.toHaveClass('overflow-auto')
    expect(card).toHaveAttribute(
      'aria-label',
      expect.stringContaining(patientName),
    )
    expect(card).toHaveAttribute('aria-label', expect.stringContaining('10:00'))
  })

  it('WB-18 disponibiliza e abre a criação para sessão operacional autenticada', async () => {
    const user = userEvent.setup()
    renderAppointmentsPage()

    const trigger = await screen.findByRole('button', {
      name: /novo agendamento/i,
    })
    expect(trigger).toBeEnabled()
    await user.click(trigger)

    expect(
      await screen.findByRole('dialog', { name: /novo agendamento/i }),
    ).toBeVisible()
  })
})
