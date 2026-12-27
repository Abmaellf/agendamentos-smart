import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AppLayout } from '@/_layout/app'
import { useAgendaUnit } from '@/_layout/agenda-unit-context'
import { COMPACT_VIEWPORT_QUERY } from '@/_layout/use-compact-viewport'
import { baseApi } from '@/lib/base-api'
import { basicSession, units } from '@/test/builders/appointment'
import { patientListItems } from '@/test/builders/patient'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'

import { AppointmentsPage } from '../pages/appointments-page'

const unitB = { ...units[0], id: 'unit-b', name: 'Unidade Parque' }
const packageItem = {
  id: 'package-unit-a', unitId: 'unit-a', unitName: 'Unidade Centro',
  serviceId: 'service-pilates', serviceName: 'Pilates', name: 'Pilates Centro',
  description: null, totalSessions: 4, totalPrice: '500.00',
  weekDays: ['MONDAY', 'WEDNESDAY'], weeklyFrequency: 2, active: true,
  allowWeekDayEdit: false,
}

function UnitHarness() {
  const { selectUnit } = useAgendaUnit()
  return <button onClick={() => selectUnit('unit-b')}>Trocar unidade no teste</button>
}

function renderAgenda(withUnitHarness = false) {
  return renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/appointments" element={<>{withUnitHarness ? <UnitHarness /> : null}<AppointmentsPage /></>} />
      </Route>
    </Routes>,
  )
}

function setupPackageApi() {
  const previews: Record<string, unknown>[] = []
  const confirmations: Record<string, unknown>[] = []
  const headers: Array<{ fingerprint: string | null; idempotencyKey: string | null }> = []
  let failConfirm = false
  server.use(
    http.get('http://localhost:8080/api/service-packages', ({ request }) => {
      const unitId = new URL(request.url).searchParams.get('unitId')
      const items = [packageItem, { ...packageItem, id: 'package-unit-b', unitId: 'unit-b', name: 'Pilates Parque' }]
      return HttpResponse.json({ content: items.filter((item) => item.unitId === unitId) })
    }),
    http.post('http://localhost:8080/api/package-appointments/preview', async ({ request }) => {
      const body = await request.json() as Record<string, unknown>
      previews.push(body)
      return HttpResponse.json({
        packageId: body.packageId, patientId: body.patientId, unitId: body.unitId,
        totalPrice: '500.00', firstDate: '2026-08-17', lastDate: '2026-09-02',
        sessions: [{ sequence: 1, date: '2026-08-17', time: body.time, startsAt: '2026-08-17T17:00:00.000Z' }],
        fingerprint: 'fingerprint-cell',
      })
    }),
    http.post('http://localhost:8080/api/package-appointments/confirm', async ({ request }) => {
      const body = await request.json() as Record<string, unknown>
      confirmations.push(body)
      headers.push({ fingerprint: request.headers.get('X-Preview-Fingerprint'), idempotencyKey: request.headers.get('Idempotency-Key') })
      if (failConfirm) return HttpResponse.json({ code: 'APPOINTMENT_IN_THE_PAST' }, { status: 422 })
      return HttpResponse.json({ contractId: 'contract-cell', appointmentIds: ['appointment-cell'], preview: null })
    }),
  )
  return { previews, confirmations, headers, setFailConfirm: (value: boolean) => { failConfirm = value } }
}

async function selectOption(user: ReturnType<typeof userEvent.setup>, label: string, optionName: RegExp) {
  await user.click(await screen.findByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name: optionName }))
}

describe('agendamento por pacote pela célula da agenda', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-08-13T16:30:00.000Z'))
    apiScenario.catalogs.units = [...units, unitB]
    apiScenario.appointments = []
  })
  afterEach(() => vi.restoreAllMocks())

  it('abre pelo teclado apenas a célula livre futura, mantendo cartão e ação da hora', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    apiScenario.appointments = [{
      ...apiScenario.createdAppointment,
      id: 'appointment-occupied', startsAt: '2026-08-13T18:30:00.000Z',
    }]
    renderAgenda()

    const cell = await screen.findByTestId('appointment-cell-2026-08-13-13')
    expect(cell).toHaveAccessibleName(/quinta.*13 de agosto.*13:00.*unidade centro/i)
    expect(screen.queryByTestId('appointment-cell-2026-08-13-12')).not.toBeInTheDocument()
    expect(screen.queryByTestId('appointment-cell-2026-08-13-14')).not.toBeInTheDocument()
    expect(screen.queryByTestId('appointment-cell-2026-08-13-15')).not.toBeInTheDocument()
    fireEvent.click(screen.getByTestId('appointment-appointment-occupied'))
    expect(await screen.findByRole('dialog', { name: /detalhes do agendamento/i })).toBeVisible()
    await user.keyboard('{Escape}')
    await user.click(screen.getByTestId('start-current-hour-toggle'))
    expect(screen.getByTestId('start-current-hour-action')).toBeVisible()
    await user.keyboard('{Escape}')

    cell.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.getByLabelText('Data inicial')).toHaveValue('2026-08-13')
    expect(screen.getByRole('combobox', { name: 'Horário' })).toHaveTextContent('13:00')
    expect(screen.getByRole('combobox', { name: 'Unidade' })).toHaveTextContent('Unidade Centro')
  })

  it('exibe a affordance de hover e foco na célula livre futura', async () => {
    setupPackageApi()
    renderAgenda()

    const cell = await screen.findByTestId('appointment-cell-2026-08-13-13')
    const cellContainer = cell.parentElement as HTMLElement
    const hoverAction = within(cell).getByTestId('appointment-cell-hover-action')

    expect(cell).toHaveAttribute('data-hover-action-visible', 'false')
    expect(hoverAction).toHaveClass('opacity-0')

    fireEvent.mouseEnter(cellContainer)

    expect(cell).toHaveAttribute('data-hover-action-visible', 'true')
    expect(hoverAction).toHaveClass('opacity-100')

    fireEvent.mouseLeave(cellContainer)
    fireEvent.focus(cell)

    expect(cell).toHaveAttribute('data-hover-action-visible', 'true')
    expect(hoverAction).toHaveClass('opacity-100')
  })

  it('usa a unidade exibida após troca no ADMIN e mantém a unidade fixa no BASIC', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    const view = renderAgenda()
    await screen.findByTestId('appointment-cell-2026-08-13-13')

    await user.click(await screen.findByTestId('agenda-unit-trigger'))
    await user.click(screen.getByRole('menuitemradio', { name: 'Unidade Parque' }))
    const cell = await screen.findByTestId('appointment-cell-2026-08-13-13')
    expect(cell).toHaveAccessibleName(/unidade parque/i)
    await user.click(cell)
    expect(await screen.findByRole('combobox', { name: 'Unidade' })).toHaveTextContent('Unidade Parque')
    await user.keyboard('{Escape}')
    expect(screen.getByTestId('weekly-appointments')).toHaveAccessibleName(/unidade parque/i)

    view.unmount()
    apiScenario.session = basicSession
    apiScenario.catalogs.units = [...units]
    renderAgenda()
    await user.click(await screen.findByTestId('appointment-cell-2026-08-13-13'))
    const basicUnit = await screen.findByRole('combobox', { name: 'Unidade' })
    expect(basicUnit).toHaveTextContent('Unidade Centro')
    expect(basicUnit).toBeDisabled()
  })

  it('mostra a célula no modo diário compacto e abre por toque', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === COMPACT_VIEWPORT_QUERY,
      media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }))
    renderAgenda()
    expect(await screen.findByTestId('weekly-appointments')).toHaveAttribute('data-agenda-mode', 'day')
    const cell = await screen.findByTestId('appointment-cell-2026-08-13-13')
    await user.click(cell)
    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.getByLabelText('Data inicial')).toHaveValue('2026-08-13')
  })

  it('retira células antigas durante uma consulta atrasada de outra unidade', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    let newUnitQueryStarted = false
    server.use(
      http.get('http://localhost:8080/api/appointments', async ({ request }) => {
        const unitId = new URL(request.url).searchParams.get('unitId')
        apiScenario.appointmentQueries.push(new URL(request.url).searchParams)
        if (unitId === 'unit-b') {
          newUnitQueryStarted = true
          await delay(120)
        }
        return HttpResponse.json({ content: [] })
      }),
    )
    renderAgenda()
    await screen.findByTestId('appointment-cell-2026-08-13-13')
    await user.click(await screen.findByTestId('agenda-unit-trigger'))
    await user.click(screen.getByRole('menuitemradio', { name: 'Unidade Parque' }))
    await waitFor(() => expect(newUnitQueryStarted).toBe(true))
    expect(screen.queryByTestId('appointment-cell-2026-08-13-13')).not.toBeInTheDocument()
    expect(await screen.findByTestId('appointment-cell-2026-08-13-13')).toHaveAccessibleName(/unidade parque/i)
  })

  it('fecha o modal da célula e descarta seu contexto quando a unidade da agenda muda', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    renderAgenda(true)
    await user.click(await screen.findByTestId('appointment-cell-2026-08-13-13'))
    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Trocar unidade no teste', hidden: true }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /agendamento de pacotes/i })).not.toBeInTheDocument())
    await user.click(await screen.findByTestId('appointment-cell-2026-08-13-13'))
    expect(await screen.findByRole('combobox', { name: 'Unidade' })).toHaveTextContent('Unidade Parque')
  })

  it('fecha o modal da célula quando a identidade da sessão muda', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    const { store } = renderAgenda()
    await user.click(await screen.findByTestId('appointment-cell-2026-08-13-13'))
    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    apiScenario.session = basicSession
    store.dispatch(baseApi.util.invalidateTags(['Session']))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /agendamento de pacotes/i })).not.toBeInTheDocument())
    expect(await screen.findByTestId('appointment-cell-2026-08-13-13')).toBeVisible()
  })

  it('envia valores editados, recupera da falha e atualiza a agenda após confirmar', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.patients.push({
      ...patientListItems[0], id: 'patient-unit-b', name: 'Paciente Parque', unitIds: ['unit-b'],
    })
    const api = setupPackageApi()
    renderAgenda()
    await user.click(await screen.findByTestId('appointment-cell-2026-08-13-14'))
    await selectOption(user, 'Unidade', /unidade parque/i)
    await selectOption(user, 'Paciente', /paciente parque/i)
    await selectOption(user, 'Pacote', /pilates parque/i)
    fireEvent.change(screen.getByLabelText('Data inicial'), { target: { value: '2026-08-14' } })
    await selectOption(user, 'Horário', /^16:00$/)
    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    await screen.findByTestId('package-preview')
    expect(api.previews[0]).toMatchObject({ unitId: 'unit-b', patientId: 'patient-unit-b', packageId: 'package-unit-b', startDate: '2026-08-14', time: '16:00', effectiveWeekDays: ['MONDAY', 'WEDNESDAY'] })

    api.setFailConfirm(true)
    await user.click(screen.getByRole('button', { name: /confirmar agendamentos/i }))
    await waitFor(() => expect(api.confirmations).toHaveLength(1))
    expect(within(screen.getByRole('dialog', { name: /agendamento de pacotes/i })).getByText('O horário informado já passou. Escolha uma data e hora futuras.')).toBeVisible()
    expect(screen.getByTestId('package-preview')).toBeVisible()
    api.setFailConfirm(false)
    const queryCount = apiScenario.appointmentQueries.length
    await user.click(screen.getByRole('button', { name: /confirmar agendamentos/i }))
    await waitFor(() => expect(api.confirmations).toHaveLength(2))
    await waitFor(() => expect(apiScenario.appointmentQueries.length).toBeGreaterThan(queryCount))
    expect(api.confirmations[1]).toMatchObject(api.previews[0])
    expect(api.headers[1]?.fingerprint).toBe('fingerprint-cell')
    expect(api.headers[1]?.idempotencyKey).toMatch(/.+/)
    expect(screen.getByTestId('weekly-appointments')).toHaveAccessibleName(/unidade centro/i)
  })
})
