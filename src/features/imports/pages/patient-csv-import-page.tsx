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
