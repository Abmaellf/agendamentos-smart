import { useMemo, useState } from 'react'

import { useGetPlatformClinicsQuery, useUpdatePlatformClinicSettingsMutation } from '@/api/platform-clinics'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageContainer, PageHeader } from '@/components/page-shell'

export function GlobalClinicSettingsPreviewPage() {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [limit, setLimit] = useState('')
  const clinicsQuery = useGetPlatformClinicsQuery({ search: search || undefined })
  const [updateSettings, updateState] = useUpdatePlatformClinicSettingsMutation()
  const clinics = clinicsQuery.data ?? []
  const selected = useMemo(() => clinics.find((clinic) => clinic.id === selectedId), [clinics, selectedId])

  function selectClinic(id: string) {
    setSelectedId(id)
    const clinic = clinics.find((item) => item.id === id)
    setLimit(clinic ? String(clinic.maxActiveUsers) : '')
  }

  async function save() {
    if (!selected || !Number.isInteger(Number(limit)) || Number(limit) <= 0) return
    await updateSettings({ clinicId: selected.id, maxActiveUsers: Number(limit) }).unwrap()
  }

  return (
    <PageContainer>
      <PageHeader title="Configuração global da clínica" description="Defina o limite de usuários USER ativos por clínica." />
      <section aria-label="Configurações globais de clínicas" className="max-w-3xl space-y-5 rounded-xl border bg-white p-6 shadow-sm">
        <div className="space-y-2"><Label htmlFor="platform-clinic-search">Buscar clínica</Label><Input id="platform-clinic-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome da clínica" /></div>
        {clinicsQuery.isLoading ? <p role="status">Carregando clínicas…</p> : null}
        {clinicsQuery.isError ? <p role="alert">Não foi possível carregar as clínicas. Tente novamente.</p> : null}
        {!clinicsQuery.isLoading && !clinicsQuery.isError && clinics.length === 0 ? <p>Nenhuma clínica encontrada.</p> : null}
        {clinics.length > 0 ? <div className="space-y-2"><Label htmlFor="platform-clinic">Clínica</Label><select id="platform-clinic" className="h-11 w-full rounded-md border px-3" value={selectedId} onChange={(event) => selectClinic(event.target.value)}><option value="">Selecione uma clínica</option>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name} — {clinic.activeCount}/{clinic.maxActiveUsers} USER ativos</option>)}</select></div> : null}
        {selected ? <div className="space-y-3"><Label htmlFor="platform-limit">Limite de usuários USER ativos</Label><Input id="platform-limit" type="number" min="1" step="1" value={limit} onChange={(event) => setLimit(event.target.value)} /><p className="text-sm text-muted-foreground">Ocupação atual: {selected.activeCount}. Contas existentes são preservadas quando o limite diminui.</p><Button type="button" disabled={updateState.isLoading || !Number.isInteger(Number(limit)) || Number(limit) <= 0} onClick={() => void save()}>Salvar limite</Button>{updateState.isError ? <p role="alert">Não foi possível salvar o limite.</p> : null}</div> : null}
      </section>
    </PageContainer>
  )
}
