import { useState } from 'react'

import { PageContainer, PageHeader } from '@/components/page-shell'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function GlobalClinicSettingsPreviewPage() {
  const [clinic, setClinic] = useState('')
  const [limit, setLimit] = useState('2')

  return (
    <PageContainer>
      <PageHeader
        title="Configuração global da clínica"
        description="Prévia para o futuro SUPER ADMIN GLOBAL. Nenhuma alteração é salva nesta etapa."
      />
      <section aria-label="Campos mockados da clínica" className="max-w-2xl space-y-5 rounded-xl border bg-white p-6 shadow-sm">
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Campos demonstrativos. A identidade global e o salvamento ainda não estão disponíveis.
        </p>
        <div className="space-y-2">
          <Label htmlFor="platform-clinic">Clínica (mock)</Label>
          <Input id="platform-clinic" placeholder="Selecione uma clínica futuramente" value={clinic} onChange={(event) => setClinic(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="platform-limit">Limite de usuários USER ativos (mock)</Label>
          <Input id="platform-limit" type="number" min="1" value={limit} onChange={(event) => setLimit(event.target.value)} />
        </div>
        <p className="text-sm text-muted-foreground">O limite efetivo continua sendo aplicado pela API. Esta prévia não altera configurações.</p>
      </section>
    </PageContainer>
  )
}
