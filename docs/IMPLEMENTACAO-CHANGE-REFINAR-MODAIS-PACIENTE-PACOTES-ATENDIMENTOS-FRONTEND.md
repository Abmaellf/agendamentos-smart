# Implementação da change `refinar-modais-paciente-pacotes-atendimentos` no frontend

Documento técnico elaborado em 30/12/2026 a partir do workspace atual e da versão `HEAD` dos arquivos alterados. “Antes (HEAD)” designa o código que estava no commit base; “Hoje” designa o código local desta change, ainda não necessariamente commitado. Os links e números de linha indicam a posição **atual** do início de cada trecho no repositório frontend. Os blocos de código não trazem numeração à esquerda. Se os arquivos forem editados depois, revise os links de linha deste guia.

**Escopo:** rota `/paciente`, detalhe do paciente, cards do histórico de contratos e modal somente de leitura dos atendimentos. Esta change refinou a interface, os testes e a documentação. Ela não mudou endpoints, payloads, paginação, permissões da API, migrations ou backend.

**Fonte de requisitos:** [proposal.md](../openspec/changes/refinar-modais-paciente-pacotes-atendimentos/proposal.md), [delta spec](../openspec/changes/refinar-modais-paciente-pacotes-atendimentos/specs/legacy-patient-management/spec.md), [design.md](../openspec/changes/refinar-modais-paciente-pacotes-atendimentos/design.md) e [tasks.md](../openspec/changes/refinar-modais-paciente-pacotes-atendimentos/tasks.md). O guia registra o comportamento observado no código e nas verificações, sem converter os valores ilustrativos das imagens em dados reais.

## 1. Sequência de implementação e fronteira da mudança

1. Preservar o fluxo já entregue: a página seleciona o paciente, consulta o histórico paginado, abre o contrato escolhido e restaura o foco após o fechamento. O visual novo é aplicado aos componentes existentes.
2. Ampliar o detalhe do paciente, criar o cabeçalho verde, melhorar a leitura dos campos e ordenar as ações no rodapé.
3. Ampliar apenas o badge de situação usado no detalhe; a tabela conserva o tamanho padrão.
4. Transformar cada contrato em card responsivo no componente compartilhado entre detalhe e edição.
5. Apresentar os atendimentos em linhas com faixa lateral, badge e rótulo textual para os seis estados reconhecidos pelo frontend.
6. Proteger a troca de contrato contra apresentação transitória de dados da seleção anterior.
7. Ampliar os testes para fechamento, foco, papéis, todos os estados e quantidade contratada diferente do número de atendimentos retornados.
8. Atualizar o README da feature, validar build, testes, lint proporcional e revisar o layout em desktop e celular.

A origem dos dados continua em [src/features/patients/api/package-contracts.ts:4](../src/features/patients/api/package-contracts.ts#L4); a página continua fazendo as consultas e compondo os modais em [src/features/patients/pages/patients-page.tsx:65](../src/features/patients/pages/patients-page.tsx#L65) e [src/features/patients/pages/patients-page.tsx:293](../src/features/patients/pages/patients-page.tsx#L293). A lista do paciente usa `GET /api/package-contracts?patientId&page&size`, enquanto o modal usa `GET /api/package-contracts/{id}`. O tamanho da página de contratos continua `5` em [src/features/patients/pages/patients-page.tsx:36](../src/features/patients/pages/patients-page.tsx#L36). O frontend recebe o total contratado em `contract.totalSessions` e os atendimentos reais em `appointments`; nenhum desses valores é copiado das imagens de referência.

### Arquivos examinados e resultado

| Arquivo e linha atual | Resultado |
| --- | --- |
| [src/features/patients/components/patient-detail-modal.tsx:1](../src/features/patients/components/patient-detail-modal.tsx#L1) | Cabeçalho, corpo, estados e ações do detalhe |
| [src/features/patients/components/patients-status-badge.tsx:1](../src/features/patients/components/patients-status-badge.tsx#L1) | Badge reutilizável com classe opcional para o detalhe |
| [src/features/patients/components/patient-package-history.tsx:1](../src/features/patients/components/patient-package-history.tsx#L1) | Cards responsivos e paginação do histórico |
| [src/features/patients/components/package-contract-appointments-modal.tsx:1](../src/features/patients/components/package-contract-appointments-modal.tsx#L1) | Modal de atendimentos, seis apresentações de status e proteção contra dado anterior |
| [src/features/patients/__tests__/patients-page.integration.test.tsx:122](../src/features/patients/__tests__/patients-page.integration.test.tsx#L122) | Testes de ações, papéis, Escape e retorno de foco |
| [src/features/patients/__tests__/patient-package-history.integration.test.tsx:42](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L42) | Testes de seis status, botão de fechar, foco e contagem divergente |
| [src/features/patients/README.md:76](../src/features/patients/README.md#L76) | Contrato visual e funcional da feature |
| [docs/README.md:18](README.md#L18) | Entrada deste guia no índice técnico |
| [src/features/patients/pages/patients-page.tsx:39](../src/features/patients/pages/patients-page.tsx#L39) | Composição e controle de foco preservados; arquivo não alterado |
| [src/features/patients/api/package-contracts.ts:4](../src/features/patients/api/package-contracts.ts#L4) | Tipos e consultas preservados; arquivo não alterado |

## 2. Modal do paciente: composição, dados e ações

**Arquivo atualizado:** [src/features/patients/components/patient-detail-modal.tsx:60](../src/features/patients/components/patient-detail-modal.tsx#L60).

Antes, o diálogo tinha largura máxima de `560px` em telas grandes, padding uniforme e cabeçalho textual pequeno. Os dados apareciam em um `dl` compacto; as ações tinham aparência de botões de contorno equivalentes. Hoje, o diálogo limita a altura a `92dvh`, rola internamente e usa largura responsiva até `sm:max-w-4xl`. O `showCloseButton={false}` evita duplicar o botão de fechar do diálogo base. O novo cabeçalho contém ícone `UserRound`, gradiente verde, o texto “Detalhes do paciente”, nome como título acessível e um botão de fechamento nomeado. `break-words` permite nomes longos sem sobrepor o X.

O corpo conserva o dado real da API: código, situação, data e unidades. Código ausente, data ausente/inválida ou unidade não resolvida usam `—`; não se usam os valores do mock visual. `PatientStatusBadge` recebe uma classe maior somente neste contexto. O histórico continua inserido via `history`, entre os dados cadastrais e o rodapé. Em `ADMIN`, “Editar paciente” usa destaque verde; “Inativar paciente” usa contorno vermelho quando ativo, e “Ativar paciente” usa contorno verde quando inativo. Em `BASIC`, as duas ações de gestão não são renderizadas. O botão “Fechar” continua disponível no rodapé quando os dados foram carregados, e o X no cabeçalho continua disponível nos estados de carregamento e erro.

Os callbacks `onEdit`, `onToggleStatus` e `onOpenChange` continuam recebidos da página: a troca de estilo não cria uma operação HTTP. O botão de status mantém `disabled={statusUpdating}` para impedir repetição enquanto a mutação existe. A leitura em duas colunas começa em `sm`; no celular, os campos e botões ficam em coluna. O espaçamento inferior foi ampliado após revisão de rolagem em 375px.

**Antes (HEAD): `src/features/patients/components/patient-detail-modal.tsx:1`–`163`.**

```tsx
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import type { PatientListItem } from '@/@types/patient'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

import { PatientStatusBadge } from './patients-status-badge'

interface PatientDetailModalProps {
  open: boolean
  patient: PatientListItem | null
  unitNames: ReadonlyMap<string, string>
  isLoading?: boolean
  isError?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  history?: ReactNode
  onOpenChange: (open: boolean) => void
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-BR').format(date)
}

function unitLabel(unitIds: string[], unitNames: ReadonlyMap<string, string>) {
  const names = unitIds
    .map((unitId) => unitNames.get(unitId))
    .filter((name): name is string => Boolean(name))

  return names.length ? names.join(', ') : '—'
}

export function PatientDetailModal({
  open,
  patient,
  unitNames,
  isLoading = false,
  isError = false,
  statusUpdating = false,
  canManage = false,
  history,
  onOpenChange,
  onEdit,
  onToggleStatus,
}: PatientDetailModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto sm:max-w-2xl xl:max-w-[560px]"
      >
        <DialogHeader className="pr-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogDescription>Detalhe do paciente</DialogDescription>
              <DialogTitle className="mt-1">
                {patient?.name ?? 'Paciente selecionado'}
              </DialogTitle>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fechar detalhe do paciente"
              >
                <X aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="mt-2 space-y-3" role="status">
            <span className="sr-only">Carregando detalhe do paciente...</span>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : null}

        {isError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            Não foi possível carregar o detalhe deste paciente.
          </p>
        ) : null}

        {!isLoading && !isError && patient ? (
          <div className="space-y-5">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Código</dt>
                <dd className="font-medium">
                  {String(patient.code).padStart(4, '0')}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Situação</dt>
                <dd>
                  <PatientStatusBadge status={patient.status} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Data de cadastro</dt>
                <dd className="font-medium">{formatDate(patient.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unidades vinculadas</dt>
                <dd className="font-medium">
                  {unitLabel(patient.unitIds, unitNames)}
                </dd>
              </div>
            </dl>

            {history}

            <div className="flex flex-wrap gap-2 border-t pt-4">
              {canManage ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(event) => onEdit(patient, event.currentTarget)}
                  >
                    Editar paciente
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={statusUpdating}
                    onClick={() => onToggleStatus(patient)}
                  >
                    {patient.status === 'ATIVO' ? 'Inativar' : 'Ativar'} paciente
                  </Button>
                </>
              ) : null}
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Fechar
                </Button>
              </DialogClose>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
```

**Hoje: [src/features/patients/components/patient-detail-modal.tsx:1](../src/features/patients/components/patient-detail-modal.tsx#L1)–`182`.**

```tsx
import { Ban, CheckCircle2, Pencil, UserRound, X } from 'lucide-react'
import type { ReactNode } from 'react'

import type { PatientListItem } from '@/@types/patient'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

import { PatientStatusBadge } from './patients-status-badge'

interface PatientDetailModalProps {
  open: boolean
  patient: PatientListItem | null
  unitNames: ReadonlyMap<string, string>
  isLoading?: boolean
  isError?: boolean
  statusUpdating?: boolean
  canManage?: boolean
  history?: ReactNode
  onOpenChange: (open: boolean) => void
  onEdit: (patient: PatientListItem, trigger: HTMLElement) => void
  onToggleStatus: (patient: PatientListItem) => void
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('pt-BR').format(date)
}

function unitLabel(unitIds: string[], unitNames: ReadonlyMap<string, string>) {
  const names = unitIds
    .map((unitId) => unitNames.get(unitId))
    .filter((name): name is string => Boolean(name))
  return names.length ? names.join(', ') : '—'
}

export function PatientDetailModal({
  open,
  patient,
  unitNames,
  isLoading = false,
  isError = false,
  statusUpdating = false,
  canManage = false,
  history,
  onOpenChange,
  onEdit,
  onToggleStatus,
}: PatientDetailModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-3xl border-emerald-200 p-0 shadow-2xl sm:max-w-4xl"
      >
        <DialogHeader className="bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-600 px-5 py-6 text-left text-white sm:px-9 sm:py-8">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:size-16">
              <UserRound className="size-8" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 border-l border-white/60 pl-4 sm:pl-6">
              <DialogDescription className="text-sm text-emerald-50 sm:text-base">
                Detalhes do paciente
              </DialogDescription>
              <DialogTitle className="mt-1 break-words text-2xl leading-tight font-bold text-white sm:text-4xl">
                {patient?.name ?? 'Paciente selecionado'}
              </DialogTitle>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0 rounded-xl border border-white/50 text-white hover:bg-white/15 hover:text-white"
                aria-label="Fechar detalhe do paciente"
              >
                <X className="size-6" aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-7 px-5 pt-7 pb-10 sm:px-9 sm:pt-8 sm:pb-9">
          {isLoading ? (
            <div className="space-y-4" role="status">
              <span className="sr-only">Carregando detalhe do paciente...</span>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : null}

          {isError ? (
            <p className="text-sm text-red-700" role="alert">
              Não foi possível carregar o detalhe deste paciente.
            </p>
          ) : null}

          {!isLoading && !isError && patient ? (
            <>
              <dl className="grid gap-x-10 gap-y-6 text-base sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-slate-600">Código</dt>
                  <dd className="mt-1 break-words text-lg font-semibold text-slate-950">
                    {patient.code == null ? '—' : String(patient.code).padStart(4, '0')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-600">Situação</dt>
                  <dd className="mt-1">
                    <PatientStatusBadge
                      status={patient.status}
                      className="rounded-full px-3 py-1 text-sm [&>svg]:size-4"
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-600">Data de cadastro</dt>
                  <dd className="mt-1 text-lg font-semibold text-slate-950">
                    {patient.createdAt ? formatDate(patient.createdAt) : '—'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-slate-600">Unidades vinculadas</dt>
                  <dd className="mt-1 break-words text-lg font-semibold text-slate-950">
                    {unitLabel(patient.unitIds ?? [], unitNames)}
                  </dd>
                </div>
              </dl>

              {history}

              <div className="flex flex-col gap-3 border-t border-emerald-200 pt-6 sm:flex-row sm:flex-wrap">
                {canManage ? (
                  <>
                    <Button
                      type="button"
                      className="min-h-12 bg-emerald-700 px-5 text-white hover:bg-emerald-800"
                      onClick={(event) => onEdit(patient, event.currentTarget)}
                    >
                      <Pencil aria-hidden="true" />
                      Editar paciente
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className={patient.status === 'ATIVO'
                        ? 'min-h-12 border-red-600 px-5 text-red-700 hover:bg-red-50 hover:text-red-800'
                        : 'min-h-12 border-emerald-600 px-5 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800'}
                      disabled={statusUpdating}
                      onClick={() => onToggleStatus(patient)}
                    >
                      {patient.status === 'ATIVO'
                        ? <Ban aria-hidden="true" />
                        : <CheckCircle2 aria-hidden="true" />}
                      {patient.status === 'ATIVO' ? 'Inativar' : 'Ativar'} paciente
                    </Button>
                  </>
                ) : null}
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="min-h-12 px-5 sm:ml-auto">
                    <X aria-hidden="true" />
                    Fechar
                  </Button>
                </DialogClose>
              </div>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

### 2.1. Badge de situação sem alterar a tabela

**Arquivo atualizado:** [src/features/patients/components/patients-status-badge.tsx:6](../src/features/patients/components/patients-status-badge.tsx#L6). O componente já distinguia `ATIVO`, `INATIVO` e valor desconhecido. Antes, suas classes eram fixas. Hoje, `className?: string` é combinado por `cn` às classes de cada estado. O detalhe passa `rounded-full px-3 py-1 text-sm [&>svg]:size-4` em [src/features/patients/components/patient-detail-modal.tsx:120](../src/features/patients/components/patient-detail-modal.tsx#L120); as chamadas da tabela que não passam `className` conservam a aparência anterior. Os ícones `CircleCheck` e `CirclePause` continuam decorativos (`aria-hidden`); os textos “Ativo” e “Inativo” continuam comunicando a situação sem depender da cor.

**Antes (HEAD): `src/features/patients/components/patients-status-badge.tsx:1`–`28`.**

```tsx
import type { PatientStatus } from '@/@types/patient'
import { Badge } from '@/components/ui/badge'
import { CircleCheck, CirclePause } from 'lucide-react'

interface PatientStatusBadgeProps {
status?: PatientStatus | null
}

export function PatientStatusBadge({ status }: PatientStatusBadgeProps) {
 switch (status) {
    case 'ATIVO':
    return (
            <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800">
                <CircleCheck aria-hidden="true" />
                Ativo
            </Badge>
    )
    case 'INATIVO':
    return (
               <Badge className="border-slate-300 bg-slate-700 text-white">
                   <CirclePause aria-hidden="true" />
                  Inativo
               </Badge>
    )
    default:
    return <span className="text-muted-foreground">—</span>
    }
}
```

**Hoje: [src/features/patients/components/patients-status-badge.tsx:1](../src/features/patients/components/patients-status-badge.tsx#L1)–`30`.**

```tsx
import type { PatientStatus } from '@/@types/patient'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { CircleCheck, CirclePause } from 'lucide-react'

interface PatientStatusBadgeProps {
  status?: PatientStatus | null
  className?: string
}

export function PatientStatusBadge({ status, className }: PatientStatusBadgeProps) {
  switch (status) {
    case 'ATIVO':
      return (
        <Badge className={cn('border-emerald-200 bg-emerald-100 text-emerald-800', className)}>
          <CircleCheck aria-hidden="true" />
          Ativo
        </Badge>
      )
    case 'INATIVO':
      return (
        <Badge className={cn('border-slate-300 bg-slate-700 text-white', className)}>
          <CirclePause aria-hidden="true" />
          Inativo
        </Badge>
      )
    default:
      return <span className="text-muted-foreground">—</span>
  }
}
```

## 3. Histórico: de linhas compactas a cards por contratação

**Arquivo atualizado:** [src/features/patients/components/patient-package-history.tsx:35](../src/features/patients/components/patient-package-history.tsx#L35). Antes, a seção usava título de `text-base` e cada contrato era uma linha simples com borda e padding reduzido. O botão era pequeno, e a paginação tinha pouco espaço. Hoje, a separação usa borda verde e título de `text-2xl`; cada `li` tem fundo verde muito claro, borda suave e cantos amplos. O ícone `Package` fica em bloco separado e decorativo. `min-w-0` e `break-words` permitem que a descrição histórica e o nome da unidade quebrem linha dentro do card. A estrutura `flex-col` passa a `sm:flex-row` quando houver largura, levando a ação para a mesma linha no desktop e para baixo do texto no celular.

A chave de cada card continua `contract.id`; o botão mantém `aria-label` específico para aquela contratação e continua chamando `onOpenContract(contract, event.currentTarget)`. Assim, a página sabe qual contrato abrir e a qual botão devolver o foco. Os textos continuam alimentados por `contract.description`, `createdAt`, `unitName` e `totalSessions`. Descrição e unidade ausentes têm marcadores textuais; a data inválida retorna “Data indisponível”. O contrato continua somente de leitura.

No rodapé, `totalElements`, `page`, `totalPages` e `last` continuam vindo da API. A mudança adiciona ícones de direção e permite quebra dos controles, sem alterar `onPageChange` nem as regras de desabilitação. O mesmo componente `PatientPackageHistory` é inserido no detalhe e na edição em [src/features/patients/pages/patients-page.tsx:109](../src/features/patients/pages/patients-page.tsx#L109), por isso a nova apresentação vale nos dois contextos sem duplicação. O formulário de edição em [src/features/patients/components/edit-patient-modal.tsx:34](../src/features/patients/components/edit-patient-modal.tsx#L34) não mudou nesta change.

**Antes (HEAD): `src/features/patients/components/patient-package-history.tsx:1`–`111`.**

```tsx
import type {
  PackageContractPage,
  PackageContractSummary,
} from '../api/package-contracts'
import { Button } from '@/components/ui/button'

interface PatientPackageHistoryProps {
  data?: PackageContractPage
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onPageChange: (page: number) => void
  onOpenContract: (contract: PackageContractSummary, trigger: HTMLElement) => void
}

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Data indisponível'
    : new Intl.DateTimeFormat('pt-BR').format(date)
}

export function PatientPackageHistory({
  data,
  isLoading,
  isFetching,
  isError,
  onRetry,
  onPageChange,
  onOpenContract,
}: PatientPackageHistoryProps) {
  return (
    <section className="space-y-3 border-t pt-4" aria-label="Pacotes contratados">
      <h3 className="text-base font-semibold">Pacotes contratados</h3>

      {isError ? (
        <div className="space-y-2" role="alert">
          <p>Não foi possível carregar os pacotes contratados.</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading || (isFetching && !data) ? (
        <p role="status">Carregando pacotes contratados...</p>
      ) : data?.content.length ? (
        <>
          <ul className="space-y-2">
            {data.content.map((contract) => (
              <li key={contract.id} className="rounded-md border p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {contract.description || 'Descrição indisponível'}
                    </p>
                    <p className="text-muted-foreground">
                      Contratado em {dateLabel(contract.createdAt)} ·{' '}
                      {contract.unitName || 'Unidade indisponível'}
                    </p>
                    <p>{contract.totalSessions} atendimento(s) contratado(s)</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={(event) =>
                      onOpenContract(contract, event.currentTarget)
                    }
                    aria-label={`Ver atendimentos do pacote ${contract.description || contract.id}`}
                  >
                    Ver atendimentos
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>
              {data.totalElements} pacote(s) contratado(s) · Página{' '}
              {data.page + 1} de {data.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.page <= 0}
                onClick={() => onPageChange(data.page - 1)}
                aria-label="Página anterior dos pacotes"
              >
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.last}
                onClick={() => onPageChange(data.page + 1)}
                aria-label="Próxima página dos pacotes"
              >
                Próxima
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p>Nenhum pacote contratado para este paciente.</p>
      )}
    </section>
  )
}
```

**Hoje: [src/features/patients/components/patient-package-history.tsx:1](../src/features/patients/components/patient-package-history.tsx#L1)–`117`.**

```tsx
import type {
  PackageContractPage,
  PackageContractSummary,
} from '../api/package-contracts'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Package } from 'lucide-react'

interface PatientPackageHistoryProps {
  data?: PackageContractPage
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onPageChange: (page: number) => void
  onOpenContract: (contract: PackageContractSummary, trigger: HTMLElement) => void
}

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Data indisponível'
    : new Intl.DateTimeFormat('pt-BR').format(date)
}

export function PatientPackageHistory({
  data,
  isLoading,
  isFetching,
  isError,
  onRetry,
  onPageChange,
  onOpenContract,
}: PatientPackageHistoryProps) {
  return (
    <section className="min-w-0 space-y-5 border-t border-emerald-200 pt-6" aria-label="Pacotes contratados">
      <h3 className="text-2xl font-bold text-emerald-950">Pacotes contratados</h3>

      {isError ? (
        <div className="space-y-2" role="alert">
          <p>Não foi possível carregar os pacotes contratados.</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading || (isFetching && !data) ? (
        <p role="status">Carregando pacotes contratados...</p>
      ) : data?.content.length ? (
        <>
          <ul className="space-y-4">
            {data.content.map((contract) => (
              <li key={contract.id} className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
                <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-900" aria-hidden="true">
                    <Package className="size-7" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="break-words text-lg leading-snug font-bold text-slate-950">
                      {contract.description || 'Descrição indisponível'}
                    </p>
                    <p className="break-words text-sm text-slate-600">
                      Contratado em {dateLabel(contract.createdAt)} ·{' '}
                      {contract.unitName || 'Unidade indisponível'}
                    </p>
                    <p className="font-semibold text-slate-900">{contract.totalSessions} atendimento(s) contratado(s)</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 shrink-0 border-emerald-700 px-4 text-emerald-950 hover:bg-emerald-100 hover:text-emerald-950 sm:self-start"
                    onClick={(event) =>
                      onOpenContract(contract, event.currentTarget)
                    }
                    aria-label={`Ver atendimentos do pacote ${contract.description || contract.id}`}
                  >
                    Ver atendimentos
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            <p>
              {data.totalElements} pacote(s) contratado(s) · Página{' '}
              {data.page + 1} de {data.totalPages}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.page <= 0}
                onClick={() => onPageChange(data.page - 1)}
                aria-label="Página anterior dos pacotes"
              >
                <ChevronLeft aria-hidden="true" />
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching || data.last}
                onClick={() => onPageChange(data.page + 1)}
                aria-label="Próxima página dos pacotes"
              >
                Próxima
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p>Nenhum pacote contratado para este paciente.</p>
      )}
    </section>
  )
}
```

## 4. Modal “Ver atendimentos”: status, conteúdo remoto e fechamento

**Arquivo atualizado:** [src/features/patients/components/package-contract-appointments-modal.tsx:27](../src/features/patients/components/package-contract-appointments-modal.tsx#L27). Antes, `statusLabels` mapeava o enum para texto e cada atendimento era um `li` com borda simples. O modal tinha título e descrição compactos, botão de fechar padrão do diálogo base e nenhuma distinção cromática por status. Hoje, `statusPresentation` define **rótulo, faixa lateral e badge** para todos os seis valores tipados de `AppointmentStatus`: `AGENDADO` âmbar, `ATENDENDO` azul, `FINALIZADO` verde, `CANCELADO` grafite, `FALTA` laranja e `REAGENDADO` cinza neutro. Um valor inesperado recebe “Indisponível” e apresentação neutra. O par “Status: ...” permanece em texto no corpo mesmo quando o badge está visível.

O modal ganhou largura/altura responsivas, cabeçalho verde e botão próprio `aria-label="Fechar atendimentos do pacote"`, em português. `DialogTitle` mantém o nome acessível “Atendimentos do pacote”; `DialogDescription` mostra a descrição histórica do contrato. A quantidade usa `selectedData?.contract.totalSessions ?? contract?.totalSessions`, portanto pode aparecer antes de terminar a busca e depois é confirmada pelo detalhe. A guarda `data?.contract.id === contract?.id` impede que uma resposta anterior seja mostrada sob o título de outra contratação. Erro, carregamento e vazio continuam distinguíveis; o erro preserva “Tentar novamente”.

Cada atendimento real retornado é ordenado por `sequence` e ocupa uma linha com ícone de calendário, texto “Atendimento N · dd/mm/aaaa às hh:mm”, status textual, faixa lateral e badge. A lista não é completada artificialmente para alcançar `totalSessions`: um contrato pode informar quatro atendimentos contratados e devolver apenas um atendimento vinculado. No celular, conteúdo e badge empilham; o texto longo quebra linha. O modal continua somente de leitura e mantém o foco gerenciado pela página em [src/features/patients/pages/patients-page.tsx:195](../src/features/patients/pages/patients-page.tsx#L195).

**Antes (HEAD): `src/features/patients/components/package-contract-appointments-modal.tsx:1`–`95`.**

```tsx
import type { AppointmentStatus } from '@/@types/appointment'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type {
  PackageContractDetail,
  PackageContractSummary,
} from '../api/package-contracts'

interface PackageContractAppointmentsModalProps {
  open: boolean
  contract: PackageContractSummary | null
  data?: PackageContractDetail
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onOpenChange: (open: boolean) => void
}

const statusLabels: Record<AppointmentStatus, string> = {
  AGENDADO: 'Aguardando atendimento',
  ATENDENDO: 'Em atendimento',
  FINALIZADO: 'Atendida',
  CANCELADO: 'Cancelado',
  FALTA: 'Falta',
  REAGENDADO: 'Reagendado',
}

function dateLabel(value: string) {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : 'Data indisponível'
}

export function PackageContractAppointmentsModal({
  open,
  contract,
  data,
  isFetching,
  isError,
  onRetry,
  onOpenChange,
}: PackageContractAppointmentsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Atendimentos do pacote</DialogTitle>
          <DialogDescription>
            {contract?.description || 'Descrição da contratação indisponível'}
          </DialogDescription>
        </DialogHeader>

        {isError ? (
          <div className="space-y-2" role="alert">
            <p>Não foi possível carregar os atendimentos deste pacote.</p>
            <Button type="button" variant="outline" onClick={onRetry}>
              Tentar novamente
            </Button>
          </div>
        ) : isFetching && !data ? (
          <p role="status">Carregando atendimentos...</p>
        ) : data ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {data.contract.totalSessions} atendimento(s) contratado(s)
            </p>
            {data.appointments.length ? (
              <ol className="space-y-2">
                {[...data.appointments]
                  .sort((a, b) => a.sequence - b.sequence)
                  .map((appointment) => (
                    <li key={appointment.id} className="rounded-md border p-3 text-sm">
                      <p className="font-medium">
                        Atendimento {appointment.sequence} ·{' '}
                        {dateLabel(appointment.date)} às{' '}
                        {appointment.time.slice(0, 5)}
                      </p>
                      <p>Status: {statusLabels[appointment.status] ?? 'Indisponível'}</p>
                    </li>
                  ))}
              </ol>
            ) : (
              <p>Nenhum atendimento vinculado foi retornado.</p>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
```

**Hoje: [src/features/patients/components/package-contract-appointments-modal.tsx:1](../src/features/patients/components/package-contract-appointments-modal.tsx#L1)–`166`.**

```tsx
import type { AppointmentStatus } from '@/@types/appointment'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CalendarDays, X } from 'lucide-react'
import type {
  PackageContractDetail,
  PackageContractSummary,
} from '../api/package-contracts'

interface PackageContractAppointmentsModalProps {
  open: boolean
  contract: PackageContractSummary | null
  data?: PackageContractDetail
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onOpenChange: (open: boolean) => void
}

const statusPresentation: Record<AppointmentStatus, { label: string; stripe: string; badge: string }> = {
  AGENDADO: {
    label: 'Aguardando atendimento',
    stripe: 'border-l-amber-500',
    badge: 'bg-amber-400 text-amber-950',
  },
  ATENDENDO: {
    label: 'Em atendimento',
    stripe: 'border-l-blue-600',
    badge: 'bg-blue-600 text-white',
  },
  FINALIZADO: {
    label: 'Atendida',
    stripe: 'border-l-emerald-600',
    badge: 'bg-emerald-600 text-white',
  },
  CANCELADO: {
    label: 'Cancelado',
    stripe: 'border-l-slate-800',
    badge: 'bg-slate-800 text-white',
  },
  FALTA: {
    label: 'Falta',
    stripe: 'border-l-orange-600',
    badge: 'bg-orange-600 text-white',
  },
  REAGENDADO: {
    label: 'Reagendado',
    stripe: 'border-l-slate-500',
    badge: 'bg-slate-200 text-slate-800',
  },
}

function dateLabel(value: string) {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : 'Data indisponível'
}

export function PackageContractAppointmentsModal({
  open,
  contract,
  data,
  isFetching,
  isError,
  onRetry,
  onOpenChange,
}: PackageContractAppointmentsModalProps) {
  const selectedData = data?.contract.id === contract?.id ? data : undefined
  const description = selectedData?.contract.description || contract?.description || 'Descrição da contratação indisponível'
  const totalSessions = selectedData?.contract.totalSessions ?? contract?.totalSessions

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-3xl border-slate-200 p-0 shadow-2xl sm:max-w-4xl"
      >
        <DialogHeader className="bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-600 px-5 py-7 text-left text-white sm:px-9">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="break-words text-2xl leading-tight font-bold text-white sm:text-4xl">
              Atendimentos do pacote
            </DialogTitle>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0 rounded-xl text-white hover:bg-white/15 hover:text-white"
                aria-label="Fechar atendimentos do pacote"
              >
                <X className="size-7" aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="min-w-0 space-y-6 px-5 py-6 sm:px-9 sm:py-8">
          <div className="min-w-0 space-y-1">
            <DialogDescription className="break-words text-lg font-semibold text-slate-700 sm:text-2xl">
              {description}
            </DialogDescription>
            {totalSessions != null ? (
              <p className="text-base text-slate-600 sm:text-lg">
                {totalSessions} atendimento(s) contratado(s)
              </p>
            ) : null}
          </div>

          {isError ? (
            <div className="space-y-3" role="alert">
              <p>Não foi possível carregar os atendimentos deste pacote.</p>
              <Button type="button" variant="outline" onClick={onRetry}>
                Tentar novamente
              </Button>
            </div>
          ) : isFetching && !selectedData ? (
            <p role="status">Carregando atendimentos...</p>
          ) : selectedData ? (
            selectedData.appointments.length ? (
              <ol className="space-y-3">
                {[...selectedData.appointments]
                  .sort((a, b) => a.sequence - b.sequence)
                  .map((appointment) => {
                    const presentation = statusPresentation[appointment.status] ?? {
                      label: 'Indisponível',
                      stripe: 'border-l-stone-300',
                      badge: 'bg-stone-100 text-stone-800',
                    }
                    return (
                      <li
                        key={appointment.id}
                        className={`min-w-0 rounded-xl border border-slate-300 border-l-[6px] bg-white p-4 shadow-sm ${presentation.stripe}`}
                      >
                        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words text-base text-slate-950 sm:text-lg">
                              <CalendarDays className="size-5 shrink-0 text-slate-700" aria-hidden="true" />
                              <span>Atendimento {appointment.sequence} · {dateLabel(appointment.date)} às {appointment.time.slice(0, 5)}</span>
                            </p>
                            <p className="mt-1 text-sm text-slate-700 sm:text-base">
                              Status: {presentation.label}
                            </p>
                          </div>
                          <span className={`self-start rounded-full px-4 py-2 text-sm font-semibold sm:shrink-0 sm:self-center ${presentation.badge}`}>
                            {presentation.label}
                          </span>
                        </div>
                      </li>
                    )
                  })}
              </ol>
            ) : (
              <p>Nenhum atendimento vinculado foi retornado.</p>
            )
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

## 5. Integração preservada na página e no contrato tipado

Os arquivos desta seção **não foram alterados** pela change; explicam por que a mudança pôde ficar restrita à apresentação. A página usa `historyPatientId = editingId ?? selectedId`, consulta uma página de cinco contratos, injeta um único elemento `history` no modal aberto e consulta o detalhe somente quando `activeContract` existe. Ela guarda `event.currentTarget` em `contractReturnFocus`, passa `currentData` ao modal superior e restaura o foco ao botão conectado após o fechamento. Os modais de detalhe e edição recusam fechamento enquanto o contrato superior está ativo. O adaptador RTK Query continua chamando os mesmos dois endpoints e devolvendo `PackageContractPage` e `PackageContractDetail`.

**Fluxo atual, sem alteração:** [src/features/patients/pages/patients-page.tsx:65](../src/features/patients/pages/patients-page.tsx#L65), [src/features/patients/api/package-contracts.ts:4](../src/features/patients/api/package-contracts.ts#L4), [src/features/patients/pages/patients-page.tsx:293](../src/features/patients/pages/patients-page.tsx#L293).

**Hoje: [src/features/patients/pages/patients-page.tsx:65](../src/features/patients/pages/patients-page.tsx#L65)–`77`.**

```tsx
  const historyPatientId = editingId ?? selectedId
  const contractsQuery = useGetPatientPackageContractsQuery(
    {
      patientId: historyPatientId ?? '',
      page: contractPage,
      size: CONTRACT_PAGE_SIZE,
    },
    { skip: !historyPatientId || (!detailOpen && !editOpen) },
  )
  const contractDetailQuery = useGetPackageContractDetailQuery(
    activeContract?.id ?? '',
    { skip: !activeContract, refetchOnMountOrArgChange: true },
  )
```

**Hoje: [src/features/patients/pages/patients-page.tsx:109](../src/features/patients/pages/patients-page.tsx#L109)–`122`.**

```tsx
  const history = historyPatientId ? (
    <PatientPackageHistory
      data={contractsQuery.currentData}
      isLoading={contractsQuery.isLoading}
      isFetching={contractsQuery.isFetching}
      isError={contractsQuery.isError}
      onRetry={() => void contractsQuery.refetch()}
      onPageChange={(page) => setContractPage(page)}
      onOpenContract={(contract, trigger) => {
        contractReturnFocus.current = trigger
        setActiveContract(contract)
      }}
    />
  ) : null
```

**Hoje: [src/features/patients/pages/patients-page.tsx:176](../src/features/patients/pages/patients-page.tsx#L176)–`204`.**

```tsx
  function handleDetailOpenChange(open: boolean) {
    if (!open && activeContract) return
    setDetailOpen(open)

    if (!open) {
      requestAnimationFrame(() => detailReturnFocus.current?.focus())
    }
  }

  function handleEditOpenChange(open: boolean) {
    if (!open && activeContract) return
    setEditOpen(open)

    if (!open) {
      setEditingId(null)
      requestAnimationFrame(() => editReturnFocus.current?.focus())
    }
  }

  function handleContractOpenChange(open: boolean) {
    if (!open) {
      setActiveContract(null)
      requestAnimationFrame(() => {
        if (contractReturnFocus.current?.isConnected) {
          contractReturnFocus.current.focus()
        }
      })
    }
  }
```

**Hoje: [src/features/patients/api/package-contracts.ts:4](../src/features/patients/api/package-contracts.ts#L4)–`32`.**

```tsx
export interface PackageContractSummary {
  id: string
  patientId: string
  packageId: string
  createdAt: string
  description: string | null
  serviceId: string
  unitId: string
  unitName: string
  totalSessions: number
  totalPrice: string
}

export interface PackageContractPage {
  content: PackageContractSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface PackageContractSession {
  id: string
  sequence: number
  date: string
  time: string
  status: AppointmentStatus
}
```

**Hoje: [src/features/patients/api/package-contracts.ts:47](../src/features/patients/api/package-contracts.ts#L47)–`68`.**

```tsx
    getPatientPackageContracts: builder.query<
      PackageContractPage,
      PatientPackageContractsQuery
    >({
      query: (params) => ({ url: '/api/package-contracts', params }),
      providesTags: (_result, _error, { patientId }) => [
        { type: 'PackageContract', id: `PATIENT-${patientId}` },
      ],
    }),
    getPackageContractDetail: builder.query<PackageContractDetail, string>({
      query: (id) => ({ url: `/api/package-contracts/${id}` }),
      providesTags: (_result, _error, id) => [
        { type: 'PackageContract', id },
      ],
    }),
  }),
})

export const {
  useGetPatientPackageContractsQuery,
  useGetPackageContractDetailQuery,
} = packageContractsApi
```

## 6. Testes: o que foi acrescentado e o que já era coberto

### 6.1. Detalhe, Escape, ações e papéis

**Arquivo atualizado:** [src/features/patients/__tests__/patients-page.integration.test.tsx:122](../src/features/patients/__tests__/patients-page.integration.test.tsx#L122). Antes, o teste do detalhe abria e fechava pelo X, mas não verificava em conjunto as ações do rodapé nem Escape. Hoje, um novo cenário afirma “Detalhes do paciente”, edição, inativação, “Fechar” e retorno do foco ao acionador após Escape. O teste administrativo também abre o detalhe depois de inativar o paciente e confirma a ação “Ativar paciente”. O cenário `BASIC` abre o mesmo diálogo e confirma que não existem botões de edição ou inativação. Esses testes verificam ações observáveis e não dependem de classes CSS.

**Antes (HEAD): `src/features/patients/__tests__/patients-page.integration.test.tsx:82`–`107`.**

```tsx
  it('abre o detalhe real em modal e devolve o foco ao acionador', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    await screen.findByText('Ana Paciente')
    const detailsButton = screen.getByRole('button', {
      name: 'Detalhes de Ana Paciente',
    })

    await user.click(detailsButton)

    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(dialog).toBeVisible()
    expect(within(dialog).getByText('0001')).toBeVisible()
    expect(within(dialog).getByText('Unidade Centro')).toBeVisible()
    expect(within(dialog).queryByText('Pilates')).not.toBeInTheDocument()
    expect(dialog).toContainElement(document.activeElement as HTMLElement)

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Fechar detalhe do paciente',
      }),
    )

    await waitFor(() => expect(detailsButton).toHaveFocus())
  })
```

**Hoje: [src/features/patients/__tests__/patients-page.integration.test.tsx:122](../src/features/patients/__tests__/patients-page.integration.test.tsx#L122)–`137`.**

```tsx
  it('mostra as ações corretas no detalhe e fecha por Escape', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Patient />, { route: '/paciente' })

    const detailsButton = await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' })
    await user.click(detailsButton)
    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(dialog).getByText('Detalhes do paciente')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Editar paciente' })).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Inativar paciente' })).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeVisible()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(detailsButton).toHaveFocus())
  })

```

**Hoje: [src/features/patients/__tests__/patients-page.integration.test.tsx:195](../src/features/patients/__tests__/patients-page.integration.test.tsx#L195)–`202`.**

```tsx
      }),
    )
    expect(await screen.findByRole('button', { name: 'Ativar Ana Paciente' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const inactiveDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(inactiveDialog).getByRole('button', { name: 'Ativar paciente' })).toBeVisible()
    await user.click(within(inactiveDialog).getByRole('button', { name: 'Fechar detalhe do paciente' }))
```

**Hoje: [src/features/patients/__tests__/patients-page.integration.test.tsx:248](../src/features/patients/__tests__/patients-page.integration.test.tsx#L248)–`255`.**

```tsx
    expect(screen.queryByRole('option', { name: 'Unidade Norte' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const dialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeVisible()
    expect(within(dialog).queryByRole('button', { name: 'Editar paciente' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Inativar paciente' })).not.toBeInTheDocument()
  })
```

### 6.2. Estados, quantidade e fechamento do pacote

**Arquivo atualizado:** [src/features/patients/__tests__/patient-package-history.integration.test.tsx:42](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L42). A fixture anterior tinha cinco status (`CANCELADO`, `FINALIZADO`, `FALTA`, `REAGENDADO`, `ATENDENDO`). A fixture atual acrescenta `AGENDADO`; o teste confere o rótulo “Aguardando atendimento” e seis linhas reais. Antes, o cenário principal encerrava o modal por Escape. Hoje, ele o fecha pelo novo botão visível e confirma retorno do foco; outros cenários da suíte continuam exercitando Escape. Um teste novo constrói contrato com `totalSessions: 4` e apenas uma sessão na resposta; espera o texto “4 atendimento(s) contratado(s)” e exatamente um item da lista. Isso impede inventar sessões para combinar com a quantidade da imagem.

**Antes (HEAD): `src/features/patients/__tests__/patient-package-history.integration.test.tsx:35`–`43`.**

```tsx
    contract: item,
    appointments: [
      { id: 'session-2', sequence: 2, date: '2027-01-06', time: '08:00:00', status: 'CANCELADO' },
      { id: 'session-1', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'FINALIZADO' },
      { id: 'session-3', sequence: 3, date: '2027-01-09', time: '08:00:00', status: 'FALTA' },
      { id: 'session-4', sequence: 4, date: '2027-01-12', time: '08:00:00', status: 'REAGENDADO' },
      { id: 'session-5', sequence: 5, date: '2027-01-15', time: '08:00:00', status: 'ATENDENDO' },
    ],
  }
```

**Hoje: [src/features/patients/__tests__/patient-package-history.integration.test.tsx:35](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L35)–`44`.**

```tsx
    contract: item,
    appointments: [
      { id: 'session-2', sequence: 2, date: '2027-01-06', time: '08:00:00', status: 'CANCELADO' },
      { id: 'session-1', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'FINALIZADO' },
      { id: 'session-3', sequence: 3, date: '2027-01-09', time: '08:00:00', status: 'FALTA' },
      { id: 'session-4', sequence: 4, date: '2027-01-12', time: '08:00:00', status: 'REAGENDADO' },
      { id: 'session-5', sequence: 5, date: '2027-01-15', time: '08:00:00', status: 'ATENDENDO' },
      { id: 'session-6', sequence: 6, date: '2027-01-16', time: '08:00:00', status: 'AGENDADO' },
    ],
  }
```

**Antes (HEAD): `src/features/patients/__tests__/patient-package-history.integration.test.tsx:76`–`90`.**

```tsx
    expect(within(sessionsDialog).getByText('Pacote contract-6')).toBeVisible()
    expect(within(sessionsDialog).getByText('6 atendimento(s) contratado(s)')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Atendida')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Cancelado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Falta')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Reagendado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Em atendimento')).toBeVisible()
    expect(apiScenario.packageContractDetailQueries).toContain('contract-6')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(within(patientDialog).getByText('Pacote contract-6')).toBeVisible()
  }, 15000)

  it('mantém os campos editados e a página do histórico ao fechar atendimentos', async () => {
```

**Hoje: [src/features/patients/__tests__/patient-package-history.integration.test.tsx:78](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L78)–`90`.**

```tsx
    expect(within(sessionsDialog).getByText('6 atendimento(s) contratado(s)')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Atendida')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Cancelado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Falta')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Reagendado')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Em atendimento')).toBeVisible()
    expect(within(sessionsDialog).getByText('Status: Aguardando atendimento')).toBeVisible()
    expect(within(sessionsDialog).getAllByRole('listitem')).toHaveLength(6)
    expect(apiScenario.packageContractDetailQueries).toContain('contract-6')

    await user.click(within(sessionsDialog).getByRole('button', { name: 'Fechar atendimentos do pacote' }))
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(within(patientDialog).getByText('Pacote contract-6')).toBeVisible()
```

**Hoje: [src/features/patients/__tests__/patient-package-history.integration.test.tsx:93](../src/features/patients/__tests__/patient-package-history.integration.test.tsx#L93)–`115`.**

```tsx
  it('não inventa atendimentos para igualar a quantidade contratada', async () => {
    const user = userEvent.setup()
    const item = { ...contract('short-list'), totalSessions: 4 }
    apiScenario.packageContracts = [item]
    apiScenario.packageContractDetails[item.id] = {
      contract: item,
      appointments: [{
        id: 'only-session', sequence: 1, date: '2027-01-03', time: '08:00:00', status: 'AGENDADO',
      }],
    }
    renderWithProviders(<Patient />, { route: '/paciente' })

    await user.click(await screen.findByRole('button', { name: 'Detalhes de Ana Paciente' }))
    const patientDialog = await screen.findByRole('dialog', { name: 'Ana Paciente' })
    await user.click(await within(patientDialog).findByRole('button', {
      name: 'Ver atendimentos do pacote Pacote short-list',
    }))
    const sessionsDialog = await screen.findByRole('dialog', { name: 'Atendimentos do pacote' })
    expect(within(sessionsDialog).getByText('4 atendimento(s) contratado(s)')).toBeVisible()
    expect(await within(sessionsDialog).findByText('Atendimento 1 · 03/01/2027 às 08:00')).toBeVisible()
    expect(within(sessionsDialog).getAllByRole('listitem')).toHaveLength(1)
  })

```

## 7. README da feature e índice de documentação

**Arquivo atualizado:** [src/features/patients/README.md:76](../src/features/patients/README.md#L76). Antes, o README já explicava permissões, histórico, consultas, paginação e foco, mas não descrevia o novo tratamento visual. Hoje, três blocos registram: (1) cabeçalho, dados e ações do detalhe; (2) cards e quebra de layout; (3) linhas, faixas e rótulos do modal de atendimentos. A seção mantém a distinção entre dados históricos do snapshot e nome atual da unidade. O índice transversal recebeu a entrada em [docs/README.md:18](README.md#L18). A documentação da API irmã não mudou porque os contratos HTTP permaneceram iguais.

**Antes (HEAD):** não havia esses três blocos visuais em `src/features/patients/README.md`; o texto funcional preexistente permanece no arquivo.

**Hoje: [src/features/patients/README.md:76](../src/features/patients/README.md#L76)–`82`.**

```markdown
O modal de detalhe apresenta cabeçalho verde com nome do paciente, código,
situação, data de cadastro e unidades vinculadas em grupos de leitura. O
histórico de pacotes fica abaixo dos dados cadastrais e as ações no rodapé.
`ADMIN` vê edição e ativação/inativação conforme a situação atual; `BASIC`
dispõe somente da consulta e do fechamento. O cabeçalho mantém o fechamento
acessível durante carregamento ou erro, e campos indisponíveis usam marcador
textual sem dados fictícios.
```

**Hoje: [src/features/patients/README.md:99](../src/features/patients/README.md#L99)–`103`.**

```markdown
Cada contratação aparece em um card com ícone, descrição que pode quebrar linha,
data, unidade, quantidade contratada e sua própria ação `Ver atendimentos`.
Os controles `Anterior` e `Próxima` continuam baseados nos metadados remotos.
No celular, conteúdo e ação se empilham para manter a leitura sem rolagem
horizontal da página.
```

**Hoje: [src/features/patients/README.md:115](../src/features/patients/README.md#L115)–`121`.**

```markdown
O modal de atendimentos usa cabeçalho verde e identifica o snapshot da
contratação e a quantidade contratada. Cada atendimento retornado ocupa uma
linha com faixa e indicador próprios para `CANCELADO`, `AGENDADO`, `ATENDENDO`,
`FINALIZADO`, `FALTA` ou `REAGENDADO`, além do rótulo textual. A quantidade
contratada não é inferida do número de linhas. O modal permanece somente de
leitura e oferece fechamento identificado em português.

```

## 8. Como verificar e o que foi observado

Na raiz do frontend, execute:

```bash
npm run test -- src/features/patients --reporter=dot --silent
npm run build
npx eslint src/features/patients/components/patient-detail-modal.tsx src/features/patients/components/patient-package-history.tsx src/features/patients/components/package-contract-appointments-modal.tsx src/features/patients/components/patients-status-badge.tsx src/features/patients/__tests__/patients-page.integration.test.tsx src/features/patients/__tests__/patient-package-history.integration.test.tsx
npm run lint
openspec validate refinar-modais-paciente-pacotes-atendimentos --strict
git diff --check
```

**Resultado registrado em 30/12/2026:** 27 testes da feature aprovados em quatro arquivos; `npm run build`, lint restrito aos arquivos alterados, validação OpenSpec estrita e `git diff --check` aprovados. O `npm run lint` global encontrou 18 erros preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, arquivo fora desta change. O build emitiu o aviso de chunk acima de 500 kB, sem falhar. Não se afirma que a suíte completa do repositório ou a API irmã tenham sido verificadas nesta change.

Após alinhar `REAGENDADO` ao tom neutro previsto no design durante a redação deste guia, o teste direcionado `patient-package-history.integration.test.tsx` passou novamente (9/9), e `npm run build`, lint do componente alterado e validação OpenSpec estrita também passaram. A suíte de 27 testes não foi repetida após esse ajuste exclusivamente visual.

A revisão visual renderizou os componentes reais em uma prévia estática local, com capturas em 1280px e 375px: paciente ativo/inativo, nome e descrição extensos, histórico dentro da edição e lista de seis estados. O layout manteve texto e ações legíveis, com rolagem vertical quando o conteúdo excede a altura. A prévia e sua configuração temporária foram removidas. Esta evidência cobre o layout dos componentes com dados simulados; não substitui uma inspeção manual integrada com a API em execução. Os nomes, datas e totais das imagens de referência nunca foram fixados no código.

**Critério de manutenção deste guia:** ao alterar esses componentes, atualize os trechos “Hoje”, os links de linha e a seção de verificação. Os blocos “Antes (HEAD)” documentam especificamente a base desta change e não devem ser confundidos com o estado corrente após um futuro commit.

