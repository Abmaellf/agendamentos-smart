import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PackageAppointmentDialog } from '../components/package-appointment-dialog'
import { adminSession, basicSession } from '@/test/builders/appointment'
import { patientListItems } from '@/test/builders/patient'
import { apiScenario, server } from '@/test/server'
import { renderWithProviders } from '@/test/render'

const packageForUnitA = {
  id: 'package-unit-a',
  unitId: 'unit-a',
  unitName: 'Unidade Centro',
  serviceId: 'service-pilates',
  serviceName: 'Pilates',
  name: 'Pilates Centro',
  description: null,
  totalSessions: 4,
  totalPrice: '500.00',
  weekDays: ['MONDAY', 'WEDNESDAY'],
  weeklyFrequency: 2,
  active: true,
}

const packageForUnitB = {
  ...packageForUnitA,
  id: 'package-unit-b',
  unitId: 'unit-b',
  unitName: 'Unidade Parque',
  name: 'Pilates Parque',
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole('button', { name: /agendamento de pacotes/i }),
  )
  await screen.findByRole('dialog', { name: /agendamento de pacotes/i })
}

async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  value: string,
) {
  const combobox = await screen.findByRole('combobox', { name: label })

  if (combobox instanceof HTMLSelectElement) {
    await user.selectOptions(combobox, value)
    return
  }

  const optionLabels: Record<string, RegExp> = {
    'unit-a': /unidade centro/i,
    'unit-b': /unidade parque/i,
    'patient-a': /ana paciente/i,
    'patient-unit-b': /paciente parque/i,
    'package-unit-a': /pilates centro/i,
    'package-unit-b': /pilates parque/i,
  }

  await user.click(combobox)
  await user.click(
    await screen.findByRole('option', {
      name: optionLabels[value] ?? new RegExp(value, 'i'),
    }),
  )
}

async function chooseTime(
  user: ReturnType<typeof userEvent.setup>,
  value: string,
) {
  await user.click(await screen.findByRole('combobox', { name: 'Horário' }))
  await user.click(
    await screen.findByRole('option', { name: new RegExp(`^${value}$`) }),
  )
}

function setupPackageApi() {
  const packageQueries: URLSearchParams[] = []
  const previewRequests: Record<string, unknown>[] = []
  const confirmationRequests: Record<string, unknown>[] = []
  const confirmationHeaders: Array<{
    idempotencyKey: string | null
    fingerprint: string | null
  }> = []

  server.use(
    http.get('http://localhost:8080/api/service-packages', ({ request }) => {
      const params = new URL(request.url).searchParams
      packageQueries.push(params)
      const unitId = params.get('unitId')
      const packages = [packageForUnitA, packageForUnitB].filter(
        (item) => !unitId || item.unitId === unitId,
      )
      return HttpResponse.json({ content: packages })
    }),
    http.post(
      'http://localhost:8080/api/package-appointments/preview',
      async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        previewRequests.push(body)
        return HttpResponse.json({
          packageId: body.packageId,
          patientId: body.patientId,
          unitId: body.unitId,
          totalPrice: '500.00',
          firstDate: '2026-08-24',
          lastDate: '2026-09-02',
          sessions: [
            {
              sequence: 1,
              date: '2026-08-24',
              time: body.time,
              startsAt: '2026-08-24T12:30:00.000Z',
            },
          ],
          fingerprint: 'preview-fingerprint',
        })
      },
    ),
    http.post(
      'http://localhost:8080/api/package-appointments/confirm',
      async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        confirmationRequests.push(body)
        confirmationHeaders.push({
          idempotencyKey: request.headers.get('Idempotency-Key'),
          fingerprint: request.headers.get('X-Preview-Fingerprint'),
        })
        return HttpResponse.json({
          contractId: 'contract-1',
          appointmentIds: ['appointment-package-1'],
          preview: null,
        })
      },
    ),
  )

  return {
    packageQueries,
    previewRequests,
    confirmationRequests,
    confirmationHeaders,
  }
}

describe('diálogo de agendamento por pacote', () => {
  afterEach(() => vi.useRealTimers())

  it('apresenta o formulário orientado e a ação primária da referência', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)

    expect(screen.getByTestId('package-appointment-form')).toBeVisible()
    expect(screen.getByText('Dias efetivos')).toBeVisible()
    expect(
      screen.getByRole('button', { name: /gerar prévia/i }),
    ).toHaveClass('w-full')
    expect(
      screen.getByRole('button', { name: /gerar prévia/i }),
    ).toBeDisabled()
  })

  it('permite ao ADMIN escolher a unidade antes de consultar pacientes', async () => {
    const user = userEvent.setup()
    const { packageQueries } = setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)

    expect(screen.getByRole('combobox', { name: 'Paciente' })).toBeDisabled()
    expect(apiScenario.appointmentPatientQueries).toHaveLength(0)

    await selectOption(user, 'Unidade', 'unit-a')

    await waitFor(() =>
      expect(
        apiScenario.appointmentPatientQueries[
          apiScenario.appointmentPatientQueries.length - 1
        ]?.get('unitId'),
      ).toBe('unit-a'),
    )
    await waitFor(() =>
      expect(packageQueries[packageQueries.length - 1]?.get('unitId')).toBe(
        'unit-a',
      ),
    )
    expect(screen.getByRole('combobox', { name: 'Paciente' })).toBeEnabled()
  })

  it('fixa a unidade da sessão e não permite troca para BASIC', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={basicSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)

    const unit = await screen.findByRole('combobox', { name: 'Unidade' })
    await waitFor(() => expect(unit).toHaveTextContent('Unidade Centro'))
    expect(unit).toBeDisabled()
    await waitFor(() =>
      expect(
        apiScenario.appointmentPatientQueries[
          apiScenario.appointmentPatientQueries.length - 1
        ]?.get('unitId'),
      ).toBe('unit-a'),
    )
  })

  it('limpa paciente e prévia quando ADMIN troca a unidade', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units.push({
      id: 'unit-b',
      name: 'Unidade Parque',
      tenantId: 'tenant-a',
      timeZone: 'America/Cuiaba',
    })
    apiScenario.catalogs.patients.push({
      ...patientListItems[0],
      id: 'patient-unit-b',
      name: 'Paciente Parque',
      unitIds: ['unit-b'],
    })
    setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)
    await selectOption(user, 'Unidade', 'unit-a')
    await selectOption(user, 'Paciente', 'patient-a')
    await selectOption(user, 'Pacote', 'package-unit-a')
    await chooseTime(user, '08:00')
    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    expect(await screen.findByRole('button', { name: /confirmar agendamentos/i })).toBeVisible()

    await selectOption(user, 'Unidade', 'unit-b')

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Paciente' })).toHaveTextContent(
        'Selecione o paciente',
      ),
    )
    expect(screen.getByRole('combobox', { name: 'Pacote' })).toHaveTextContent(
      'Selecione o pacote',
    )
    expect(
      screen.queryByRole('button', { name: /confirmar agendamentos/i }),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(
        apiScenario.appointmentPatientQueries[
          apiScenario.appointmentPatientQueries.length - 1
        ]?.get('unitId'),
      ).toBe('unit-b'),
    )
  })

  it('envia a unidade efetiva na prévia e na confirmação', async () => {
    const user = userEvent.setup()
    const {
      previewRequests,
      confirmationRequests,
      confirmationHeaders,
    } = setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)
    await selectOption(user, 'Unidade', 'unit-a')
    await selectOption(user, 'Paciente', 'patient-a')
    await selectOption(user, 'Pacote', 'package-unit-a')
    await chooseTime(user, '08:00')
    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    await screen.findByRole('button', { name: /confirmar agendamentos/i })

    expect(previewRequests[0]).toMatchObject({
      unitId: 'unit-a',
      patientId: 'patient-a',
      packageId: 'package-unit-a',
    })

    await user.click(
      screen.getByRole('button', { name: /confirmar agendamentos/i }),
    )

    await waitFor(() => expect(confirmationRequests).toHaveLength(1))
    expect(confirmationRequests[0]).toMatchObject({
      unitId: 'unit-a',
      patientId: 'patient-a',
      packageId: 'package-unit-a',
    })
    expect(confirmationHeaders[0]?.idempotencyKey).toMatch(/.+/)
    expect(confirmationHeaders[0]?.fingerprint).toBe('preview-fingerprint')
  })

  it('destaca o horário escolhido e invalida a prévia quando ele muda', async () => {
    const user = userEvent.setup()
    const { previewRequests } = setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)
    await selectOption(user, 'Unidade', 'unit-a')
    await selectOption(user, 'Paciente', 'patient-a')
    await selectOption(user, 'Pacote', 'package-unit-a')
    await chooseTime(user, '08:00')

    const time = screen.getByRole('combobox', { name: 'Horário' })
    expect(time).toHaveTextContent('08:00')

    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    await screen.findByTestId('package-preview')

    await chooseTime(user, '09:00')

    expect(time).toHaveTextContent('09:00')
    expect(screen.queryByTestId('package-preview')).not.toBeInTheDocument()
    expect(previewRequests).toHaveLength(1)
  })

  it('oferece somente horários de hora inteira entre 07:00 e 20:00', async () => {
    const user = userEvent.setup()
    setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)
    await selectOption(user, 'Unidade', 'unit-a')
    await selectOption(user, 'Paciente', 'patient-a')
    await selectOption(user, 'Pacote', 'package-unit-a')
    await user.click(await screen.findByRole('combobox', { name: 'Horário' }))

    const options = screen.getByTestId('package-time-options')
    expect(options.querySelectorAll('[role="option"]')).toHaveLength(14)
    expect(within(options).getByRole('option', { name: '07:00' })).toBeVisible()
    expect(within(options).getByRole('option', { name: '20:00' })).toBeVisible()
    expect(
      within(options).queryByRole('option', { name: '07:30' }),
    ).not.toBeInTheDocument()
    expect(
      within(options).queryByRole('option', { name: '08:30' }),
    ).not.toBeInTheDocument()
  })

  it('bloqueia a confirmação quando a unidade não possui pacientes', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.patients = []
    setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-20" />,
    )

    await openDialog(user)
    await selectOption(user, 'Unidade', 'unit-a')

    expect(
      await screen.findByText(/nenhum paciente disponível para esta unidade/i),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: /gerar prévia/i }),
    ).toBeDisabled()
  })

  it('usa os valores de duas células consecutivas e preserva a abertura independente do topbar', async () => {
    vi.setSystemTime(new Date('2026-08-13T16:30:00.000Z'))
    const user = userEvent.setup()
    setupPackageApi()

    function CellHarness() {
      const [slot, setSlot] = useState<{ date: string; time: string; unitId: string } | null>(null)
      return (
        <>
          <button onClick={() => setSlot({ date: '2026-08-13', time: '14:00', unitId: 'unit-a' })}>Primeira célula</button>
          <button onClick={() => setSlot({ date: '2026-08-14', time: '09:00', unitId: 'unit-a' })}>Segunda célula</button>
          <PackageAppointmentDialog session={adminSession} defaultDate="2026-08-13" />
          {slot ? (
            <PackageAppointmentDialog
              session={adminSession}
              open
              onOpenChange={(open) => { if (!open) setSlot(null) }}
              initialSlot={slot}
            />
          ) : null}
        </>
      )
    }

    renderWithProviders(<CellHarness />)
    await user.click(screen.getByRole('button', { name: 'Primeira célula' }))
    expect(await screen.findByRole('combobox', { name: 'Unidade' })).toHaveTextContent('Unidade Centro')
    expect(screen.getByLabelText('Data inicial')).toHaveValue('2026-08-13')
    expect(screen.getByRole('combobox', { name: 'Horário' })).toHaveTextContent('14:00')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Segunda célula' }))
    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.getByLabelText('Data inicial')).toHaveValue('2026-08-14')
    expect(screen.getByRole('combobox', { name: 'Horário' })).toHaveTextContent('09:00')

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: /agendamento de pacotes/i }))
    expect(await screen.findByRole('dialog', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Horário' })).toHaveTextContent('Selecione o horário')
  })

  it('permite editar unidade, data e hora e envia a data inicial mesmo quando a primeira sessão é posterior', async () => {
    vi.setSystemTime(new Date('2026-08-13T16:30:00.000Z'))
    const user = userEvent.setup()
    apiScenario.catalogs.units.push({ id: 'unit-b', name: 'Unidade Parque', tenantId: 'tenant-a', timeZone: 'America/Cuiaba' })
    apiScenario.catalogs.patients.push({ ...patientListItems[0], id: 'patient-unit-b', name: 'Paciente Parque', unitIds: ['unit-b'] })
    const { previewRequests, confirmationRequests } = setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog
        session={adminSession}
        open
        initialSlot={{ date: '2026-08-13', time: '14:00', unitId: 'unit-a' }}
      />,
    )

    await selectOption(user, 'Unidade', 'unit-b')
    await selectOption(user, 'Paciente', 'patient-unit-b')
    await selectOption(user, 'Pacote', 'package-unit-b')
    fireEvent.change(screen.getByLabelText('Data inicial'), { target: { value: '2026-08-14' } })
    await chooseTime(user, '09:00')
    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    await screen.findByTestId('package-preview')
    expect(previewRequests[0]).toMatchObject({ unitId: 'unit-b', patientId: 'patient-unit-b', packageId: 'package-unit-b', startDate: '2026-08-14', time: '09:00', effectiveWeekDays: ['MONDAY', 'WEDNESDAY'] })
    await user.click(screen.getByRole('button', { name: /confirmar agendamentos/i }))
    await waitFor(() => expect(confirmationRequests).toHaveLength(1))
  })

  it('bloqueia prévia e confirmação quando o horário editado passa e recupera após nova hora', async () => {
    vi.setSystemTime(new Date('2026-08-13T16:30:00.000Z'))
    const user = userEvent.setup()
    const { previewRequests, confirmationRequests } = setupPackageApi()
    renderWithProviders(
      <PackageAppointmentDialog
        session={adminSession}
        open
        initialSlot={{ date: '2026-08-13', time: '14:00', unitId: 'unit-a' }}
      />,
    )
    await selectOption(user, 'Paciente', 'patient-a')
    await selectOption(user, 'Pacote', 'package-unit-a')
    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    await screen.findByTestId('package-preview')

    vi.setSystemTime(new Date('2026-08-13T18:00:00.000Z'))
    await user.click(screen.getByRole('button', { name: /confirmar agendamentos/i }))
    expect(confirmationRequests).toHaveLength(0)
    await waitFor(() => expect(screen.getByRole('button', { name: /gerar prévia/i })).toBeDisabled())
    expect(screen.queryByTestId('package-preview')).not.toBeInTheDocument()
    expect(confirmationRequests).toHaveLength(0)
    expect(previewRequests).toHaveLength(1)

    await chooseTime(user, '16:00')
    await user.click(screen.getByRole('button', { name: /gerar prévia/i }))
    await waitFor(() => expect(previewRequests).toHaveLength(2))
  })
})
