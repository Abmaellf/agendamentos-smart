# Implementação da change selecionar-unidade-da-agenda-pelo-admin

Guia técnico da implementação no frontend. Referência histórica: commit **d82d8ff** (merge **162a71b**); “antes” é o pai de d82d8ff. Estado atual consultado em **19/12/2026**, HEAD **e42748b**. Os números de linha aparecem junto ao caminho do arquivo, nunca à esquerda dos blocos de código. Depois da change, a página e seu README receberam outras alterações; os trechos “hoje” vêm do checkout atual.

## 1. Requisito e escopo

Em /appointments, ADMIN pode escolher a **unidade da clínica autenticada** que deseja exibir. O seletor aparece no topo entre a navegação do calendário e o botão de agendamento por pacote em tela ampla; no topo compacto ele continua acessível. A agenda usa a unidade escolhida para consulta, nome visível e contexto de horário. A data permanece. BASIC continua na activeUnitId e não recebe o controle.

A [proposal](../openspec/changes/selecionar-unidade-da-agenda-pelo-admin/proposal.md) esclarece que “escolher a clínica” foi interpretado como escolher uma unidade (Matriz/Filial) da própria clínica. A identidade operacional atual contém um tenant; alternar tenants exigiria contrato e change separados. A seleção só muda a visualização da agenda: não altera a sessão, a URL, uma preferência persistida nem as opções internas dos diálogos de criação. A autorização de unitId continua no backend.

Artefatos de planejamento: [design](../openspec/changes/selecionar-unidade-da-agenda-pelo-admin/design.md), [tarefas](../openspec/changes/selecionar-unidade-da-agenda-pelo-admin/tasks.md), [delta da casca](../openspec/changes/selecionar-unidade-da-agenda-pelo-admin/specs/application-shell-baseline/spec.md) e [delta da agenda](../openspec/changes/selecionar-unidade-da-agenda-pelo-admin/specs/weekly-appointments/spec.md).

## 2. Arquivos e pontos de entrada

| Papel | Arquivo na raiz do frontend | Linhas atuais |
| --- | --- | --- |
| Contexto novo | src/_layout/agenda-unit-context.tsx | 1–104 |
| Provider no layout | src/_layout/app.tsx | 8, 42–79 |
| Botão e dropdown | src/components/AppTopbar/index.tsx | 5–32, 77–78, 224–283 |
| Cache do catálogo | src/features/appointments/api/appointments.ts | 53–58 |
| Consulta e visualização | src/features/appointments/pages/appointments-page.tsx | 18, 153–185, 203–215, 241–259, 311–313, 412–464, 558–603, 1216–1218 |
| Teste do topbar | src/components/__tests__/app-topbar.test.tsx | 7–29, 41–117 |
| Teste integrado novo | src/features/appointments/__tests__/agenda-unit-selection.integration.test.tsx | 1–319 |
| Documentação do layout | src/_layout/README.md | 14, 27, 45 |
| Documentação dos componentes | src/components/README.md | 36–39 |
| Documentação da agenda | src/features/appointments/README.md | 60–71, 118–119 |

Todos os caminhos da tabela são relativos à raiz do frontend. O commit também criou proposal.md, design.md, tasks.md, .openspec.yaml e os dois deltas OpenSpec dentro de openspec/changes/selecionar-unidade-da-agenda-pelo-admin/.

## 3. Passo a passo da implementação

### 3.1. Criar o estado compartilhado da unidade

**Criar em src/_layout/agenda-unit-context.tsx:1–104.** O arquivo não existia antes de d82d8ff. Código completo atual:

**Novo arquivo completo — src/_layout/agenda-unit-context.tsx:1–104.**

```tsx
import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from 'react'

import type { AppointmentSession, UnitOption } from '@/@types/appointment'
import {
  useGetAppointmentSessionQuery,
  useGetUnitsQuery,
} from '@/features/appointments/api/appointments'

interface AgendaUnitContextValue {
  sessionQuery: {
    data?: AppointmentSession
    isLoading: boolean
    isError: boolean
    refetch: () => unknown
  }
  unitsQuery: {
    data?: UnitOption[]
    isLoading: boolean
    isError: boolean
    refetch: () => unknown
  }
  unitOptions: UnitOption[]
  selectedUnitId: string | undefined
  selectedUnitName: string | undefined
  selectUnit: (unitId: string) => void
}

const AgendaUnitContext = createContext<AgendaUnitContextValue | undefined>(
  undefined,
)

export function AgendaUnitProvider({
  enabled,
  children,
}: PropsWithChildren<{ enabled: boolean }>) {
  const sessionQuery = useGetAppointmentSessionQuery(undefined, {
    skip: !enabled,
  })
  const session = sessionQuery.data
  const sessionKey = session
    ? `${session.tenantId}:${session.user.id}:${session.user.role}`
    : undefined
  const unitsQuery = useGetUnitsQuery(sessionKey, {
    skip: !enabled || !session,
  })
  const unitOptions =
    unitsQuery.data?.filter((unit) => unit.tenantId === session?.tenantId) ?? []
  const [choice, setChoice] = useState<{
    sessionKey: string
    unitId: string
  } | null>(null)
  const requestedUnitId =
    choice && choice.sessionKey === sessionKey
      ? choice.unitId
      : session?.activeUnitId
  const selectedUnitId =
    session?.user.role === 'BASIC'
      ? session.activeUnitId
      : unitOptions.some((unit) => unit.id === requestedUnitId)
        ? requestedUnitId
        : undefined
  const selectedUnitName = unitOptions.find(
    (unit) => unit.id === selectedUnitId,
  )?.name

  function selectUnit(unitId: string) {
    if (
      session?.user.role !== 'ADMIN' ||
      !sessionKey ||
      !unitOptions.some((unit) => unit.id === unitId)
    ) {
      return
    }
    setChoice({ sessionKey, unitId })
  }

  return (
    <AgendaUnitContext.Provider
      value={{
        sessionQuery,
        unitsQuery,
        unitOptions,
        selectedUnitId,
        selectedUnitName,
        selectUnit,
      }}
    >
      {children}
    </AgendaUnitContext.Provider>
  )
}

export function useAgendaUnit() {
  const context = useContext(AgendaUnitContext)
  if (!context) {
    throw new Error('useAgendaUnit must be used inside AgendaUnitProvider')
  }
  return context
}
```

**Leitura por partes.** A interface AgendaUnitContextValue (linhas 14–31) fornece as consultas de sessão e catálogo, opções, unidade atual e função selectUnit. O provider consulta /auth/me somente se enabled (linhas 41–43). A chave tenantId:user.id:role (45–47) é passada a useGetUnitsQuery (48–50); isso separa o cache de unidades por identidade. unitOptions (51–52) remove qualquer entrada cujo tenantId não seja o da sessão, como defesa de apresentação.

choice (53–60) é estado local vinculado à mesma chave de sessão: ao mudar identidade, papel ou tenant, a escolha anterior perde validade. Para BASIC, selectedUnitId é activeUnitId. Para ADMIN, as linhas 61–66 só aceitam a escolha ou activeUnitId se a unidade constar no catálogo. Se a unidade inicial não vier, não há fallback silencioso para a primeira. selectedUnitName (67–69) é derivado da unidade efetiva. selectUnit (71–80) recusa papel diferente de ADMIN e IDs fora das opções; não chama endpoint de atualização de sessão. useAgendaUnit (98–104) exige montagem sob o provider.

### 3.2. Envolver topo e página no mesmo provider

**Atualizar src/_layout/app.tsx:8, 42–79.** Antes, AppTopbar e Outlet eram irmãos apenas sob AppShellDateProvider:

**Antes — src/_layout/app.tsx:41–45 (pai de d82d8ff).**

```tsx
  return (
    <AppShellDateProvider>
      <div className="flex min-h-screen bg-[#f4f8f5] text-[#20382d]">
        <AppSidebar variant="desktop" isCollapsed={isSidebarCollapsed} />
        <div
```

**Antes, fechamento do layout — src/_layout/app.tsx:71–76 (pai de d82d8ff).**

```tsx
          <main className="min-h-[calc(100vh-5rem)] min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </AppShellDateProvider>
```

Hoje, o import foi adicionado na linha 8 e o provider envolve topo e Outlet:

**Hoje — src/_layout/app.tsx:40–80.**

```tsx
  }, [isCompactSidebarOpen])

  return (
    <AppShellDateProvider>
      <AgendaUnitProvider enabled={location.pathname === '/appointments'}>
        <div className="flex min-h-screen bg-[#f4f8f5] text-[#20382d]">
          <AppSidebar variant="desktop" isCollapsed={isSidebarCollapsed} />
          <div
            className="min-w-0 flex-1"
            data-testid="app-content-shell"
            style={
              {
                '--app-sidebar-width': isSidebarCollapsed ? '4.5rem' : '18rem',
              } as CSSProperties
            }
          >
            <AppTopbar
              isSidebarCollapsed={isSidebarCollapsed}
              isCompactSidebarOpen={isCompactSidebarOpen}
              isCompactViewport={compactViewport}
              isAppointmentsRoute={location.pathname === '/appointments'}
              isPlatformRoute={location.pathname.startsWith('/platform/')}
              onToggleSidebar={() =>
                setIsSidebarCollapsed((collapsed) => !collapsed)
              }
              onOpenCompactSidebar={() => setIsCompactSidebarOpen(true)}
            />
            <AppSidebar
              variant="compact"
              isOpen={isCompactSidebarOpen}
              onClose={closeCompactSidebar}
              onNavigate={closeCompactSidebar}
            />
            <main className="min-h-[calc(100vh-5rem)] min-w-0">
              <Outlet />
            </main>
          </div>
        </div>
      </AgendaUnitProvider>
    </AppShellDateProvider>
  )
```

enabled limita a busca própria do provider à rota /appointments. O AppShellDateProvider continua externo e preserva o estado de data; AppTopbar e AppointmentsPage consomem o mesmo selectedUnitId. O envolvimento de ambos evita estado divergente entre o nome no botão e os cartões da agenda.

### 3.3. Aceitar a chave de sessão na consulta de unidades

**Atualizar src/features/appointments/api/appointments.ts:53–58.** A URL continua /api/units e a transformação contentOf continua a mesma. O tipo do argumento da query mudou:

**Antes e hoje.** A mudança de void para string | void permite useGetUnitsQuery(sessionKey). Esse argumento altera a chave do cache RTK Query, mas query: () mantém o mesmo pedido HTTP. Chamadas antigas sem argumento continuam válidas.

**Antes — src/features/appointments/api/appointments.ts:53–58 (pai de d82d8ff).**

```typescript
    }),
    getUnits: builder.query<UnitOption[], void>({
      query: () => ({ url: '/api/units' }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<UnitOption>),
      providesTags: ['UnitCatalog'],
```

**Hoje — src/features/appointments/api/appointments.ts:53–58.**

```typescript
    }),
    getUnits: builder.query<UnitOption[], string | void>({
      query: () => ({ url: '/api/units' }),
      transformResponse: (response: unknown) =>
        contentOf(response as CollectionResponse<UnitOption>),
      providesTags: ['UnitCatalog'],
```

### 3.4. Inserir o botão entre calendário e agendamento

**Atualizar src/components/AppTopbar/index.tsx:5–32, 77–78, 224–283.** Os imports adicionam Building2, ChevronDown, useAgendaUnit e componentes DropdownMenu já existentes. Não entrou dependência nova. Antes, o JSX passava do fim da navegação diretamente para as ações:

**Antes — src/components/AppTopbar/index.tsx:207–220 (pai de d82d8ff).**

```tsx
        </nav>
      </div> : null}

      <div
        data-testid={
          isMobileAppointments ? 'appointments-mobile-actions' : undefined
        }
        className={cn(
          'ml-auto flex min-w-0 items-center gap-2',
          isMobileAppointments
            ? 'max-[720px]:order-2 max-[720px]:flex-1 max-[720px]:justify-end'
            : 'max-[720px]:order-2',
        )}
      >
```

Hoje, o contexto é lido em src/components/AppTopbar/index.tsx:77–78:

**Hoje — src/components/AppTopbar/index.tsx:73–79.**

```tsx
    useAppShellDate()
  const { data: session } = useGetAppointmentSessionQuery(undefined, {
    skip: isPlatformRoute,
  })
  const { unitsQuery, unitOptions, selectedUnitId, selectedUnitName, selectUnit } =
    useAgendaUnit()
  const isMobileAppointments = isCompactViewport && isAppointmentsRoute
```

Imports atuais relevantes, src/components/AppTopbar/index.tsx:3–32:

**Hoje — src/components/AppTopbar/index.tsx:3–32.**

```tsx
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useGetAppointmentSessionQuery } from '@/features/appointments/api/appointments'
import { useAgendaUnit } from '@/_layout/agenda-unit-context'
import { useAppShellDate } from '@/_layout/app-shell-context'
import { PackageAppointmentDialog } from '@/features/packages/components/package-appointment-dialog'

import AccountMenu from '../account-menu'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { cn } from '@/lib/utils'
```

Controle completo atual, src/components/AppTopbar/index.tsx:224–283:

**Hoje — src/components/AppTopbar/index.tsx:224–283.**

```tsx
      {isAppointmentsRoute && session?.user.role === 'ADMIN' ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              aria-label="Escolher unidade da agenda"
              title={selectedUnitName ?? 'Unidade inicial indisponível'}
              data-testid="agenda-unit-trigger"
              className="h-11 max-w-64 min-w-0 shrink-0 rounded-xl border-[#dce8e1] bg-white px-3 text-[#20382d] shadow-sm hover:bg-[#edf8f2] hover:text-[#143f32] max-[720px]:order-4 max-[720px]:w-full max-[720px]:max-w-none"
            >
              <Building2 aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">
                {selectedUnitName
                  ? `Unidade: ${selectedUnitName}`
                  : unitsQuery.isError
                    ? 'Unidades indisponíveis'
                    : unitsQuery.isLoading
                      ? 'Carregando unidades...'
                      : 'Unidade inicial indisponível'}
              </span>
              <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            aria-label="Unidades da agenda"
            className="w-[min(18rem,calc(100vw-2rem))]"
          >
            <DropdownMenuLabel>Unidade da agenda</DropdownMenuLabel>
            {unitsQuery.isError ? (
              <>
                <DropdownMenuItem disabled>
                  Não foi possível carregar as unidades.
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void unitsQuery.refetch()}>
                  Tentar novamente
                </DropdownMenuItem>
              </>
            ) : unitsQuery.isLoading ? (
              <DropdownMenuItem disabled>Carregando unidades...</DropdownMenuItem>
            ) : unitOptions.length ? (
              <DropdownMenuRadioGroup
                value={selectedUnitId ?? ''}
                onValueChange={selectUnit}
              >
                {unitOptions.map((unit) => (
                  <DropdownMenuRadioItem key={unit.id} value={unit.id}>
                    {unit.name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            ) : (
              <DropdownMenuItem disabled>
                Nenhuma unidade disponível.
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
```

A renderização exige rota /appointments e sessão ADMIN. O calendário termina na linha 222; o seletor ocupa 224–283; o contêiner de ações começa em 285. O botão traz nome acessível, título e nome da unidade visível; o texto pode ser truncado, preservando o title. DropdownMenuRadioGroup informa opção selecionada por aria-checked e entrega a escolha a selectUnit. Erro de catálogo mostra refetch; carregamento e catálogo vazio têm mensagens específicas. As classes max-[720px]:order-4, w-full e max-w-none colocam o seletor em linha acessível no layout compacto; o menu usa largura limitada à viewport. Para BASIC ou fora da agenda, o JSX não monta o controle. A ação de pacote após o seletor conserva seu próprio contexto de criação.

### 3.5. Passar a unidade escolhida para a consulta da agenda

**Atualizar src/features/appointments/pages/appointments-page.tsx:18, 153–185.** Antes, a página buscava sessão e unidades por conta própria e usava activeUnitId para GET /api/appointments:

**Antes — src/features/appointments/pages/appointments-page.tsx:141–158 (pai de d82d8ff).**

```tsx
  const sessionQuery = useGetAppointmentSessionQuery()
  const session = sessionQuery.data
  const unitsQuery = useGetUnitsQuery(undefined, { skip: !session })
  const activeUnit = unitsQuery.data?.find(
    (unit) => unit.id === session?.activeUnitId,
  )
  const appointmentsQuery = useGetAppointmentsQuery(
    {
      unitId: session?.activeUnitId ?? '',
      from: weekStart.toISOString(),
      to: weekEnd.toISOString(),
    },
    { skip: !session },
  )

  const loading = sessionQuery.isLoading || appointmentsQuery.isLoading
  const failed = sessionQuery.isError || appointmentsQuery.isError
  const appointments = appointmentsQuery.data ?? []
```

Hoje, os dados vêm do contexto compartilhado:

**Hoje — src/features/appointments/pages/appointments-page.tsx:153–185.**

```tsx
  const { sessionQuery, unitsQuery, unitOptions, selectedUnitId, selectedUnitName } =
    useAgendaUnit()
  const session = sessionQuery.data
  const activeUnit = unitOptions.find(
    (unit) => unit.id === selectedUnitId,
  )
  const appointmentsQuery = useGetAppointmentsQuery(
    {
      unitId: selectedUnitId ?? '',
      from: weekStart.toISOString(),
      to: weekEnd.toISOString(),
    },
    { skip: !selectedUnitId },
  )

  const adminCatalogLoading =
    session?.user.role === 'ADMIN' && unitsQuery.isLoading
  const adminCatalogFailed =
    session?.user.role === 'ADMIN' && unitsQuery.isError
  const unitUnavailable =
    session?.user.role === 'ADMIN' &&
    !adminCatalogLoading &&
    !adminCatalogFailed &&
    !selectedUnitId
  const loading =
    sessionQuery.isLoading ||
    adminCatalogLoading ||
    (Boolean(selectedUnitId) &&
      appointmentsQuery.isFetching &&
      !appointmentsQuery.currentData)
  const failed =
    sessionQuery.isError || adminCatalogFailed || appointmentsQuery.isError
  const appointments = appointmentsQuery.currentData ?? []
```

selectedUnitId integra a chave da consulta junto de from/to. skip impede o pedido enquanto não há unidade efetiva. Para ADMIN, isso ocorre até a confirmação no catálogo. O intervalo semanal continua associado a selectedDate. activeUnit é procurada nas opções autorizadas e fornece timeZone para getCurrentHourContext (src/features/appointments/pages/appointments-page.tsx:215–221). Os estados adminCatalogLoading, adminCatalogFailed e unitUnavailable distinguem espera, erro e activeUnitId ausente. currentData, em vez de data, impede que o cache da consulta anterior apareça com o nome da nova unidade. O useMemo de weekStart/weekEnd nas linhas 147–151 foi acrescentado depois da change.

### 3.6. Invalidar interações da unidade anterior

**Atualizar src/features/appointments/pages/appointments-page.tsx:203–215, 241–259 e 310–313.** Antes, a expansão da hora só era reiniciada por hora ou data:

**Antes — src/features/appointments/pages/appointments-page.tsx:212–214 (pai de d82d8ff).**

```tsx
  useEffect(() => {
    setExpandedHourKey(null)
  }, [currentHourKey, selectedDate])
```

Hoje, unidade também é dependência da limpeza:

**Hoje — src/features/appointments/pages/appointments-page.tsx:241–259.**

```tsx
  useEffect(() => {
    setExpandedHourKey(null)
  }, [currentHourKey, selectedDate, selectedUnitId])

  useEffect(() => {
    setSelectedAppointment(null)
    setActionFeedback(null)
    setSelectedCell(null)
  }, [selectedUnitId])

  const sessionKey = session
    ? `${session.tenantId}:${session.user.id}:${session.user.role}`
    : ''
  const agendaDate = selectedDate.getTime()
  const cellContextIsCurrent =
    selectedCell?.unitId === selectedUnitId &&
    selectedCell?.agendaDate === agendaDate &&
    selectedCell?.sessionKey === sessionKey

```

selectedAppointment e actionFeedback são limpos na troca. selectedCell e a verificação de unitId/data/sessão mostradas nesse trecho foram acrescentadas pelo fluxo posterior de agendamento por célula; não são parte original do commit d82d8ff, mas hoje também impedem contexto de célula obsoleto.

Antes, a chave da ação da hora usava activeUnitId da sessão em src/features/appointments/pages/appointments-page.tsx:259–262:

**Antes — src/features/appointments/pages/appointments-page.tsx:259–262 (pai de d82d8ff).**

```tsx
      })),
    [dayColumnWidth, weeklyGrid],
  )
  const selectedDayKey = format(selectedDate, 'yyyy-MM-dd')
```

Hoje usa selectedUnitId em src/features/appointments/pages/appointments-page.tsx:310–313:

**Hoje — src/features/appointments/pages/appointments-page.tsx:310–313.**

```tsx
  const selectedDayKey = format(selectedDate, 'yyyy-MM-dd')
  actionContextRef.current = selectedUnitId && currentHour
    ? `${selectedUnitId}-${selectedDayKey}-${currentHourKey}`
    : null
```

A chave une unidade, dia e hora. A resposta de uma ação assíncrona só atualiza a interface quando actionContextRef ainda coincide com o contexto do pedido, impedindo feedback atrasado após uma troca.

### 3.7. Corrigir retry e ações da hora corrente

**Atualizar src/features/appointments/pages/appointments-page.tsx:412–464.** Antes, retry repetia sessão e agenda, e a mutação da hora recebia activeUnitId:

**Antes — src/features/appointments/pages/appointments-page.tsx:363–406 (pai de d82d8ff).**

```tsx
  function retry() {
    void sessionQuery.refetch()
    if (session) void appointmentsQuery.refetch()
  }

  function openAppointmentDetails(appointment: Appointment) {
    setSelectedAppointment(appointment)
  }

  async function startAllInCurrentHour() {
    if (!session || !currentHour || !activeUnit || startCurrentHourState.isLoading) {
      return
    }

    const requestContext = actionContextRef.current
    setActionFeedback(null)

    try {
      const result = await startCurrentHour({
        unitId: session.activeUnitId,
        hourStart: currentHour.hourStart,
      }).unwrap()
      if (actionContextRef.current !== requestContext) return
      setExpandedHourKey(null)
      try {
        await appointmentsQuery.refetch().unwrap()
        setActionFeedback({
          tone: 'success',
          message:
            result.updatedCount > 0
              ? `${result.updatedCount} atendimento${result.updatedCount === 1 ? '' : 's'} iniciado${result.updatedCount === 1 ? '' : 's'}${result.skippedCount > 0 ? `; ${result.skippedCount} agendamento${result.skippedCount === 1 ? '' : 's'} não alterado${result.skippedCount === 1 ? '' : 's'}` : ''}.`
              : 'Nenhum agendamento foi iniciado.',
        })
      } catch {
        setActionFeedback({
          tone: 'error',
          message:
            'Atendimentos iniciados; não foi possível atualizar a agenda.',
        })
      }
    } catch (error) {
      if (actionContextRef.current !== requestContext) return
      setExpandedHourKey(null)
      setActionFeedback({ tone: 'error', message: startCurrentHourErrorMessage(error) })
```

Hoje:

**Hoje — src/features/appointments/pages/appointments-page.tsx:412–464.**

```tsx
    void sessionQuery.refetch()
    if (session) void unitsQuery.refetch()
    if (selectedUnitId) void appointmentsQuery.refetch()
  }

  function openAppointmentDetails(appointment: Appointment) {
    setSelectedAppointment(appointment)
  }

  async function startAllInCurrentHour() {
    if (!selectedUnitId || !currentHour || !activeUnit || startCurrentHourState.isLoading) {
      return
    }

    const requestContext = actionContextRef.current
    setActionFeedback(null)

    try {
      const result = await startCurrentHour({
        unitId: selectedUnitId,
        hourStart: currentHour.hourStart,
      }).unwrap()
      if (actionContextRef.current !== requestContext) return
      setExpandedHourKey(null)
      try {
        await appointmentsQuery.refetch().unwrap()
        setActionFeedback({
          unitId: selectedUnitId,
          tone: 'success',
          message:
            result.updatedCount > 0
              ? `${result.updatedCount} atendimento${result.updatedCount === 1 ? '' : 's'} iniciado${result.updatedCount === 1 ? '' : 's'}${result.skippedCount > 0 ? `; ${result.skippedCount} agendamento${result.skippedCount === 1 ? '' : 's'} não alterado${result.skippedCount === 1 ? '' : 's'}` : ''}.`
              : 'Nenhum agendamento foi iniciado.',
        })
      } catch {
        setActionFeedback({
          unitId: selectedUnitId,
          tone: 'error',
          message:
            'Atendimentos iniciados; não foi possível atualizar a agenda.',
        })
      }
    } catch (error) {
      if (actionContextRef.current !== requestContext) return
      setExpandedHourKey(null)
      setActionFeedback({
        unitId: selectedUnitId,
        tone: 'error',
        message: startCurrentHourErrorMessage(error),
      })
    }
  }

```

retry pode refazer catálogo e agenda. A mutação usa selectedUnitId e só inicia se unidade, fuso e hora válidos estiverem disponíveis. O feedback agora contém unitId. O refetch da agenda após sucesso segue a chave da unidade visível; respostas tardias da ação são descartadas pela comparação de contexto. O useMemo da hora em src/features/appointments/pages/appointments-page.tsx:215–221 passa a usar o fuso da unidade escolhida.

### 3.8. Ajustar vazio, erro, nome e detalhes

**Atualizar src/features/appointments/pages/appointments-page.tsx:558–603 e 1216–1218.** Antes, não havia alerta de unidade inicial ausente nem vínculo de feedback/detalhes ao unitId:

**Antes — src/features/appointments/pages/appointments-page.tsx:503–534 (pai de d82d8ff).**

```tsx
        {actionFeedback ? (
          <Alert
            role="status"
            className={cn(
              feedbackPanelClassName,
              actionFeedback.tone === 'success'
                ? 'border-[#b7e8d0] bg-[#f0fcf6]'
                : 'border-destructive/20',
            )}
          >
            {actionFeedback.tone === 'success' ? (
              <CheckCircle2 aria-hidden="true" className="text-brand" />
            ) : (
              <CircleAlert aria-hidden="true" className="text-destructive" />
            )}
            <AlertTitle>{actionFeedback.message}</AlertTitle>
          </Alert>
        ) : null}

        {!loading && !failed && !hasVisibleAppointments ? (
          <Card className={`${feedbackPanelClassName} gap-0 shadow-none`}>
            <CardContent className="p-0 text-center">
              {isCompactViewport
                ? 'Nenhum agendamento neste dia.'
                : 'Nenhum agendamento nesta semana.'}
            </CardContent>
          </Card>
        ) : null}

        {!loading && !failed ? (
          <section
            aria-label={isCompactViewport ? 'Agenda do dia' : 'Agenda semanal'}
```

**Antes, diálogo de detalhes — src/features/appointments/pages/appointments-page.tsx:1106–1108 (pai de d82d8ff).**

```tsx
      <AppointmentDetailsDialog
        appointment={selectedAppointment}
        open={selectedAppointment !== null}
```

Hoje:

**Hoje — src/features/appointments/pages/appointments-page.tsx:558–603.**

```tsx
        {unitUnavailable ? (
          <Alert className={feedbackPanelClassName}>
            <CircleAlert aria-hidden="true" className="text-destructive" />
            <AlertTitle>Unidade inicial indisponível.</AlertTitle>
            <AlertDescription>
              Escolha uma unidade autorizada no topo para visualizar a agenda.
            </AlertDescription>
          </Alert>
        ) : null}

        {actionFeedback && actionFeedback.unitId === selectedUnitId ? (
          <Alert
            role="status"
            className={cn(
              feedbackPanelClassName,
              actionFeedback.tone === 'success'
                ? 'border-[#b7e8d0] bg-[#f0fcf6]'
                : 'border-destructive/20',
            )}
          >
            {actionFeedback.tone === 'success' ? (
              <CheckCircle2 aria-hidden="true" className="text-brand" />
            ) : (
              <CircleAlert aria-hidden="true" className="text-destructive" />
            )}
            <AlertTitle>{actionFeedback.message}</AlertTitle>
          </Alert>
        ) : null}

        {!loading && !failed && !unitUnavailable && !hasVisibleAppointments ? (
          <Card className={`${feedbackPanelClassName} gap-0 shadow-none`}>
            <CardContent className="p-0 text-center">
              {selectedUnitName ? `${selectedUnitName}: ` : null}
              {isCompactViewport
                ? 'Nenhum agendamento neste dia.'
                : 'Nenhum agendamento nesta semana.'}
            </CardContent>
          </Card>
        ) : null}

        {!loading && !failed && !unitUnavailable ? (
          <section
            aria-label={`${isCompactViewport ? 'Agenda do dia' : 'Agenda semanal'}${selectedUnitName ? ` - ${selectedUnitName}` : ''}`}
            data-testid="weekly-appointments"
            data-agenda-mode={isCompactViewport ? 'day' : 'week'}
            className="mx-4 mt-3 overflow-hidden rounded-2xl border border-[#dfe9ef] bg-white shadow-[0_8px_24px_rgb(40_72_91_/_8%)]"
```

**Hoje — src/features/appointments/pages/appointments-page.tsx:1216–1218.**

```tsx
      <AppointmentDetailsDialog
        appointment={selectedAppointment?.unitId === selectedUnitId ? selectedAppointment : null}
        open={Boolean(selectedAppointment && selectedAppointment.unitId === selectedUnitId)}
```

Se activeUnitId não constar no catálogo do ADMIN, a página pede uma escolha explícita no topo. O estado vazio inclui selectedUnitName; a grade recebe esse nome no aria-label. Grade e cartões não são renderizados enquanto houver carregamento, erro ou unidade indisponível. actionFeedback só aparece quando seu unitId coincide com o selecionado. O diálogo de detalhes recebe null e fecha quando o agendamento selecionado é de outra unidade, inclusive antes de o efeito de limpeza executar.

### 3.9. Cobrir topo e agenda com testes

**Atualizar src/components/__tests__/app-topbar.test.tsx:7–29 e 41–117.** Antes, o helper de renderização só montava AppShellDateProvider:

**Antes — src/components/__tests__/app-topbar.test.tsx:6–25 (pai de d82d8ff).**

```tsx
import { AppShellDateProvider } from '@/_layout/app-shell-context'
import { AppTopbar } from '@/components/AppTopbar'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

function renderTopbar(
  options: Partial<React.ComponentProps<typeof AppTopbar>> = {},
) {
  return renderWithProviders(
    <AppShellDateProvider>
      <AppTopbar
        isSidebarCollapsed={false}
        isCompactSidebarOpen={false}
        isCompactViewport={false}
        onToggleSidebar={vi.fn()}
        onOpenCompactSidebar={vi.fn()}
        {...options}
      />
    </AppShellDateProvider>,
  )
```

Hoje também monta o novo provider:

**Hoje — src/components/__tests__/app-topbar.test.tsx:6–29.**

```tsx
import { AppShellDateProvider } from '@/_layout/app-shell-context'
import { AgendaUnitProvider } from '@/_layout/agenda-unit-context'
import { AppTopbar } from '@/components/AppTopbar'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'
import { basicSession, units } from '@/test/builders/appointment'

function renderTopbar(
  options: Partial<React.ComponentProps<typeof AppTopbar>> = {},
) {
  return renderWithProviders(
    <AppShellDateProvider>
      <AgendaUnitProvider enabled={options.isAppointmentsRoute ?? false}>
        <AppTopbar
          isSidebarCollapsed={false}
          isCompactSidebarOpen={false}
          isCompactViewport={false}
          onToggleSidebar={vi.fn()}
          onOpenCompactSidebar={vi.fn()}
          {...options}
        />
      </AgendaUnitProvider>
    </AppShellDateProvider>,
  )
```

Os cinco cenários novos de src/components/__tests__/app-topbar.test.tsx:41–117 são:

**Hoje — src/components/__tests__/app-topbar.test.tsx:41–117.**

```tsx
  it('oferece o seletor de unidade entre calendário e agendamento para ADMIN', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units = [
      ...units,
      { ...units[0], id: 'unit-b', name: 'Filial Norte' },
    ]
    renderTopbar({ isAppointmentsRoute: true })

    const trigger = await screen.findByTestId('agenda-unit-trigger')
    await waitFor(() =>
      expect(trigger).toHaveTextContent('Unidade: Unidade Centro'),
    )
    const dateNavigation = screen.getByRole('navigation', {
      name: 'Navegação de data da agenda',
    })
    const appointmentAction = await screen.findByRole('button', {
      name: /agendamento de pacotes/i,
    })
    expect(
      dateNavigation.compareDocumentPosition(trigger) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      trigger.compareDocumentPosition(appointmentAction) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    trigger.focus()
    await user.keyboard('{Enter}')
    expect(
      await screen.findByRole('menuitemradio', { name: 'Unidade Centro' }),
    ).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('menuitemradio', { name: 'Filial Norte' }))
    expect(trigger).toHaveTextContent('Unidade: Filial Norte')
  })

  it('não oferece troca de unidade para BASIC ou fora da agenda', async () => {
    renderTopbar()
    expect(screen.queryByTestId('agenda-unit-trigger')).not.toBeInTheDocument()
  })

  it('não oferece troca de unidade ao BASIC na agenda', async () => {
    apiScenario.session = basicSession
    renderTopbar({ isAppointmentsRoute: true })
    expect(await screen.findByRole('button', { name: /agendamento de pacotes/i })).toBeVisible()
    expect(screen.queryByTestId('agenda-unit-trigger')).not.toBeInTheDocument()
  })

  it('não apresenta uma unidade de outro tenant no seletor da agenda', async () => {
    const user = userEvent.setup()
    apiScenario.catalogs.units = [
      ...units,
      { ...units[0], id: 'unit-other', name: 'Outra clínica', tenantId: 'tenant-b' },
    ]
    renderTopbar({ isAppointmentsRoute: true })

    await user.click(await screen.findByTestId('agenda-unit-trigger'))
    expect(await screen.findByRole('menuitemradio', { name: 'Unidade Centro' })).toBeVisible()
    expect(screen.queryByRole('menuitemradio', { name: 'Outra clínica' })).not.toBeInTheDocument()
  })

  it('permite repetir a consulta das unidades no topo compacto', async () => {
    const user = userEvent.setup()
    apiScenario.catalogErrors.units = 503
    renderTopbar({ isAppointmentsRoute: true, isCompactViewport: true })

    const trigger = await screen.findByTestId('agenda-unit-trigger')
    expect(trigger).toHaveClass('max-[720px]:order-4', 'max-[720px]:w-full')
    trigger.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Não foi possível carregar as unidades.')).toBeVisible()
    apiScenario.catalogErrors.units = undefined
    await user.click(screen.getByRole('menuitem', { name: 'Tentar novamente' }))
    await user.click(trigger)
    expect(await screen.findByRole('menuitemradio', { name: 'Unidade Centro' })).toBeVisible()
  })

```

Eles verificam a ordem do DOM entre calendário e ação de pacote, abertura por teclado, aria-checked, troca de nome, ausência para BASIC e outras rotas, filtragem de outro tenant e retry com o topo compacto. Antes, o primeiro teste após beforeEach verificava somente a data compartilhada (linha 37 do pai de d82d8ff).

**Criar src/features/appointments/__tests__/agenda-unit-selection.integration.test.tsx:1–319.** O arquivo não existia antes do commit. Conteúdo integral atual:

**Novo teste integrado completo — src/features/appointments/__tests__/agenda-unit-selection.integration.test.tsx:1–319.**

```tsx
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'

import { useAgendaUnit } from '@/_layout/agenda-unit-context'
import { AppLayout } from '@/_layout/app'
import { baseApi } from '@/lib/base-api'
import { basicSession, units } from '@/test/builders/appointment'
import { renderWithProviders } from '@/test/render'
import { apiScenario, server } from '@/test/server'

import { AppointmentsPage } from '../pages/appointments-page'

const secondUnit = {
  ...units[0],
  id: 'unit-b',
  name: 'Filial Norte',
}

function renderAgenda(withUnitHarness = false) {
  return renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route
          path="/appointments"
          element={
            <>
              {withUnitHarness ? <UnitHarness /> : null}
              <AppointmentsPage />
            </>
          }
        />
      </Route>
    </Routes>,
  )
}

function UnitHarness() {
  const { selectUnit } = useAgendaUnit()
  return <button onClick={() => selectUnit('unit-b')}>Troca de teste</button>
}

async function chooseSecondUnit(user: ReturnType<typeof userEvent.setup>) {
  const trigger = await screen.findByTestId('agenda-unit-trigger')
  await waitFor(() => expect(trigger).toHaveTextContent('Unidade Centro'))
  await user.click(trigger)
  await user.click(screen.getByRole('menuitemradio', { name: 'Filial Norte' }))
  await waitFor(() => expect(trigger).toHaveTextContent('Filial Norte'))
}

describe('seleção da unidade exibida na agenda', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-08-13T16:30:00.000Z'))
    apiScenario.catalogs.units = [...units, secondUnit]
    server.use(
      http.get('http://localhost:8080/api/appointments', ({ request }) => {
        const params = new URL(request.url).searchParams
        apiScenario.appointmentQueries.push(params)
        const appointments = apiScenario.appointments.filter(
          (appointment) => appointment.unitId === params.get('unitId'),
        )
        if (apiScenario.appointmentErrorStatus) {
          return HttpResponse.json(
            {},
            { status: apiScenario.appointmentErrorStatus },
          )
        }
        return HttpResponse.json({ content: appointments })
      }),
    )
  })

  afterEach(() => vi.useRealTimers())

  it('consulta a nova unidade sem mudar a data e usa seu contexto na ação da hora', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-b',
        unitId: 'unit-b',
        patient: { id: 'patient-b', name: 'Bia Paciente' },
        startsAt: '2026-08-13T16:00:00.000Z',
        status: 'FALTA',
      },
    ]
    renderAgenda()

    expect(await screen.findByTestId('appointment-appointment-a')).toBeVisible()
    const firstQuery = apiScenario.appointmentQueries[0]
    const dateBefore = screen.getByLabelText('Selecionar data da agenda')
    const selectedDate = (dateBefore as HTMLInputElement).value
    await chooseSecondUnit(user)

    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar data da agenda')).toHaveValue(
      selectedDate,
    )
    expect(screen.getByTestId('weekly-appointments')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Filial Norte'),
    )
    expect(
      apiScenario.appointmentQueries[
        apiScenario.appointmentQueries.length - 1
      ]?.get('unitId'),
    ).toBe('unit-b')
    expect(
      apiScenario.appointmentQueries[
        apiScenario.appointmentQueries.length - 1
      ]?.get('from'),
    ).toBe(firstQuery?.get('from'))
    expect(
      apiScenario.appointmentQueries[
        apiScenario.appointmentQueries.length - 1
      ]?.get('to'),
    ).toBe(firstQuery?.get('to'))

    await user.click(await screen.findByTestId('start-current-hour-toggle'))
    await user.click(screen.getByTestId('start-current-hour-action'))
    await waitFor(() =>
      expect(
        apiScenario.startCurrentHourRequests[
          apiScenario.startCurrentHourRequests.length - 1
        ]?.unitId,
      ).toBe('unit-b'),
    )
  })

  it('mostra o estado vazio da unidade escolhida', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
    ]
    renderAgenda()
    expect(await screen.findByTestId('appointment-appointment-a')).toBeVisible()
    await chooseSecondUnit(user)

    expect(
      await screen.findByText('Filial Norte: Nenhum agendamento nesta semana.'),
    ).toBeVisible()
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
  })

  it('ignora resposta atrasada e fecha detalhes da unidade anterior', async () => {
    const user = userEvent.setup()
    const appointmentA = {
      ...apiScenario.createdAppointment,
      id: 'appointment-a',
      startsAt: '2026-08-13T16:00:00.000Z',
    }
    const appointmentB = {
      ...apiScenario.createdAppointment,
      id: 'appointment-b',
      unitId: 'unit-b',
      patient: { id: 'patient-b', name: 'Bia Paciente' },
      startsAt: '2026-08-13T16:00:00.000Z',
    }
    apiScenario.appointments = [appointmentA, appointmentB]
    let lateResponseFinished = false
    server.use(
      http.get(
        'http://localhost:8080/api/appointments',
        async ({ request }) => {
          const params = new URL(request.url).searchParams
          apiScenario.appointmentQueries.push(params)
          if (params.get('unitId') === 'unit-a') {
            await delay(120)
            lateResponseFinished = true
            return HttpResponse.json({ content: [appointmentA] })
          }
          return HttpResponse.json({ content: [appointmentB] })
        },
      ),
    )
    renderAgenda()
    await waitFor(() =>
      expect(apiScenario.appointmentQueries[0]?.get('unitId')).toBe('unit-a'),
    )
    await chooseSecondUnit(user)
    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
    await waitFor(() => expect(lateResponseFinished).toBe(true))
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
  })

  it('fecha detalhes abertos ao mudar o contexto da unidade', async () => {
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-b',
        unitId: 'unit-b',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
    ]
    renderAgenda(true)
    fireEvent.click(await screen.findByTestId('appointment-appointment-a'))
    expect(
      await screen.findByRole('dialog', { name: /detalhes do agendamento/i }),
    ).toBeVisible()

    fireEvent.click(screen.getByText('Troca de teste'))
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: /detalhes do agendamento/i }),
      ).not.toBeInTheDocument(),
    )
    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
  })

  it('não mantém cartões antigos quando a nova consulta falha e permite repetir', async () => {
    const user = userEvent.setup()
    apiScenario.appointments = [
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-a',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
      {
        ...apiScenario.createdAppointment,
        id: 'appointment-b',
        unitId: 'unit-b',
        startsAt: '2026-08-13T16:00:00.000Z',
      },
    ]
    renderAgenda()
    expect(await screen.findByTestId('appointment-appointment-a')).toBeVisible()
    apiScenario.appointmentErrorStatus = 503
    await chooseSecondUnit(user)

    expect(
      await screen.findByText('Não foi possível carregar a agenda.'),
    ).toBeVisible()
    expect(
      screen.queryByTestId('appointment-appointment-a'),
    ).not.toBeInTheDocument()
    apiScenario.appointmentErrorStatus = null
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByTestId('appointment-appointment-b')).toBeVisible()
  })

  it('não escolhe outra unidade se a unidade inicial não vier no catálogo', async () => {
    apiScenario.session = {
      ...apiScenario.session,
      activeUnitId: 'unit-missing',
    }
    renderAgenda()

    expect(
      await screen.findByText('Unidade inicial indisponível.'),
    ).toBeVisible()
    expect(apiScenario.appointmentQueries).toHaveLength(0)
    expect(screen.getByTestId('agenda-unit-trigger')).toHaveTextContent(
      'Unidade inicial indisponível',
    )
  })

  it('mantém BASIC na unidade da sessão sem oferecer seleção', async () => {
    apiScenario.session = basicSession
    renderAgenda()

    expect(await screen.findByTestId('weekly-appointments')).toBeVisible()
    expect(screen.queryByTestId('agenda-unit-trigger')).not.toBeInTheDocument()
    expect(screen.getByTestId('weekly-appointments')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Unidade Centro'),
    )
    await waitFor(() =>
      expect(
        apiScenario.appointmentQueries[
          apiScenario.appointmentQueries.length - 1
        ]?.get('unitId'),
      ).toBe('unit-a'),
    )
  })

  it('reinicia a escolha quando a identidade da sessão muda', async () => {
    const user = userEvent.setup()
    const { store } = renderAgenda()
    await chooseSecondUnit(user)
    apiScenario.session = {
      ...apiScenario.session,
      user: { ...apiScenario.session.user, id: 'other-admin' },
    }
    store.dispatch(baseApi.util.invalidateTags(['Session']))

    await waitFor(() =>
      expect(screen.getByTestId('agenda-unit-trigger')).toHaveTextContent(
        'Unidade Centro',
      ),
    )
    expect(screen.getByTestId('weekly-appointments')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Unidade Centro'),
    )
  })
})
```

O teste monta AppLayout e AppointmentsPage na rota real, com MSW. As linhas 22–75 preparam duas unidades, um helper para trocar unidade e um handler que registra unitId e filtra respostas simuladas. Os oito cenários começam nas linhas 77, 140, 161, 204, 233, 264, 280 e 299: nova unidade/período/ação da hora, vazio, resposta fora de ordem, fechamento de detalhes, falha e retry, unidade inicial ausente, BASIC e troca de identidade. MSW confirma o fluxo do frontend, não o serviço HTTP em execução.

### 3.10. Atualizar os READMEs dos módulos

**src/_layout/README.md:14, 27 e 45.** Antes mencionava só o estado de data e não listava agenda-unit-context.tsx. Hoje explica o estado de unidade local, a consulta ao catálogo, a reinicialização por identidade e que a autorização continua na API.

**src/components/README.md:36–39.** Antes descrevia AppTopbar sem seleção de unidade. Hoje registra posição entre calendário e agendamento, opções autorizadas, opção ativa, retry e ausência para BASIC/outras rotas.

**src/features/appointments/README.md:60–71 e 118–119.** Antes dizia apenas que a consulta iniciava após a sessão. Hoje documenta seleção inicial por activeUnitId, GET /api/units, consulta de agendamentos por unitId, preservação da data, isolamento dos cartões e ações, fuso escolhido e distinção entre seleção da agenda e seleções próprias dos diálogos de criação. Este README recebeu outras seções depois da change; suas linhas atuais incluem essas alterações posteriores.

### Comparação textual dos READMEs

Os trechos abaixo mostram literalmente as mudanças de documentação que acompanharam o código. A explicação de cada arquivo está no passo 3.10.

**Antes — src/_layout/README.md:31–34 (pai de d82d8ff):**

```markdown
- Usuário com senha temporária deve ser direcionado ao fluxo obrigatório de troca de senha antes da área interna.
- A unidade padrão deve estar disponível no contexto do layout; a seleção entre várias unidades fica preparada, mas não operacional no primeiro MVP.
- Navegação deve considerar as permissões de `ADMIN` e `BASIC`, sem tratar a ocultação visual como autorização suficiente.
- Logout deve encerrar a sessão e impedir o retorno a conteúdo privado pelo histórico do navegador.
```

**Hoje — src/_layout/README.md:31–34:**

```markdown
- O layout interno deve funcionar como guarda central: validar sessão, e-mail confirmado e contexto de `tenantId` antes de renderizar páginas privadas.
- Usuário com senha temporária deve ser direcionado ao fluxo obrigatório de troca de senha antes da área interna.
- Na rota `/appointments`, `ADMIN` pode escolher uma unidade autorizada da própria clínica para visualizar a agenda. A escolha é local à casca e não altera `activeUnitId` da sessão ou outros fluxos; `BASIC` mantém sua unidade fixa.
- Navegação deve considerar as permissões de `ADMIN` e `BASIC`, sem tratar a ocultação visual como autorização suficiente.
```

**Antes — src/components/README.md:35–39 (pai de d82d8ff):**

```markdown
- `AppLayout` entra por `AppTopbar` e `AppSidebar`, com a mesma definição tipada de entradas em ambos os breakpoints;
- `AppTopbar` concentra o hamburger, busca local, navegação temporal, ação de agendamento, notificações apresentacionais e menu de perfil;
- em rotas `/platform/*`, o topbar omite controles operacionais da agenda e
  não consulta a sessão tipada `ADMIN`/`BASIC`;
- `account-menu.tsx` encerra a sessão por `POST /auth/logout`, limpa o cache autenticado e redireciona para `/sign-in` mesmo quando a API já não está disponível;
```

**Hoje — src/components/README.md:35–39:**

```markdown
- `AppLayout` entra por `AppTopbar` e `AppSidebar`, com a mesma definição tipada de entradas em ambos os breakpoints;
- `AppTopbar` concentra o hamburger, busca local, navegação temporal, ação de agendamento, notificações apresentacionais e menu de perfil. Em `/appointments`, mostra entre calendário e ação de agendamento o seletor de unidade para `ADMIN`, usando o estado compartilhado da casca;
- em rotas `/platform/*`, o topbar omite controles operacionais da agenda e
  não consulta a sessão tipada `ADMIN`/`BASIC`;
- o seletor da agenda apresenta apenas unidades autorizadas da clínica retornadas por `/api/units`, indica a escolhida e oferece nova tentativa quando o catálogo falha. `BASIC` e outras rotas não apresentam esse controle;
```

**Antes — src/features/appointments/README.md:59–63 (pai de d82d8ff):**

```markdown
unidades retornadas. Essa regra visual não substitui o escopo e a autorização
aplicados pelo backend.
A consulta de agenda só inicia após a sessão. O diálogo usa `skip` enquanto
fechado e a mutação de criação invalida
`Appointment/LIST`, fazendo a semana visível ser consultada novamente.
```

**Hoje — src/features/appointments/README.md:60–71:**

```markdown
A unidade exibida na agenda é escolhida no topbar apenas por `ADMIN`, entre as
unidades retornadas por `/api/units` para a clínica autenticada. A seleção
começa em `activeUnitId` quando ela consta no catálogo, mantém a data visível e
refaz `GET /api/appointments` com o `unitId` escolhido. Enquanto a nova consulta
carrega ou falha, cartões e ações da unidade anterior não aparecem no novo
contexto. O fuso da unidade escolhida orienta a ação da hora corrente. Para
`BASIC`, a agenda continua limitada a `activeUnitId` e não mostra o seletor.
Essa escolha de visualização é temporária e não altera a unidade da sessão nem
as escolhas próprias dos diálogos de criação manual e por pacote; a autorização
do `unitId` permanece com a API.
A consulta de agenda só inicia após a sessão e, para `ADMIN`, após a validação
da unidade no catálogo. O diálogo usa `skip` enquanto
```

## 4. Verificação do backend

**Repositório:** /home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api.

**Resultado:** em 19/12/2026, git status --short e git diff --name-status no backend não retornaram alterações pendentes. A lista de arquivos do commit d82d8ff contém apenas OpenSpec e src/ do frontend; nenhum arquivo de backend foi modificado por essa change ou por esta documentação.

A inspeção estática encontrou contratos existentes:

- src/main/java/com/agendamento/smart/controller/catalog/CatalogController.java:40–43 expõe GET /api/units e delega a CatalogService.units.
- src/main/java/com/agendamento/smart/service/CatalogService.java:62–67 mapeia as unidades de UnitScopeService.allowedUnits.
- src/main/java/com/agendamento/smart/service/UnitScopeService.java:22–35 retorna todas as unidades da clínica para ADMIN e apenas a unidade vinculada para os demais papéis.
- src/main/java/com/agendamento/smart/controller/appointment/AppointmentController.java:44–50 recebe unitId, from e to em GET /api/appointments.
- src/main/java/com/agendamento/smart/service/appointment/AppointmentService.java:163–190 verifica o unitId de BASIC e, para ADMIN com unitId, procura a unidade por ID **e clinicId** antes de consultar os agendamentos.

Código do escopo, src/main/java/com/agendamento/smart/service/UnitScopeService.java:22–35:

**/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/UnitScopeService.java:22–35.**

```java
    public List<ClinicUnit> allowedUnits(User user) {
        UUID clinicId = user.getClinic().getId();
        if (user.getRole() == UserRole.ADMIN) {
            return unitRepository.findAllByClinicId(clinicId);
        }

        if (user.getClinicUnit() == null) {
            throw DomainException.tenantResourceNotFound();
        }

        ClinicUnit unit = unitRepository
                .findByIdAndClinicId(user.getClinicUnit().getId(), clinicId)
                .orElseThrow(DomainException::tenantResourceNotFound);
        return List.of(unit);
```

Código da validação da consulta, src/main/java/com/agendamento/smart/service/appointment/AppointmentService.java:163–190:

**/home/abmael/workspace/01-MEUS-PROJETOS-OFICIAIS-PRD-TEST/5-agendamentos-smart/api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/appointment/AppointmentService.java:163–190.**

```java
    public List<AppointmentResponse> findAll(User user, UUID unitId, Instant from, Instant to) {
        UUID clinicId = user.getClinic().getId();
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(DomainException::tenantResourceNotFound);
        requireClinicReadable(clinic);
        requireValidRange(from, to);
        reconcileOverdueAppointments(clinicId, clock.instant());

        List<Appointment> appointments;
        if (user.getRole() != UserRole.ADMIN) {
            UUID allowedUnitId = user.getClinicUnit().getId();
            if (unitId != null && !unitId.equals(allowedUnitId)) throw DomainException.tenantResourceNotFound();
            ClinicUnit unit = unitRepository.findByIdAndClinicId(allowedUnitId, clinicId)
                    .orElseThrow(DomainException::tenantResourceNotFound);
            requireUnitReadable(unit);
            appointments = appointmentRepository.findAllByClinicIdAndUnitIdAndStartsAtGreaterThanEqualAndStartsAtLessThanOrderByStartsAtAsc(clinicId, allowedUnitId, from, to);
        } else if (unitId == null) {
            appointments = appointmentRepository.findReadableByClinicIdAndStartsAtBetween(
                    clinicId, StatusUnit.INATIVO, from, to);
        } else {
            ClinicUnit unit = unitRepository.findByIdAndClinicId(unitId, clinicId)
                    .orElseThrow(DomainException::tenantResourceNotFound);
            requireUnitReadable(unit);
            appointments = appointmentRepository
                    .findAllByClinicIdAndUnitIdAndStartsAtGreaterThanEqualAndStartsAtLessThanOrderByStartsAtAsc(
                            clinicId, unitId, from, to);
        }

```

A filtragem visual do frontend não é autorização. O backend valida o escopo na consulta, conforme os trechos acima. Esta inspeção **não é uma validação HTTP integrada**: a API da porta 8080 estava parada na verificação anterior, e a pessoa responsável orientou expressamente mantê-la parada. Não iniciei contêiner, não rodei migrations e não modifiquei dados. Por isso a tarefa 1.1 de tasks.md continua desmarcada.

## 5. Verificação e estado real

Para comparar a implementação original com o antes, na raiz do frontend:

    git show d82d8ff^:src/_layout/app.tsx
    git show d82d8ff -- src/_layout/app.tsx
    git show d82d8ff --stat

Para validar o frontend, execute na raiz do projeto:

```bash
npm test -- src/features/appointments/__tests__/agenda-unit-selection.integration.test.tsx
npm test -- src/components/__tests__/app-topbar.test.tsx -t 'unidade'
npm run build
openspec validate selecionar-unidade-da-agenda-pelo-admin --strict
```

A validação HTTP integrada ainda deve confirmar: catálogo das unidades da clínica para ADMIN, consulta de cada unidade autorizada e rejeição de unitId de outra clínica. Registre códigos de resposta e contagens sem dados sensíveis; mantenha a API parada até nova autorização.

**Verificação desta documentação em 19/12/2026:** o teste integrado passou (8/8); os testes direcionados de unidade no topbar passaram (5/5, com 11 outros testes ignorados pelo filtro); `openspec validate selecionar-unidade-da-agenda-pelo-admin --strict` passou; o índice aponta para o novo arquivo, os blocos Markdown estão balanceados e `git diff --check` não apontou problemas. Não executei o build nesta rodada de documentação.

**Evidência registrada em tasks.md em 11/12/2026:** os testes da ação da hora (7) e de detalhes (6), o build, o ESLint dos arquivos alterados e a validação OpenSpec estrita passaram. O lint global falhou com 18 erros no arquivo não alterado .github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs. Dois testes antigos de topbar esperam o botão manual Novo agendamento, já comentado antes desta change. Esses resultados anteriores não foram repetidos nesta rodada.

**Estado final desta documentação:** o frontend implementa o seletor e protege a agenda durante a troca. O backend não foi alterado pela change. A prova HTTP e a conclusão da tarefa 1.1 ainda dependem de ambiente autorizado; a change não foi arquivada.

