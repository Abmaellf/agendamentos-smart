import { FileSpreadsheet, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Helmet } from 'react-helmet-async'

import type {
  ImportIssue,
  PatientAppointmentImportSummary,
} from '@/@types/data-import'
import { PageContainer, PageHeader } from '@/components/page-shell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useGetAppointmentSessionQuery,
  useGetServicesQuery,
  useGetUnitsQuery,
} from '@/features/appointments/api/appointments'

import { useImportPatientsAppointmentsMutation } from '../api/imports'
import { importErrorMessage } from '../model/import-errors'

const MAX_FILE_BYTES = 10 * 1024 * 1024
const SOURCE_SYSTEM = 'ZENFISIO'

function currency(value: string) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value))
}

function validateFile(file: File) {
  if (!file.name.toLocaleLowerCase('pt-BR').endsWith('.xlsx')) {
    return 'Selecione um arquivo com extensão .xlsx.'
  }
  if (file.size === 0) return 'O arquivo selecionado está vazio.'
  if (file.size > MAX_FILE_BYTES) {
    return 'O arquivo deve ter no máximo 10 MB.'
  }
  return null
}

function IssueTable({ title, issues }: { title: string; issues: ImportIssue[] }) {
  if (issues.length === 0) return null
  return (
    <section className="space-y-2" aria-label={title}>
      <h3 className="font-semibold text-[#20382d]">
        {title} ({issues.length})
      </h3>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-3 py-2 font-semibold">Linha</th>
              <th className="px-3 py-2 font-semibold">Código</th>
              <th className="px-3 py-2 font-semibold">Mensagem</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue, index) => (
              <tr key={`${issue.row}-${issue.code}-${index}`} className="border-t">
                <td className="px-3 py-2 tabular-nums">{issue.row}</td>
                <td className="px-3 py-2 font-mono text-xs">{issue.code}</td>
                <td className="px-3 py-2">{issue.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function SummaryCard({
  summary,
  onReset,
}: {
  summary: PatientAppointmentImportSummary
  onReset: () => void
}) {
  const partial = summary.skipped > 0 || summary.errors.length > 0
  const counters = [
    ['Pacientes criados', summary.patients.created],
    ['Pacientes reutilizados', summary.patients.reused],
    ['Agendamentos criados', summary.appointments.created],
    ['Agendamentos reutilizados', summary.appointments.reused],
    ['Linhas ignoradas', summary.skipped],
  ] as const

  return (
    <Card role="region" aria-label="Resumo da importação">
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          {partial ? 'Importação concluída parcialmente' : 'Importação concluída'}
        </CardTitle>
        <CardDescription>
          {summary.fileName} · {summary.rowsSeen} linha(s) analisada(s)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {counters.map(([label, value]) => (
            <div key={label} className="rounded-lg border bg-slate-50 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#20382d]">
                {value}
              </p>
            </div>
          ))}
        </div>

        <section aria-label="Defaults aplicados" className="rounded-lg border p-4">
          <h3 className="font-semibold text-[#20382d]">Defaults aplicados</h3>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Serviço</dt>
              <dd>
                {summary.defaults.serviceCreated
                  ? 'Atendimento importado (criado)'
                  : 'Serviço existente'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Duração</dt>
              <dd>{summary.defaults.durationMinutes} minutos</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Preço</dt>
              <dd>{currency(summary.defaults.price)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Capacidade</dt>
              <dd>{summary.defaults.capacity}</dd>
            </div>
          </dl>
        </section>

        <IssueTable title="Avisos" issues={summary.warnings} />
        <IssueTable title="Erros por linha" issues={summary.errors} />

        <Button type="button" variant="outline" onClick={onReset}>
          <RotateCcw aria-hidden="true" />
          Iniciar nova importação
        </Button>
      </CardContent>
    </Card>
  )
}

export function PatientAppointmentImportPage() {
  const sessionQuery = useGetAppointmentSessionQuery()
  const session = sessionQuery.data
  const isAdmin = session?.user.role === 'ADMIN'
  const unitsQuery = useGetUnitsQuery(undefined, {
    skip: sessionQuery.isLoading || !isAdmin,
  })
  const servicesQuery = useGetServicesQuery(undefined, {
    skip: sessionQuery.isLoading || !isAdmin,
  })
  const [runImport, importState] = useImportPatientsAppointmentsMutation()
  const [file, setFile] = useState<File | null>(null)
  const [unitId, setUnitId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [summary, setSummary] =
    useState<PatientAppointmentImportSummary | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const units = unitsQuery.data
    if (!isAdmin || !units?.length) return
    setUnitId((current) => {
      if (units.some((unit) => unit.id === current)) return current
      const active = units.find((unit) => unit.id === session?.activeUnitId)
      return active?.id ?? units[0]?.id ?? ''
    })
  }, [isAdmin, session?.activeUnitId, unitsQuery.data])

  const selectedService = useMemo(
    () => servicesQuery.data?.find((service) => service.id === serviceId),
    [serviceId, servicesQuery.data],
  )
  const selectedUnit = unitsQuery.data?.find((unit) => unit.id === unitId)
  const catalogsLoading = unitsQuery.isLoading || servicesQuery.isLoading
  const catalogsFailed = unitsQuery.isError || servicesQuery.isError

  function chooseFile(nextFile: File | undefined) {
    setSummary(null)
    setRequestError(null)
    if (!nextFile) {
      setFile(null)
      setLocalError(null)
      return
    }
    const validation = validateFile(nextFile)
    setLocalError(validation)
    setFile(validation ? null : nextFile)
  }

  function reset() {
    setFile(null)
    setSummary(null)
    setLocalError(null)
    setRequestError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRequestError(null)
    setSummary(null)
    if (!file) {
      setLocalError('Selecione um arquivo XLSX para continuar.')
      return
    }
    if (!unitId) {
      setLocalError('Selecione a unidade que receberá a importação.')
      return
    }

    try {
      const result = await runImport({
        file,
        unitId,
        serviceId: serviceId || undefined,
        sourceSystem: SOURCE_SYSTEM,
      }).unwrap()
      setSummary(result)
      setLocalError(null)
    } catch (error) {
      setRequestError(importErrorMessage(error))
    }
  }

  if (sessionQuery.isLoading) {
    return (
      <PageContainer>
        <p role="status">Carregando permissões...</p>
      </PageContainer>
    )
  }

  if (sessionQuery.isError || !session) {
    return (
      <PageContainer>
        <Alert variant="destructive">
          <AlertTitle>Sessão indisponível</AlertTitle>
          <AlertDescription>
            Não foi possível identificar sua sessão para abrir a importação.
          </AlertDescription>
        </Alert>
      </PageContainer>
    )
  }

  if (!isAdmin) {
    return (
      <PageContainer>
        <Helmet title="Importar pacientes e agendamentos" />
        <PageHeader
          title="Importar pacientes e agendamentos"
          description="Envie um relatório XLSX para trazer pacientes e o histórico de agenda."
        />
        <Alert>
          <AlertTitle>Acesso administrativo</AlertTitle>
          <AlertDescription>
            Somente administradores podem efetuar esta importação. A API também
            verifica a permissão antes de processar o arquivo.
          </AlertDescription>
        </Alert>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <Helmet title="Importar pacientes e agendamentos" />
      <PageHeader
        title="Importar pacientes e agendamentos"
        description="Envie o XLSX, confirme a unidade e revise os defaults antes de importar."
        icon={<FileSpreadsheet aria-hidden="true" className="size-7" />}
      />

      {catalogsFailed ? (
        <Alert variant="destructive">
          <AlertTitle>Catálogos indisponíveis</AlertTitle>
          <AlertDescription>
            Não foi possível carregar unidades ou serviços. Atualize a página e
            tente novamente.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)]">
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Arquivo e destino
            </CardTitle>
            <CardDescription>
              O arquivo deve ser XLSX, ter no máximo 10 MB e conter os cabeçalhos
              Status, Data, Hora Início e Paciente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={(event) => void submit(event)}>
              <div className="space-y-2">
                <Label htmlFor="patient-appointment-import-file">
                  Arquivo XLSX
                </Label>
                <Input
                  ref={fileInputRef}
                  id="patient-appointment-import-file"
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  aria-describedby="patient-appointment-import-file-help"
                  aria-invalid={Boolean(localError)}
                  disabled={importState.isLoading}
                  onChange={(event) => chooseFile(event.target.files?.[0])}
                />
                <p
                  id="patient-appointment-import-file-help"
                  className="text-xs text-muted-foreground"
                >
                  A planilha é processada no servidor; o navegador não interpreta
                  nem armazena suas células.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium">
                  <span>Unidade</span>
                  <select
                    aria-label="Unidade"
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    value={unitId}
                    disabled={catalogsLoading || importState.isLoading}
                    onChange={(event) => setUnitId(event.target.value)}
                  >
                    <option value="">Selecione</option>
                    {(unitsQuery.data ?? []).map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-2 text-sm font-medium">
                  <span>Serviço (opcional)</span>
                  <select
                    aria-label="Serviço (opcional)"
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    value={serviceId}
                    disabled={catalogsLoading || importState.isLoading}
                    onChange={(event) => setServiceId(event.target.value)}
                  >
                    <option value="">Usar Atendimento importado</option>
                    {(servicesQuery.data ?? []).map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {localError ? (
                <p role="alert" className="text-sm text-red-700">
                  {localError}
                </p>
              ) : null}
              {requestError ? (
                <Alert variant="destructive">
                  <AlertTitle>Importação não iniciada</AlertTitle>
                  <AlertDescription>{requestError}</AlertDescription>
                </Alert>
              ) : null}

              <Button
                type="submit"
                size="lg"
                disabled={
                  !file ||
                  !unitId ||
                  catalogsLoading ||
                  catalogsFailed ||
                  importState.isLoading
                }
              >
                <Upload aria-hidden="true" />
                {importState.isLoading ? 'Importando...' : 'Importar arquivo'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card role="region" aria-label="Defaults previstos">
          <CardHeader>
            <CardTitle role="heading" aria-level={2}>
              Defaults previstos
            </CardTitle>
            <CardDescription>
              Esses valores serão aplicados quando o relatório não trouxer uma
              informação compatível.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Origem</dt>
                <dd className="font-medium">{SOURCE_SYSTEM}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unidade</dt>
                <dd className="font-medium">
                  {selectedUnit?.name ?? 'Carregando unidade ativa...'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Serviço</dt>
                <dd className="font-medium">
                  {selectedService?.name ?? 'Atendimento importado'}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <dt className="text-muted-foreground">Duração</dt>
                  <dd className="font-medium">
                    {selectedService?.durationMinutes ?? 55} min
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Preço</dt>
                  <dd className="font-medium">
                    {currency(selectedService?.price ?? '0.00')}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Capacidade</dt>
                  <dd className="font-medium">
                    {selectedService?.capacity ?? 10}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-muted-foreground">Profissional</dt>
                <dd className="font-medium">
                  Ausente quando não houver correspondência única
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <div aria-live="polite">
        {summary ? <SummaryCard summary={summary} onReset={reset} /> : null}
      </div>
    </PageContainer>
  )
}
