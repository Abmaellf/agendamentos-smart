import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { Router } from '@/Router'
import { basicSession } from '@/test/builders/appointment'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'

const importEndpoint =
  'http://localhost:8080/api/imports/patients-appointments'

function renderImportPage() {
  return renderWithProviders(<Router />, {
    route: '/imports/patients-appointments',
  })
}

function xlsxFile() {
  return new File(['xlsx-content'], 'agenda.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

describe('PatientAppointmentImportPage', () => {
  it('oferece ao ADMIN o destino e os defaults seguros da importação', async () => {
    renderImportPage()

    expect(
      await screen.findByRole('heading', {
        name: 'Importar pacientes e agendamentos',
      }),
    ).toBeVisible()
    expect(screen.getByLabelText('Arquivo XLSX')).toHaveAttribute(
      'accept',
      expect.stringContaining('.xlsx'),
    )

    const unit = await screen.findByRole('combobox', { name: 'Unidade' })
    await waitFor(() => expect(unit).toHaveValue('unit-a'))
    expect(
      screen.getByRole('combobox', { name: 'Serviço (opcional)' }),
    ).toHaveValue('')

    const defaults = screen.getByRole('region', { name: 'Defaults previstos' })
    expect(defaults).toHaveTextContent('ZENFISIO')
    expect(defaults).toHaveTextContent('Unidade Centro')
    expect(defaults).toHaveTextContent('Atendimento importado')
    expect(defaults).toHaveTextContent('55 min')
    expect(defaults).toHaveTextContent(/R\$\s*0,00/)
    expect(defaults).toHaveTextContent('10')
  })

  it('não oferece controles de envio ao perfil BASIC', async () => {
    apiScenario.session = basicSession

    renderImportPage()

    expect(await screen.findByText('Acesso administrativo')).toBeVisible()
    expect(screen.getByText(/somente administradores/i)).toBeVisible()
    expect(screen.queryByLabelText('Arquivo XLSX')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Importar arquivo' }),
    ).not.toBeInTheDocument()
  })

  it('rejeita extensão incompatível e arquivo acima de 10 MB no cliente', async () => {
    renderImportPage()

    const input = await screen.findByLabelText('Arquivo XLSX')
    fireEvent.change(input, {
      target: { files: [new File(['conteúdo'], 'agenda.csv')] },
    })
    expect(
      screen.getByRole('alert', { name: '' }),
    ).toHaveTextContent(/extensão \.xlsx/i)

    const oversized = xlsxFile()
    Object.defineProperty(oversized, 'size', {
      configurable: true,
      value: 10 * 1024 * 1024 + 1,
    })
    fireEvent.change(input, { target: { files: [oversized] } })

    expect(screen.getByRole('alert', { name: '' })).toHaveTextContent(
      /no máximo 10 MB/i,
    )
    expect(
      screen.getByRole('button', { name: 'Importar arquivo' }),
    ).toBeDisabled()
  })

  it('envia o multipart e apresenta contadores e problemas do resultado parcial', async () => {
    const requests: FormData[] = []
    server.use(
      http.post(importEndpoint, async ({ request }) => {
        requests.push(await request.formData())
        return HttpResponse.json({
          fileName: 'agenda.xlsx',
          sourceSystem: 'ZENFISIO',
          rowsSeen: 4,
          patients: { created: 2, reused: 1 },
          appointments: { created: 2, reused: 0 },
          skipped: 2,
          defaults: {
            unitId: 'unit-a',
            serviceId: 'service-imported',
            serviceCreated: true,
            durationMinutes: 55,
            price: 0,
            capacity: 10,
          },
          warnings: [
            {
              row: 2,
              code: 'IMPORT_DURATION_DEFAULTED',
              message: 'Duração padrão aplicada.',
            },
          ],
          errors: [
            {
              row: 4,
              code: 'PATIENT_AMBIGUOUS',
              message: 'Paciente ambíguo.',
            },
          ],
        })
      }),
    )
    const user = userEvent.setup()
    renderImportPage()

    await user.upload(await screen.findByLabelText('Arquivo XLSX'), xlsxFile())
    const submit = screen.getByRole('button', { name: 'Importar arquivo' })
    await waitFor(() => expect(submit).toBeEnabled())
    await user.click(submit)

    const summary = await screen.findByRole('region', {
      name: 'Resumo da importação',
    })
    expect(
      within(summary).getByRole('heading', {
        name: 'Importação concluída parcialmente',
      }),
    ).toBeVisible()
    expect(summary).toHaveTextContent('4 linha(s) analisada(s)')
    expect(summary).toHaveTextContent('Pacientes criados2')
    expect(summary).toHaveTextContent('Pacientes reutilizados1')
    expect(summary).toHaveTextContent('Agendamentos criados2')
    expect(summary).toHaveTextContent('Linhas ignoradas2')

    const warnings = within(summary).getByRole('region', { name: 'Avisos' })
    expect(warnings).toHaveTextContent('IMPORT_DURATION_DEFAULTED')
    expect(warnings).toHaveTextContent('Duração padrão aplicada.')
    const errors = within(summary).getByRole('region', {
      name: 'Erros por linha',
    })
    expect(errors).toHaveTextContent('PATIENT_AMBIGUOUS')
    expect(errors).toHaveTextContent('Paciente ambíguo.')
    expect(
      within(summary).getByRole('button', {
        name: 'Iniciar nova importação',
      }),
    ).toBeVisible()

    expect(requests).toHaveLength(1)
    expect(requests[0]?.get('unitId')).toBe('unit-a')
    expect(requests[0]?.get('sourceSystem')).toBe('ZENFISIO')
    expect(requests[0]?.has('serviceId')).toBe(false)
    expect(requests[0]?.has('file')).toBe(true)
  })
})
