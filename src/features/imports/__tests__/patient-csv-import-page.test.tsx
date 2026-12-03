import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { Router } from '@/Router'
import { basicSession } from '@/test/builders/appointment'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'

function renderPage() {
  return renderWithProviders(<Router />, { route: '/imports/patients' })
}

describe('PatientCsvImportPage', () => {
  it('envia CSV e mostra resumo parcial para ADMIN', async () => {
    const requests: FormData[] = []
    server.use(http.post('http://localhost:8080/api/imports/patients', async ({ request }) => {
      requests.push(await request.formData())
      return HttpResponse.json({ fileName: 'pacientes.csv', rowsSeen: 2,
        patients: { created: 1, reused: 0 }, skipped: 1,
        errors: [{ row: 3, code: 'IMPORT_DATE_INVALID', message: 'Data inválida.' }] })
    }))
    const user = userEvent.setup()
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Importar pacientes CSV' })).toBeVisible()
    await user.upload(screen.getByLabelText('Arquivo CSV'), new File(['Código;Nome;Data de cadastro'], 'pacientes.csv', { type: 'text/csv' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Importar pacientes' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Importar pacientes' }))
    expect(await screen.findByRole('region', { name: 'Resumo da importação' })).toHaveTextContent('1 criado(s)')
    expect(screen.getByText(/Linha 3: IMPORT_DATE_INVALID/)).toBeVisible()
    expect(requests).toHaveLength(1)
    expect(requests[0].get('unitId')).toBe('unit-a')
    expect(requests[0].get('file')).toHaveProperty('size', 9)
  })

  it('oculta o envio para BASIC', async () => {
    apiScenario.session = basicSession
    renderPage()
    expect(await screen.findByText('Acesso administrativo')).toBeVisible()
    expect(screen.queryByLabelText('Arquivo CSV')).not.toBeInTheDocument()
  })
})
