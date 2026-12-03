# Implementação frontend da change `importar-listagem-pacientes-csv`

> Referência: checkout local de 03/12/2026, comparado ao commit-base `c03d7f1`. Os arquivos novos da change ainda não constam no commit-base; por isso, para eles, o estado **antes** é “arquivo inexistente”. As linhas citadas indicam o código atual sem numeração dentro dos blocos. Este documento registra o frontend; o processamento CSV e a persistência pertencem ao repositório irmão da API.

## 1. Escopo, fonte e resultado esperado

**Change:** `openspec/changes/importar-listagem-pacientes-csv/` (proposta em `proposal.md`, desenho em `design.md`, requisitos em `specs/patient-csv-import/spec.md` e tarefas em `tasks.md`). A capability é `patient-csv-import`.

A entrada é a listagem ZENFISIO em CSV UTF-8, com BOM opcional, separador `;` e cabeçalhos obrigatórios `Código`, `Nome` e `Data de cadastro`. O arquivo de referência tem 138 registros e 31 colunas; apenas esses três campos estão preenchidos. O frontend não extrai, exibe nem envia esses valores individualmente. Ele envia o arquivo completo e a unidade selecionada. O backend valida o formato, atribui a clínica a partir da sessão, associa o código externo à referência de paciente e devolve um resumo. Dados reais não foram importados como parte da implementação.

**Fora do escopo do frontend:** interpretar linhas CSV, determinar duplicidade, escolher a clínica, persistir pacientes, atribuir `created_at` a partir da data externa ou importar agendamentos. O fluxo XLSX em `/imports/patients-appointments` permanece separado.

### Fluxo de ponta a ponta

```text
/paciente
  → link “Importar CSV”
  → /imports/patients (AppLayout)
  → GET /auth/me e GET /api/units
  → arquivo .csv + unidade
  → POST /api/imports/patients (multipart/form-data)
  → normalização do resumo no adaptador RTK Query
  → invalidação da lista PatientCatalog/LIST
  → contadores e erros por linha na tela
```

O endpoint do backend é `POST /api/imports/patients`, com partes `file` e `unitId`. O frontend não envia `sourceSystem` nem `clinicId`; a origem é fixada como `ZENFISIO` e a clínica é resolvida no servidor. A autorização `ADMIN` precisa ser aplicada na API; a ocultação visual do formulário para `BASIC` apenas orienta a interface.

### Estrutura criada ou modificada

| Etapa | Caminho relativo à raiz do frontend | Situação | Linhas atuais |
| --- | --- | --- | --- |
| 2 | `src/features/imports/api/patient-csv-import.ts` | novo | 1–53 |
| 3 | `src/features/imports/pages/patient-csv-import-page.tsx` | novo | 1–75 |
| 4 | `src/Router.tsx` | atualizado | 3 e 37 |
| 5 | `src/features/patients/pages/patients-page.tsx` | atualizado | 4 e 173 |
| 6 | `src/features/imports/api/patient-csv-import.test.ts` | novo | 1–14 |
| 6 | `src/features/imports/__tests__/patient-csv-import-page.test.tsx` | novo | 1–42 |
| 7 | `src/features/imports/README.md` | atualizado | 83–87 |
| 7 | `src/features/patients/README.md` | atualizado | 81–83 |
| 7 | `docs/README.md` | atualizado | 18 |

## 2. Criar o adaptador HTTP e o tipo do resumo

**Criar:** `src/features/imports/api/patient-csv-import.ts`, linhas **1–53**. **Antes:** o arquivo não existia. O adaptador XLSX existente fica em `src/features/imports/api/imports.ts` e continua atendendo `/api/imports/patients-appointments`; ele não foi alterado nesta change.

**Código atual completo:**

```typescript
import { baseApi } from '@/lib/base-api'

export interface PatientCsvImportSummary {
  fileName: string
  rowsSeen: number
  patients: { created: number; reused: number }
  skipped: number
  errors: { row: number; code: string; message: string }[]
}

export function normalizePatientCsvImportSummary(value: unknown): PatientCsvImportSummary {
  if (!value || typeof value !== 'object') throw new Error('Resumo de importação inválido.')
  const result = value as Record<string, unknown>
  const patients = result.patients as Record<string, unknown> | undefined
  if (typeof result.fileName !== 'string' ||
      !Number.isInteger(result.rowsSeen) ||
      !patients || !Number.isInteger(patients.created) || !Number.isInteger(patients.reused) ||
      !Number.isInteger(result.skipped) || !Array.isArray(result.errors)) {
    throw new Error('Resumo de importação inválido.')
  }
  const errors = result.errors.map((issue) => {
    if (!issue || typeof issue !== 'object') throw new Error('Resumo de importação inválido.')
    const item = issue as Record<string, unknown>
    if (!Number.isInteger(item.row) || typeof item.code !== 'string' || typeof item.message !== 'string') {
      throw new Error('Resumo de importação inválido.')
    }
    return { row: item.row as number, code: item.code, message: item.message }
  })
  return {
    fileName: result.fileName,
    rowsSeen: result.rowsSeen as number,
    patients: { created: patients.created as number, reused: patients.reused as number },
    skipped: result.skipped as number,
    errors,
  }
}

export const patientCsvImportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    importPatientCsv: builder.mutation<PatientCsvImportSummary, { file: File; unitId: string }>({
      query: ({ file, unitId }) => {
        const data = new FormData()
        data.append('file', file, file.name)
        data.append('unitId', unitId)
        return { url: '/api/imports/patients', method: 'POST', data }
      },
      transformResponse: normalizePatientCsvImportSummary,
      invalidatesTags: [{ type: 'PatientCatalog', id: 'LIST' }],
    }),
  }),
})

export const { useImportPatientCsvMutation } = patientCsvImportsApi
```

**Como funciona, por trecho:**

1. **Linhas 3–9 — contrato `PatientCsvImportSummary`.** `fileName` identifica o arquivo recebido; `rowsSeen` indica quantas linhas de dados foram analisadas; `patients.created` e `patients.reused` separam novos cadastros de referências existentes; `skipped` conta linhas recusadas; cada item de `errors` traz número de linha, código estável e mensagem. Não há campo para nome, código externo, documento ou contato no modelo do resumo.
2. **Linhas 11–36 — normalização de resposta.** A função recebe `unknown` do transporte e exige objeto, nome do arquivo, inteiros em contadores e array de erros. Cada erro também precisa ter `row`, `code` e `message` nos tipos esperados. Se o envelope estiver incompleto, lança `Resumo de importação inválido.`. Ela constrói explicitamente um novo objeto com os campos aceitos. A verificação é estrutural: o código atual usa `Number.isInteger`, mas não verifica se os inteiros são negativos; também não verifica semanticamente os textos da API.
3. **Linhas 38–51 — mutação RTK Query.** `baseApi.injectEndpoints` adiciona `importPatientCsv`. `query` cria `FormData`, acrescenta `file` com o nome original e `unitId`, e devolve a configuração do `POST`. Não há `Content-Type` manual; o cliente HTTP deve definir o boundary do multipart. `transformResponse` usa a normalização anterior. `invalidatesTags` marca `PatientCatalog/LIST` como desatualizado para recarregar a listagem dependente desse tag.
4. **Linha 53 — hook.** `useImportPatientCsvMutation` é o ponto de entrada para a página. `baseApi` e `axiosBaseQuery` já existiam, respectivamente em `src/lib/base-api.ts` e `src/lib/axios-base-query.ts`; este último repassa `data` para `requestWithSession` e retorna `response.data` ou erro HTTP. A change não modificou esses arquivos.

**Exemplo sintético do request:**

```http
POST /api/imports/patients
Authorization: Bearer <token-da-sessao>
Content-Type: multipart/form-data; boundary=<gerado-pelo-cliente>

file=<arquivo CSV>
unitId=<UUID da unidade selecionada>
```

**Exemplo sintético de resposta:**

```json
{
  "fileName": "pacientes.csv",
  "rowsSeen": 2,
  "patients": { "created": 1, "reused": 0 },
  "skipped": 1,
  "errors": [
    { "row": 3, "code": "IMPORT_DATE_INVALID", "message": "Data de cadastro inválida." }
  ]
}
```

## 3. Criar a página administrativa

**Criar:** `src/features/imports/pages/patient-csv-import-page.tsx`, linhas **1–75**. **Antes:** o arquivo não existia. A página aproveita componentes de `src/components/ui/`, o contêiner de `src/components/page-shell.tsx`, as consultas de sessão/unidades de `src/features/appointments/api/appointments.ts` e o hook da etapa 2.

**Código atual completo:**

```tsx
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FileUp } from 'lucide-react'
import { useGetAppointmentSessionQuery, useGetUnitsQuery } from '@/features/appointments/api/appointments'
import { PageContainer, PageHeader } from '@/components/page-shell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useImportPatientCsvMutation, type PatientCsvImportSummary } from '../api/patient-csv-import'

export function PatientCsvImportPage() {
  const sessionQuery = useGetAppointmentSessionQuery()
  const isAdmin = sessionQuery.data?.user.role === 'ADMIN'
  const unitsQuery = useGetUnitsQuery(undefined, { skip: !isAdmin })
  const [runImport, importState] = useImportPatientCsvMutation()
  const [file, setFile] = useState<File | null>(null)
  const [unitId, setUnitId] = useState('')
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<PatientCsvImportSummary | null>(null)

  useEffect(() => {
    const units = unitsQuery.data ?? []
    if (!units.length) return
    setUnitId((current) => units.some((unit) => unit.id === current)
      ? current
      : units.find((unit) => unit.id === sessionQuery.data?.activeUnitId)?.id ?? units[0].id)
  }, [unitsQuery.data, sessionQuery.data?.activeUnitId])

  function chooseFile(next: File | undefined) {
    setSummary(null)
    if (!next) { setFile(null); setError(''); return }
    if (!next.name.toLowerCase().endsWith('.csv') || next.size === 0 || next.size > 10 * 1024 * 1024) {
      setFile(null)
      setError('Selecione um CSV de até 10 MB que não esteja vazio.')
      return
    }
    setFile(next)
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || !unitId) { setError('Selecione o arquivo e a unidade.'); return }
    setError('')
    setSummary(null)
    try { setSummary(await runImport({ file, unitId }).unwrap()) }
    catch { setError('Não foi possível importar o arquivo. Confira o CSV e tente novamente.') }
  }

  return <PageContainer>
    <PageHeader title="Importar pacientes CSV" description="Envie uma listagem de pacientes do ZENFISIO." icon={<FileUp aria-hidden="true" className="size-7" />} />
    <Link to="/paciente" className="text-sm underline">Voltar para pacientes</Link>
    {sessionQuery.isLoading ? <p role="status">Carregando permissões...</p> :
      !isAdmin ? <Alert><AlertTitle>Acesso administrativo</AlertTitle><AlertDescription>Somente administradores podem importar pacientes.</AlertDescription></Alert> :
      <Card className="max-w-2xl"><CardHeader><CardTitle>Arquivo e destino</CardTitle></CardHeader><CardContent>
        <p className="mb-4 text-sm text-muted-foreground">CSV UTF-8 separado por ponto e vírgula, com Código, Nome e Data de cadastro. Códigos iguais são reutilizados. Campos vazios não são importados.</p>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <div><Label htmlFor="patient-csv-file">Arquivo CSV</Label><Input id="patient-csv-file" type="file" accept=".csv,text/csv" disabled={importState.isLoading} onChange={(event) => chooseFile(event.target.files?.[0])} /></div>
          <label className="block text-sm font-medium">Unidade
            <select aria-label="Unidade" className="mt-1 h-10 w-full rounded-md border bg-background px-3" value={unitId} disabled={importState.isLoading || unitsQuery.isLoading} onChange={(event) => setUnitId(event.target.value)}>
              <option value="">Selecione</option>{(unitsQuery.data ?? []).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
            </select>
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={!file || !unitId || importState.isLoading || unitsQuery.isError}>{importState.isLoading ? 'Importando...' : 'Importar pacientes'}</Button>
        </form>
      </CardContent></Card>}
    {summary && <Card role="region" aria-label="Resumo da importação"><CardHeader><CardTitle>Importação concluída</CardTitle></CardHeader><CardContent>
      <p>{summary.rowsSeen} linha(s) analisada(s) · {summary.patients.created} criado(s) · {summary.patients.reused} reutilizado(s) · {summary.skipped} ignorado(s)</p>
      {summary.errors.length > 0 && <ul className="mt-4 list-disc pl-5">{summary.errors.map((issue, index) => <li key={`${issue.row}-${index}`}>Linha {issue.row}: {issue.code} — {issue.message}</li>)}</ul>}
    </CardContent></Card>}
  </PageContainer>
}
```

**Leitura guiada do código:**

- **Linhas 13–21 — consultas e estado.** A página carrega `/auth/me` por `useGetAppointmentSessionQuery`; considera `ADMIN` apenas quando `sessionQuery.data?.user.role === 'ADMIN'`. A consulta de unidades usa `skip: !isAdmin`. O estado local mantém arquivo, `unitId`, mensagem de erro e último resumo. `importState.isLoading` acompanha a mutação.
- **Linhas 23–29 — escolha inicial da unidade.** Se houver unidades, preserva a seleção atual quando ainda é válida. Caso contrário, prefere `activeUnitId` da sessão; sem correspondência, escolhe a primeira unidade devolvida. Quando o catálogo ainda está vazio, o estado segue `''`.
- **Linhas 31–41 — validação imediata do arquivo.** Ao selecionar outro arquivo, limpa o resumo anterior. Só aceita nome terminado em `.csv` sem diferenciar maiúsculas, tamanho maior que zero e no máximo 10 MiB (`10 * 1024 * 1024`). Em caso de falha, limpa `file` e mostra erro local. O navegador não valida codificação UTF-8, BOM, separador ou cabeçalhos; a API faz essa validação.
- **Linhas 43–50 — envio.** `preventDefault` evita navegação do formulário. Arquivo e unidade são obrigatórios. A página limpa erro e resumo anteriores, chama `runImport({ file, unitId }).unwrap()` e guarda o resultado. Qualquer rejeição mostra uma mensagem genérica; o código atual não apresenta o `code` ou a mensagem específica de uma falha HTTP de arquivo inteiro.
- **Linhas 52–58 — contexto visual.** `PageContainer` e `PageHeader` mantêm o padrão da aplicação. Há link de retorno para `/paciente` e texto que explica o formato esperado.
- **Linhas 55–69 — permissão e formulário.** Durante a consulta de sessão, aparece “Carregando permissões...”. Se `isAdmin` for falso, a página mostra “Acesso administrativo” e não renderiza input ou botão de envio. Um `ADMIN` recebe seletor de CSV, seletor de unidade e botão. O botão fica desabilitado sem arquivo/unidade, durante envio ou quando a consulta de unidades falha. O link de retorno é mostrado a todos. Uma falha na consulta da sessão cai no ramo de acesso administrativo, pois `isAdmin` permanece falso; não há tratamento visual separado para indisponibilidade de sessão.
- **Linhas 70–73 — resultado.** Após sucesso, a região “Resumo da importação” apresenta linhas analisadas, criadas, reutilizadas e ignoradas. Erros aparecem com número da linha, código e mensagem. Se o usuário escolher outro arquivo ou iniciar novo envio, o resumo anterior é limpo.

A página faz validação local para feedback rápido. Ela não concede permissão nem garante formato, tenant ou idempotência: essas decisões ficam na API.

## 4. Registrar a rota interna

**Atualizar:** `src/Router.tsx`, linhas **3** e **37**. A rota nova fica dentro do `AppLayout` existente na linha 30. A rota XLSX das linhas 32–35 permanece ativa.

**Antes — commit-base `c03d7f1`, caminho `src/Router.tsx`, importação entre linhas 1–5 e rotas internas próximas à antiga linha 35:**

```tsx
import { AppointmentsPage } from '@/features/appointments/pages/appointments-page'
import { PatientAppointmentImportPage } from '@/features/imports/pages/patient-appointment-import-page'

<Route path="/paciente" element={<Patient />} />
<Route path="/doctor" element={<Doctor />} />
```

**Hoje — caminho `src/Router.tsx`, linhas 2–4 e 36–38:**

```tsx
import { AppointmentsPage } from '@/features/appointments/pages/appointments-page'
import { PatientCsvImportPage } from '@/features/imports/pages/patient-csv-import-page'
import { PatientAppointmentImportPage } from '@/features/imports/pages/patient-appointment-import-page'

<Route path="/paciente" element={<Patient />} />
<Route path="/imports/patients" element={<PatientCsvImportPage />} />
<Route path="/doctor" element={<Doctor />} />
```

O `Router` agora monta `PatientCsvImportPage` em `/imports/patients`. A rota não é uma guarda de autorização: o componente decide o que renderizar para cada perfil e a API decide se aceita o `POST`.

## 5. Adicionar acesso a partir da gestão de pacientes

**Atualizar:** `src/features/patients/pages/patients-page.tsx`, linhas **4** e **173**. O restante da tabela, filtros, cadastro e manutenção segue no mesmo componente.

**Antes — commit-base `c03d7f1`, caminho `src/features/patients/pages/patients-page.tsx`, importações iniciais e antiga linha 172:**

```tsx
import { toast } from 'sonner'

actions={<PatientFormModal />}
```

**Hoje — caminho `src/features/patients/pages/patients-page.tsx`, linhas 3–4 e 169–174:**

```tsx
import { toast } from 'sonner'
import { Link } from 'react-router-dom'

<PageHeader
  title="Pacientes"
  description="Gerencie o cadastro, as unidades e a situação dos seus pacientes."
  icon={<UsersRound className="size-7" aria-hidden="true" />}
  actions={<div className="flex items-center gap-2"><Button asChild variant="outline"><Link to="/imports/patients">Importar CSV</Link></Button><PatientFormModal /></div>}
/>
```

`Button asChild` usa o `Link` como elemento de navegação, com aparência de botão secundário. O modal de cadastro continua presente ao lado. **Estado atual observado:** o link aparece no `PageHeader` da listagem sem condição por perfil; para `BASIC`, a página de destino oculta o formulário. Essa distinção importa ao avaliar navegação versus autorização.

## 6. Criar os testes da integração frontend

### 6.1 Contrato de resumo

**Criar:** `src/features/imports/api/patient-csv-import.test.ts`, linhas **1–14**. **Antes:** arquivo inexistente.

**Código atual completo:**

```typescript
import { describe, expect, it } from 'vitest'
import { normalizePatientCsvImportSummary } from './patient-csv-import'

describe('normalizePatientCsvImportSummary', () => {
  it('aceita contadores e erros sem campos pessoais', () => {
    expect(normalizePatientCsvImportSummary({ fileName: 'patients.csv', rowsSeen: 2,
      patients: { created: 1, reused: 0 }, skipped: 1,
      errors: [{ row: 3, code: 'IMPORT_DATE_INVALID', message: 'Data inválida.' }] }))
      .toMatchObject({ rowsSeen: 2, skipped: 1, patients: { created: 1 } })
  })
  it('rejeita contrato incompleto', () => {
    expect(() => normalizePatientCsvImportSummary({ rowsSeen: 2 })).toThrow('Resumo de importação inválido.')
  })
})
```

O primeiro teste cobre um resumo sintético com contadores e erro por linha. O segundo verifica a rejeição de um envelope incompleto. Esses testes não simulam a API real nem verificam todos os limites de valores; a cobertura fica explícita.

### 6.2 Envio, rota, unidade e perfil

**Criar:** `src/features/imports/__tests__/patient-csv-import-page.test.tsx`, linhas **1–42**. **Antes:** arquivo inexistente.

**Código atual completo:**

```tsx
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
```

O primeiro teste monta o `Router` em `/imports/patients`, intercepta `POST /api/imports/patients` com MSW, envia um `File` sintético e confirma: unidade inicial `unit-a`, presença de `file` no `FormData`, habilitação do botão, contagem e erro no resumo. O segundo coloca uma sessão `BASIC` e verifica que o controle de arquivo não é renderizado. A verificação de `size` evita depender da identidade de classe `File` entre ambientes de teste. Nenhum registro do CSV real foi usado.

### 6.3 Comandos de verificação

**Executar na raiz do frontend:**

```bash
npm run test -- src/features/patients/__tests__/patients-page.integration.test.tsx src/features/imports/__tests__/patient-csv-import-page.test.tsx src/features/imports/api/patient-csv-import.test.ts --run --reporter=dot
npm run lint
npm run build
openspec validate importar-listagem-pacientes-csv --strict
```

**Evidência registrada na change:** os três arquivos de teste selecionados passaram com **13 testes**; `npm run lint`, `npm run build` e a validação OpenSpec estrita passaram. O build emitiu aviso de tamanho do bundle Vite acima de 500 kB, sem falha. O teste de integração não comprova uma importação dos 138 pacientes reais em ambiente de execução.

## 7. Atualizar a documentação local dos módulos

### 7.1 Feature de importação

**Atualizar:** `src/features/imports/README.md`, linhas **83–87**.

**Antes — commit-base `c03d7f1`, fim de `src/features/imports/README.md` (linhas 79–80):**

```md
Os testes cobrem resumo total/parcial, erro de contrato, multipart, perfis
`ADMIN`/`BASIC`, validação local, rota real e navegação lateral.
```

**Hoje — mesmo caminho, linhas 83–87:**

```md
## Importação da listagem de pacientes CSV

A rota `/imports/patients` recebe a listagem ZENFISIO em CSV UTF-8 com BOM opcional e `;`, até 10 MB. O arquivo precisa conter `Código`, `Nome` e `Data de cadastro`. Somente `ADMIN` vê o formulário; a API valida a autorização novamente.

O envio usa `POST /api/imports/patients` com `file` e `unitId` em multipart. O código externo identifica o paciente dentro da clínica e evita duplicatas em reenvios. Nomes repetidos com códigos diferentes criam pacientes distintos. Colunas adicionais são ignoradas. O resumo informa criados, reutilizados e erros por linha, sem dados pessoais.
```

A seção nova documenta formato, tamanho, rota, endpoint, identidade por código e resumo; o texto anterior sobre XLSX permanece.

### 7.2 Gestão de pacientes

**Atualizar:** `src/features/patients/README.md`, linhas **81–83**.

**Antes — commit-base `c03d7f1`, fim de `src/features/patients/README.md` (linhas 76–79):**

```md
Os testes de integração cobrem colunas, filtros de nome/unidade/situação,
paginação, vazio, erro recuperável, detalhe, foco, edição, situação e
restrição de mutações para BASIC. Os testes de API cobrem a normalização do
envelope e os contratos remotos de cadastro e manutenção.
```

**Hoje — mesmo caminho, linhas 81–83:**

```md
## Importação CSV

Administradores têm acesso a `Importar CSV` na página de pacientes. A rota `/imports/patients` envia o arquivo para a API, mostra o resumo por linha e invalida o catálogo de pacientes após sucesso. O CSV de origem não é processado no navegador.
```

A seção nova registra o ponto de entrada na página de pacientes, o endpoint e a invalidação do catálogo. O texto “Administradores têm acesso” descreve o uso pretendido; o botão de navegação atual também é renderizado para `BASIC`, conforme a etapa 5.

### 7.3 Índice de documentação

**Atualizar:** `docs/README.md`, linha **18**. **Antes:** o índice terminava sua lista de documentos oficiais com o guia da agenda mobile reestruturada, na linha 17 do commit-base. **Hoje:** foi acrescentada uma linha 18; as entradas anteriores permanecem.

**Antes — commit-base `c03d7f1`, caminho `docs/README.md`, linha 17:**

```md
- [Implementação reestruturada da agenda mobile — versão 3](IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE-REESTRUTURADO-VERSAO-3.md): versão ampliada e atualizada do guia da change `refatorar-agenda-mobile`, preservando o registro-base e detalhando os refinamentos aplicados de topo, régua, `Iniciar todos` e `Status`, com código anterior, código atual, testes, validações e bloqueio visual documentado.
```

**Hoje — caminho `docs/README.md`, linhas 17–18:**

```md
- [Implementação reestruturada da agenda mobile — versão 3](IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE-REESTRUTURADO-VERSAO-3.md): versão ampliada e atualizada do guia da change `refatorar-agenda-mobile`, preservando o registro-base e detalhando os refinamentos aplicados de topo, régua, `Iniciar todos` e `Status`, com código anterior, código atual, testes, validações e bloqueio visual documentado.
- [Implementação da importação CSV de pacientes no frontend](IMPLEMENTACAO-IMPORTAR-LISTAGEM-PACIENTES-CSV-FRONTEND.md): passo a passo da change `importar-listagem-pacientes-csv`, com arquivos novos completos, comparativos antes/agora, caminhos, linhas, contrato HTTP, testes e limites observados.
```

Essa entrada torna o passo a passo localizável a partir do índice técnico, sem alterar contratos de runtime.

## 8. Sequência de uso e limites observáveis

1. Iniciar a API e o frontend com `VITE_API_URL` apontando para a API. Não é necessário configurar outro endpoint no navegador: `src/lib/axios-base-query.ts` recebe a URL relativa da mutação.
2. Entrar com sessão `ADMIN` e abrir `/paciente`. O `PageHeader` oferece **Importar CSV**; o link navega para `/imports/patients`.
3. A página consulta sessão e unidades. Ela preenche `unitId` com a unidade ativa quando constar no catálogo; caso contrário, usa a primeira disponível. O usuário pode alterar a unidade.
4. Escolher um CSV não vazio de até 10 MiB. Extensão e tamanho são verificados no navegador; o conteúdo é validado na API.
5. Acionar **Importar pacientes**. Enquanto a mutação está em andamento, o botão mostra **Importando...** e fica indisponível.
6. Em resposta bem-sucedida, examinar criados, reutilizados, ignorados e erros por linha. A mutação invalida `PatientCatalog/LIST`, para que consultas dependentes sejam atualizadas.
7. Em erro de envio/contrato, a página mostra uma mensagem genérica. O código atual não transforma códigos HTTP em mensagens específicas na tela.

**Limites da evidência:** as verificações descritas cobrem interface e contrato sintético com MSW, lint e build. A autorização e a integridade de tenant dependem do backend. A change registra testes backend separados; este documento não reproduz a implementação Java. O CSV de referência foi analisado estruturalmente e não foi carregado em uma base real.

## 9. Referências de manutenção

- `openspec/changes/importar-listagem-pacientes-csv/specs/patient-csv-import/spec.md`: requisitos da change; usar junto com o código ao evoluir a feature.
- `src/features/imports/api/patient-csv-import.ts`, linhas 3–53: contrato, transformação, multipart e invalidação de cache.
- `src/features/imports/pages/patient-csv-import-page.tsx`, linhas 13–75: seleção, envio, permissão visual e resumo.
- `src/Router.tsx`, linhas 3 e 37: registro de rota.
- `src/features/patients/pages/patients-page.tsx`, linhas 4 e 173: acesso pela gestão de pacientes.
- `src/features/imports/api/patient-csv-import.test.ts`, linhas 4–14; `src/features/imports/__tests__/patient-csv-import-page.test.tsx`, linhas 10–42: cobertura sintética da feature.
- `src/features/imports/README.md`, linhas 83–87; `src/features/patients/README.md`, linhas 81–83: contratos de módulo.
