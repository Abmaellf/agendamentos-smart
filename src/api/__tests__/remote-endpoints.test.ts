import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { profileApi } from '@/api/get-profile'
import { patientApi } from '@/features/patients/api/patients'
import { signInApi } from '@/api/sign-in'
import { createTestStore } from '@/test/render'
import { apiScenario, server } from '@/test/server'

describe('endpoints remotos legados', () => {
  it('mantém o GET de perfil e a tag de perfil', async () => {
    server.use(
      http.get('http://localhost:8080/auth/me', () =>
        HttpResponse.json({
          id: 'user-a',
          login: 'ana@clinica.test',
          password: 'not-used',
          role: 'ADMIN',
          clinic: {
            id: 'clinic-a',
            code: 1,
            name: 'Clínica A',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          username: 'Ana Admin',
        }),
      ),
    )
    const store = createTestStore()

    await expect(
      store.dispatch(profileApi.endpoints.getProfile.initiate()).unwrap(),
    ).resolves.toMatchObject({ username: 'Ana Admin' })
  })

  it('mantém POST e payload de login', async () => {
    let body: unknown
    server.use(
      http.post('http://localhost:8080/auth/login', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          user: { id: 'user-a', login: 'ana@clinica.test', role: 'ADMIN' },
        })
      }),
    )
    const store = createTestStore()

    await expect(
      store
        .dispatch(
          signInApi.endpoints.signIn.initiate({
            login: 'ana@clinica.test',
            password: 'secret',
          }),
        )
        .unwrap(),
    ).resolves.toEqual({
      user: { id: 'user-a', login: 'ana@clinica.test', role: 'ADMIN' },
    })
    expect(body).toEqual({ login: 'ana@clinica.test', password: 'secret' })
  })

  it('mantém POST, payload e cabeçalho do cadastro de paciente', async () => {
    let body: unknown
    let contentType: string | null = null
    server.use(
      http.post('http://localhost:8080/patient/save', async ({ request }) => {
        body = await request.json()
        contentType = request.headers.get('content-type')
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const store = createTestStore()

    await expect(
      store
        .dispatch(
          patientApi.endpoints.registerPatient.initiate({
            name: 'Ana',
            unitIds: [],
          }),
        )
        .unwrap(),
    ).resolves.toEqual({})
    expect(body).toEqual({ name: 'Ana', unitIds: [] })
    expect(contentType).toContain('application/json')
  })

  it('envia filtros e consome detalhe, edição e situação do paciente', async () => {
    const store = createTestStore()

    await expect(
      store.dispatch(
        patientApi.endpoints.getPatientPage.initiate({
          page: 0,
          size: 5,
          name: 'Ana',
          unitId: 'unit-a',
          status: 'ATIVO',
        }),
      ).unwrap(),
    ).resolves.toMatchObject({ content: [{ id: 'patient-a' }] })

    const patientQuery =
      apiScenario.patientQueries[apiScenario.patientQueries.length - 1]
    expect(patientQuery?.get('page')).toBe('0')
    expect(patientQuery?.get('size')).toBe('5')
    expect(patientQuery?.get('name')).toBe('Ana')
    expect(patientQuery?.get('unitId')).toBe('unit-a')
    expect(patientQuery?.get('status')).toBe('ATIVO')

    await expect(
      store.dispatch(patientApi.endpoints.getPatient.initiate('patient-a')).unwrap(),
    ).resolves.toMatchObject({ id: 'patient-a', status: 'ATIVO' })

    await expect(
      store.dispatch(
        patientApi.endpoints.updatePatient.initiate({
          id: 'patient-a',
          data: { name: 'Ana Editada', unitIds: ['unit-a'] },
        }),
      ).unwrap(),
    ).resolves.toMatchObject({ id: 'patient-a', name: 'Ana Editada' })
    expect(
      apiScenario.patientUpdateRequests[
        apiScenario.patientUpdateRequests.length - 1
      ],
    ).toEqual({
      id: 'patient-a',
      payload: { name: 'Ana Editada', unitIds: ['unit-a'] },
    })

    await expect(
      store.dispatch(
        patientApi.endpoints.updatePatientStatus.initiate({
          id: 'patient-a',
          active: false,
        }),
      ).unwrap(),
    ).resolves.toMatchObject({ id: 'patient-a', status: 'INATIVO' })
    expect(
      apiScenario.patientStatusUpdateRequests[
        apiScenario.patientStatusUpdateRequests.length - 1
      ],
    ).toEqual({
      id: 'patient-a',
      active: false,
    })
  })
})
