# Implementação da change refatorar-agenda-mobile

## 1. Identificação do documento

| Campo | Valor |
| --- | --- |
| Repositório | agendamento-smart-web/agendamentos-smart |
| Camada | Front-end React/TypeScript |
| Change | refatorar-agenda-mobile |
| Rota afetada | /appointments |
| Breakpoint compacto | (max-width: 980px) |
| Referência visual | REFATORAR-AGENDA-MOBILE-.jpg |
| Data do registro | 30/11/2026 |
| Estado OpenSpec | 12 de 14 tarefas concluídas; 2 tarefas visuais pendentes por limitação do ambiente |

Este documento registra a implementação completa da change refatorar-agenda-mobile
no front-end. Ele foi escrito a partir da proposta, do design, da delta spec,
das tarefas OpenSpec, do código atualizado, do diff e dos testes executados.

O objetivo é deixar documentado:

- o problema que existia antes;
- o comportamento atual;
- o passo a passo técnico;
- os arquivos alterados;
- os códigos antigos e atualizados;
- a explicação de cada decisão;
- a preservação do desktop;
- a preservação dos contratos HTTP;
- os testes e comandos de validação;
- as pendências que ainda não podem ser declaradas como concluídas.

## 2. Objetivo da implementação

Antes da change, a agenda usava uma composição semanal pensada para telas
amplas também em telas compactas. Pesquisa, botão Hoje, botão Agendar,
seletor Semana/Dia/Lista, cinco colunas, régua de horários e legenda ocupavam
simultaneamente uma área estreita.

A implementação criou uma variante responsiva específica para a rota
/appointments em viewport compacta. Essa variante:

1. apresenta somente um dia por vez;
2. usa a data selecionada pelo estado compartilhado;
3. navega para o dia anterior ou seguinte;
4. mantém a seleção direta pelo calendário;
5. remove ações de baixa prioridade do topbar mobile;
6. mantém a régua de horários afixada no eixo horizontal;
7. apresenta um botão Status recolhido;
8. abre uma lista informativa com cores, rótulos, descrições e estados;
9. preserva cartões, duração, fuso e ação da hora corrente;
10. mantém a grade semanal e a legenda expandida no desktop.

A mudança é de apresentação e interação do front-end. Não foram alterados
endpoints, payloads, rotas, persistência, autorização, tenant, unidade,
estados canônicos ou regras definitivas do backend.

## 3. Interpretação da referência visual

A imagem REFATORAR-AGENDA-MOBILE-.jpg orientou a composição visual:

- menu lateral no topbar;
- ausência da busca global na tela mobile de agendamentos;
- ausência dos botões Hoje e Agendar nesse contexto;
- calendário centralizado para a seleção direta de data;
- setas para deslocamento temporal;
- título Agendamentos;
- contexto textual de atendimentos do dia;
- remoção do bloco decorativo grande do calendário;
- uma coluna operacional visível;
- régua de horários destacada na lateral;
- botão compacto de Status;
- lista suspensa de cores e significados.

A imagem foi tratada como referência de composição, não como contrato de
domínio. O contrato efetivo ficou definido nos artefatos OpenSpec. Logo, a
referência não autoriza criar filtro por status, alterar endpoints, modificar
permissões ou mudar estados retornados pela API.

## 4. Escopo

### 4.1 Incluído

- variante mobile somente em /appointments;
- hook compartilhado de viewport compacto;
- navegação diária no mobile;
- navegação semanal preservada no desktop;
- seleção direta de data preservada;
- uma única coluna no mobile;
- cinco dias úteis no desktop;
- régua de 07:00 até 20:00;
- régua sticky no eixo horizontal mobile;
- legenda mobile recolhida;
- cinco grupos de status;
- fechamento por Escape, clique fora e nova ativação;
- retorno de foco para o botão Status;
- legenda desktop expandida;
- preservação dos cartões e detalhes;
- preservação da ação da hora corrente;
- testes e documentação.

### 4.2 Fora do escopo

- criar os modos funcionais Dia ou Lista no desktop;
- criar filtro por status;
- alterar cor ou semântica dos cartões;
- criar API específica para mobile;
- alterar endpoint ou payload;
- alterar autenticação, autorização, tenant ou unidade;
- alterar transições de status;
- remover o fluxo de agendamento por pacote;
- reestruturar os diálogos de agendamento manual ou por pacote;
- arquivar a change antes da inspeção visual final.

## 5. Fluxo arquitetural

~~~text
AppLayout
  ├── useCompactViewport()
  ├── useLocation()
  ├── AppShellDateProvider
  │     ├── selectedDate
  │     ├── setSelectedDate
  │     ├── goToToday
  │     ├── moveByDay
  │     └── moveByWeek
  ├── AppTopbar
  │     ├── ações globais
  │     ├── calendário direto
  │     └── navegação diária ou semanal
  └── Outlet
        └── AppointmentsPage
              ├── query semanal existente
              ├── buildDailyAppointmentGrid no mobile
              ├── buildWeeklyAppointmentGrid no desktop
              ├── matriz horária
              ├── ação da hora corrente
              └── legenda mobile ou desktop
~~~

A data selecionada é uma fonte única:

| Contexto | Operação | Resultado |
| --- | --- | --- |
| Mobile na rota /appointments | moveByDay(-1) ou moveByDay(1) | um dia anterior ou posterior |
| Desktop | moveByWeek(-1) ou moveByWeek(1) | uma semana anterior ou posterior |
| Qualquer viewport | setSelectedDate | data escolhida pelo calendário |

A consulta continua buscando a semana que contém a data selecionada. No
mobile, o resultado é filtrado para a data selecionada antes de ser posicionado
na matriz.

## 6. Antes e depois em alto nível

| Área | Antes da change | Depois da change |
| --- | --- | --- |
| Pesquisa | Sempre no topbar. | Oculta apenas na agenda mobile. |
| Hoje | Sempre no topbar. | Oculto apenas na agenda mobile; o selo Hoje continua informativo no cabeçalho. |
| Agendar manual | Sempre junto do fluxo de pacotes. | Oculto apenas na agenda mobile; o contrato de criação permanece. |
| Agendamento de Pacotes | Ação disponível quando existe sessão. | Continua disponível no mobile e desktop. |
| Navegação | Setas deslocavam uma semana. | Mobile desloca um dia; desktop continua deslocando uma semana. |
| Cabeçalho | Ícone grande, subtítulo semanal e seletor de visualização. | Mobile prioriza título e contexto diário; desktop mantém a composição. |
| Grade | Cinco dias úteis. | Mobile mostra uma coluna; desktop mostra cinco. |
| Estado vazio | Sempre informava semana. | Mobile informa dia; desktop informa semana. |
| Régua | Coluna no fluxo normal. | Mobile adiciona sticky, fundo opaco e z-index local. |
| Legenda | Expandida. | Mobile usa Status recolhido; desktop continua expandida. |
| HTTP | Query existente. | Mesmo endpoint, mesmos parâmetros e mesmos dados. |

## 7. Implementação passo a passo

### 7.1 Hook compartilhado de viewport

#### Como era

O arquivo src/_layout/app.tsx tinha sua própria função e seu próprio efeito:

~~~tsx
function isCompactViewport() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 980px)').matches
  )
}

export function AppLayout() {
  const [compactViewport, setCompactViewport] = useState(isCompactViewport)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const mediaQuery = window.matchMedia('(max-width: 980px)')
    const updateViewport = () => setCompactViewport(mediaQuery.matches)
    updateViewport()
    mediaQuery.addEventListener?.('change', updateViewport)

    return () => mediaQuery.removeEventListener?.('change', updateViewport)
  }, [])

  // restante do layout
}
~~~

Essa abordagem era suficiente para o AppLayout, mas a AppointmentsPage também
precisava conhecer a mesma condição. Duplicar o breakpoint em dois arquivos
aumentaria o risco de o topbar e a matriz assumirem modos diferentes.

#### Como ficou

Foi criado src/_layout/use-compact-viewport.ts:

~~~ts
import { useEffect, useState } from 'react'

export const COMPACT_VIEWPORT_QUERY = '(max-width: 980px)'

export function matchesCompactViewport() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COMPACT_VIEWPORT_QUERY).matches
  )
}

export function useCompactViewport() {
  const [isCompactViewport, setIsCompactViewport] = useState(
    matchesCompactViewport,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const mediaQuery = window.matchMedia(COMPACT_VIEWPORT_QUERY)
    const updateViewport = () => setIsCompactViewport(mediaQuery.matches)
    updateViewport()
    mediaQuery.addEventListener?.('change', updateViewport)

    return () => mediaQuery.removeEventListener?.('change', updateViewport)
  }, [])

  return isCompactViewport
}
~~~

#### Explicação

- COMPACT_VIEWPORT_QUERY centraliza o breakpoint.
- matchesCompactViewport verifica window e matchMedia antes de usá-los.
- A proteção mantém o código seguro em SSR e nos testes.
- O estado inicial usa a medida real disponível no primeiro render.
- O efeito sincroniza o valor e observa o evento change da mídia.
- O cleanup remove o listener.
- O hook apenas escolhe a composição; não faz request e não altera dados.

### 7.2 Atualização do AppLayout

#### Como era

O AppLayout controlava localmente compactViewport e passava somente esse booleano
ao AppTopbar:

~~~tsx
const [compactViewport, setCompactViewport] = useState(isCompactViewport)

// efeito local de matchMedia

<AppTopbar
  isSidebarCollapsed={isSidebarCollapsed}
  isCompactSidebarOpen={isCompactSidebarOpen}
  isCompactViewport={compactViewport}
  onToggleSidebar={...}
  onOpenCompactSidebar={...}
/>
~~~

#### Como ficou

O layout usa o hook e identifica a rota atual com useLocation:

~~~tsx
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Outlet } from 'react-router-dom'
import { useLocation } from 'react-router-dom'

import { AppSidebar } from '@/components/AppSidebar'
import { AppTopbar } from '@/components/AppTopbar'

import { AppShellDateProvider } from './app-shell-context'
import { useCompactViewport } from './use-compact-viewport'

export function AppLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isCompactSidebarOpen, setIsCompactSidebarOpen] = useState(false)
  const menuTriggerRef = useRef<HTMLButtonElement>(null)
  const compactViewport = useCompactViewport()
  const location = useLocation()

  // lógica existente do menu lateral

  return (
    <AppShellDateProvider>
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
            onToggleSidebar={() =>
              setIsSidebarCollapsed((collapsed) => !collapsed)
            }
            onOpenCompactSidebar={() => setIsCompactSidebarOpen(true)}
          />
          {/* sidebar compacta, main e Outlet permanecem preservados */}
        </div>
      </div>
    </AppShellDateProvider>
  )
}
~~~

A propriedade isAppointmentsRoute impede que a simplificação do topbar seja
aplicada globalmente a toda viewport compacta. A condição completa é:

~~~ts
const isMobileAppointments = isCompactViewport && isAppointmentsRoute
~~~

### 7.3 Deslocamento diário no contexto de data

#### Como era

O contexto compartilhado expunha somente navegação semanal:

~~~ts
interface AppShellDateContextValue {
  selectedDate: Date
  setSelectedDate: Dispatch<SetStateAction<Date>>
  goToToday: () => void
  moveByWeek: (amount: number) => void
}

const value = useMemo<AppShellDateContextValue>(
  () => ({
    selectedDate,
    setSelectedDate,
    goToToday: () => setSelectedDate(new Date()),
    moveByWeek: (amount) =>
      setSelectedDate((date) => addDays(date, amount * 7)),
  }),
  [selectedDate],
)
~~~

#### Como ficou

Foi adicionada a operação moveByDay, mantendo moveByWeek:

~~~tsx
interface AppShellDateContextValue {
  selectedDate: Date
  setSelectedDate: Dispatch<SetStateAction<Date>>
  goToToday: () => void
  moveByDay: (amount: number) => void
  moveByWeek: (amount: number) => void
}

export function AppShellDateProvider({ children }: PropsWithChildren) {
  const [selectedDate, setSelectedDate] = useState(initialShellDate)

  const value = useMemo<AppShellDateContextValue>(
    () => ({
      selectedDate,
      setSelectedDate,
      goToToday: () => setSelectedDate(new Date()),
      moveByDay: (amount) =>
        setSelectedDate((date) => addDays(date, amount)),
      moveByWeek: (amount) =>
        setSelectedDate((date) => addDays(date, amount * 7)),
    }),
    [selectedDate],
  )

  return (
    <AppShellDateContext.Provider value={value}>
      {children}
    </AppShellDateContext.Provider>
  )
}
~~~

A função initialShellDate foi preservada. Ela continua normalizando sábado e
domingo para a segunda-feira operacional:

~~~ts
function initialShellDate() {
  const today = new Date()
  if (today.getDay() === 6) return addDays(today, 2)
  if (today.getDay() === 0) return addDays(today, 1)
  return today
}
~~~

Essa regra é herdada e não foi alterada pela change.

### 7.4 Adaptação do AppTopbar

Arquivo: src/components/AppTopbar/index.tsx.

#### Como era

O contrato não recebia contexto da rota:

~~~tsx
export interface AppTopbarProps {
  isSidebarCollapsed: boolean
  isCompactSidebarOpen: boolean
  isCompactViewport: boolean
  onToggleSidebar: () => void
  onOpenCompactSidebar: () => void
  notificationCount?: number
}
~~~

A pesquisa era sempre renderizada:

~~~tsx
<div className="relative min-w-48 flex-1 basis-full md:basis-auto">
  <Search
    aria-hidden="true"
    className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-[#71877b]"
  />
  <Input
    ref={searchInputRef}
    id={searchInputId}
    type="search"
    aria-label="Buscar na aplicação"
    placeholder="Buscar paciente, serviço ou horário..."
    value={searchTerm}
    onChange={(event) => setSearchTerm(event.target.value)}
  />
  <kbd>⌘ K</kbd>
</div>
~~~

O botão Hoje era sempre renderizado e as setas sempre chamavam
moveByWeek(-1) e moveByWeek(1):

~~~tsx
<Button type="button" variant="outline" onClick={goToToday}>
  <CalendarDays aria-hidden="true" />
  <span>Hoje</span>
</Button>

<Button
  type="button"
  aria-label="Semana anterior"
  onClick={() => moveByWeek(-1)}
>
  <ChevronLeft aria-hidden="true" />
</Button>

<Button
  type="button"
  aria-label="Próxima semana"
  onClick={() => moveByWeek(1)}
>
  <ChevronRight aria-hidden="true" />
</Button>
~~~

Agendar e Agendamento de Pacotes eram exibidos juntos para qualquer contexto:

~~~tsx
{session ? (
  <div className="flex min-w-0 flex-wrap items-center gap-2">
    <CreateAppointmentDialog
      session={session}
      defaultDate={dateValue}
      triggerLabel="Agendar"
      triggerAriaLabel="Novo agendamento"
    />
    <PackageAppointmentDialog
      session={session}
      defaultDate={dateValue}
    />
  </div>
) : null}
~~~

#### Como ficou

O contrato recebeu isAppointmentsRoute como propriedade opcional:

~~~tsx
export interface AppTopbarProps {
  isSidebarCollapsed: boolean
  isCompactSidebarOpen: boolean
  isCompactViewport: boolean
  isAppointmentsRoute?: boolean
  onToggleSidebar: () => void
  onOpenCompactSidebar: () => void
  notificationCount?: number
}
~~~

O componente passou a ler as duas operações de data:

~~~tsx
const { selectedDate, setSelectedDate, goToToday, moveByDay, moveByWeek } =
  useAppShellDate()
const { data: session } = useGetAppointmentSessionQuery()
const isMobileAppointments = isCompactViewport && isAppointmentsRoute
~~~

Pesquisa e Hoje são removidos da árvore quando a agenda está em mobile:

~~~tsx
{!isMobileAppointments ? (
  <div className="relative min-w-48 flex-1 basis-full md:basis-auto">
    <Search aria-hidden="true" />
    <Input
      ref={searchInputRef}
      id={searchInputId}
      type="search"
      aria-label="Buscar na aplicação"
      placeholder="Buscar paciente, serviço ou horário..."
      value={searchTerm}
      onChange={(event) => setSearchTerm(event.target.value)}
    />
    <kbd>⌘ K</kbd>
  </div>
) : null}

{!isMobileAppointments ? (
  <Button type="button" variant="outline" onClick={goToToday}>
    <CalendarDays aria-hidden="true" className="size-4" />
    <span>Hoje</span>
  </Button>
) : null}
~~~

As setas mudam o nome acessível e a operação:

~~~tsx
<Button
  type="button"
  variant="ghost"
  size="icon"
  aria-label={isMobileAppointments ? 'Dia anterior' : 'Semana anterior'}
  onClick={() =>
    isMobileAppointments ? moveByDay(-1) : moveByWeek(-1)
  }
>
  <ChevronLeft aria-hidden="true" />
</Button>

<Button
  type="button"
  variant="ghost"
  size="icon"
  aria-label={isMobileAppointments ? 'Próximo dia' : 'Próxima semana'}
  onClick={() =>
    isMobileAppointments ? moveByDay(1) : moveByWeek(1)
  }
>
  <ChevronRight aria-hidden="true" />
</Button>
~~~

A seleção direta continua sendo o mesmo input date:

~~~tsx
<Input
  type="date"
  aria-label="Selecionar data da agenda"
  value={dateValue}
  onClick={(event) => event.currentTarget.showPicker?.()}
  onChange={(event) => {
    const nextDate = parseDateValue(event.target.value)
    if (nextDate) setSelectedDate(nextDate)
  }}
/>
~~~

O fluxo manual fica condicional, mas o fluxo de pacotes permanece:

~~~tsx
{session ? (
  <div className="flex min-w-0 flex-wrap items-center gap-2 max-[720px]:order-2 max-[720px]:w-full max-[720px]:justify-start">
    {!isMobileAppointments ? (
      <CreateAppointmentDialog
        session={session}
        defaultDate={dateValue}
        triggerLabel="Agendar"
        triggerAriaLabel="Novo agendamento"
      />
    ) : null}
    <PackageAppointmentDialog
      session={session}
      defaultDate={dateValue}
      className="max-[720px]:min-w-0 max-[720px]:flex-1 max-[720px]:px-3 max-[720px]:text-xs"
    />
  </div>
) : null}
~~~

A ocultação de Agendar é somente uma decisão de apresentação. Ela não remove a
permissão server-side, o diálogo, a mutação ou o contrato de criação.

### 7.5 Construtor de grade diária

Arquivo: src/features/appointments/model/weekly-grid.ts.

#### Como era

Havia somente o construtor semanal:

~~~ts
export function buildWeeklyAppointmentGrid(
  appointments: Appointment[],
  weekStart: Date,
): WeeklyGridDay[] {
  return Array.from({ length: 5 }, (_, index) => {
    const date = addDays(weekStart, index)
    const key = format(date, 'yyyy-MM-dd')

    return {
      key,
      date,
      appointments: placeAppointments(
        appointments.filter(
          (appointment) => appointmentLocalDateKey(appointment) === key,
        ),
      ),
    }
  })
}
~~~

#### Como ficou

Foi adicionado buildDailyAppointmentGrid:

~~~ts
export function buildDailyAppointmentGrid(
  appointments: Appointment[],
  date: Date,
): WeeklyGridDay[] {
  const key = format(date, 'yyyy-MM-dd')

  return [
    {
      key,
      date,
      appointments: placeAppointments(
        appointments.filter(
          (appointment) => appointmentLocalDateKey(appointment) === key,
        ),
      ),
    },
  ]
}
~~~

A função retorna um array de um elemento para reutilizar o tipo
WeeklyGridDay[] e toda a composição existente. O filtro usa
appointmentLocalDateKey, que considera o fuso do agendamento. Depois do filtro,
placeAppointments mantém:

- conversão do horário local para minutos;
- cálculo de início e fim;
- duração mínima;
- lanes de sobreposição;
- contagem de lanes;
- grupos de sobreposição;
- posição dos cartões;
- horários intermediários como 07:10, 07:30 e 08:45.

Não foi criado um componente diário independente. Isso evita duplicação de
geometria e divergência entre desktop e mobile.

### 7.6 Alteração da AppointmentsPage

Arquivo: src/features/appointments/pages/appointments-page.tsx.

#### Seleção do modo

Como era:

~~~tsx
const { selectedDate } = useAppShellDate()
const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 })
const weekEnd = addDays(weekStart, 7)

const weeklyGrid = useMemo(
  () => buildWeeklyAppointmentGrid(appointments, weekStart),
  [appointments, weekStart],
)
~~~

Como está:

~~~tsx
const { selectedDate } = useAppShellDate()
const isCompactViewport = useCompactViewport()
const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 })
const weekEnd = addDays(weekStart, 7)

const appointmentsQuery = useGetAppointmentsQuery(
  {
    unitId: session?.activeUnitId ?? '',
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
  },
  { skip: !session },
)

const appointments = appointmentsQuery.data ?? []
const weeklyGrid = useMemo(
  () =>
    isCompactViewport
      ? buildDailyAppointmentGrid(appointments, selectedDate)
      : buildWeeklyAppointmentGrid(appointments, weekStart),
  [appointments, isCompactViewport, selectedDate, weekStart],
)
~~~

A consulta continua semanal. A diferença está na composição da resposta:

- desktop: renderiza cinco dias;
- mobile: filtra e renderiza somente selectedDate;
- travessia de uma semana muda weekStart;
- a mudança de weekStart atualiza os parâmetros da query;
- a API continua sendo a fonte dos agendamentos.

#### Estado vazio

Como era:

~~~tsx
{!loading && !failed && appointments.length === 0 ? (
  <Card className={feedbackPanelClassName}>
    <CardContent>Nenhum agendamento nesta semana.</CardContent>
  </Card>
) : null}
~~~

Como está:

~~~tsx
const hasVisibleAppointments = weeklyGrid.some(
  (day) => day.appointments.length > 0,
)

{!loading && !failed && !hasVisibleAppointments ? (
  <Card className={feedbackPanelClassName}>
    <CardContent className="p-0 text-center">
      {isCompactViewport
        ? 'Nenhum agendamento neste dia.'
        : 'Nenhum agendamento nesta semana.'}
    </CardContent>
  </Card>
) : null}
~~~

Isso evita informar falsamente que a agenda está vazia quando a query retornou
agendamentos de outros dias, mas a data selecionada não possui cartões.

#### Cabeçalho

Como era:

~~~tsx
<div className="flex min-w-0 items-center gap-5">
  <div
    aria-hidden="true"
    className="grid size-16 shrink-0 place-items-center rounded-xl bg-brand"
  >
    <CalendarDays className="size-8 text-white" />
  </div>
  <div className="min-w-0">
    <h1>Agendamentos</h1>
    <p>Visualize e gerencie os atendimentos da semana.</p>
  </div>
</div>

<div role="group" aria-label="Visualização da agenda">
  <Button data-view="week">Semana</Button>
  <Button data-view="day" aria-disabled="true">Dia</Button>
  <Button data-view="list" aria-disabled="true">Lista</Button>
</div>
~~~

Como está:

~~~tsx
<div className="flex min-w-0 items-center gap-5">
  {!isCompactViewport ? (
    <div
      aria-hidden="true"
      data-testid="appointments-header-icon"
      className="grid size-16 shrink-0 place-items-center rounded-xl bg-brand shadow-[0_8px_18px_rgb(2_177_96_/_22%)]"
    >
      <CalendarDays className="size-8 text-white" />
    </div>
  ) : null}
  <div className="min-w-0">
    <h1>Agendamentos</h1>
    <p>
      {isCompactViewport
        ? 'Visualize e gerencie os atendimentos do dia.'
        : 'Visualize e gerencie os atendimentos da semana.'}
    </p>
  </div>
</div>

{!isCompactViewport ? (
  <div
    role="group"
    aria-label="Visualização da agenda"
    data-testid="appointments-view-menu"
  >
    <Button data-view="week">Semana</Button>
    <Button data-view="day" aria-disabled="true">Dia</Button>
    <Button data-view="list" aria-disabled="true">Lista</Button>
  </div>
) : null}
~~~

O cabeçalho mobile mantém identidade e contexto, mas remove o espaço do bloco
decorativo e do seletor.

#### Identidade programática do modo

~~~tsx
<section
  aria-label={isCompactViewport ? 'Agenda do dia' : 'Agenda semanal'}
  data-testid="weekly-appointments"
  data-agenda-mode={isCompactViewport ? 'day' : 'week'}
>
~~~

O atributo data-agenda-mode permite testar o modo sem alterar regra de negócio.

#### Grid e rolagem

Como era:

~~~tsx
<div className="min-w-[70rem]">
  <div className="grid grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]">
    {/* régua + cinco cabeçalhos */}
  </div>
  <div className="grid grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]">
    {/* régua + cinco colunas */}
  </div>
</div>
~~~

Como está:

~~~tsx
const gridColumnsClassName = isCompactViewport
  ? 'grid-cols-[4.75rem_minmax(17rem,1fr)]'
  : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'

<div
  data-testid="weekly-appointments-scroll"
  className={cn(
    'overflow-x-auto pb-20 max-[639px]:pb-56 sm:pb-32 lg:pb-20',
    isCompactViewport ? 'pb-8 max-[639px]:pb-8 sm:pb-8' : null,
  )}
>
  <div className={cn('min-w-[70rem]', isCompactViewport && 'min-w-[22rem]')}>
    <div className={cn('grid border-b border-[#dfe9ef] bg-[#f8fbfd]', gridColumnsClassName)}>
      {/* régua + uma data ou cinco datas */}
    </div>
    <div className={cn('grid', gridColumnsClassName)}>
      {/* régua + matriz diária ou semanal */}
    </div>
  </div>
</div>
~~~

No mobile, 4.75rem fica reservado para a régua e 17rem é a largura mínima da
coluna de cartões. O min-w-[22rem] evita compressão excessiva, mantendo o
scroller horizontal quando necessário.

A matriz altera de cinco colunas para uma:

~~~tsx
<div
  data-testid="weekly-appointments-matrix"
  role="grid"
  aria-label="Matriz horária de agendamentos"
  className={cn(
    'relative overflow-visible',
    isCompactViewport
      ? 'col-span-1 grid grid-cols-1'
      : 'col-span-5 grid grid-cols-5',
  )}
>
~~~

#### Régua de horários

Como era:

~~~tsx
<div
  data-testid="weekly-appointments-time-ruler"
  aria-label="Régua de horários da agenda"
  className="relative border-r border-[#dfe9ef] bg-[#f8fbfd] text-right text-xs font-semibold text-[#53657a]"
>
  {/* linhas de 07:00 a 20:00 */}
</div>
~~~

Como está:

~~~tsx
<div
  data-testid="weekly-appointments-time-ruler"
  aria-label="Régua de horários da agenda"
  data-ruler-position={isCompactViewport ? 'sticky' : 'static'}
  className={cn(
    'relative border-r border-[#dfe9ef] bg-[#f8fbfd] text-right text-xs font-semibold text-[#53657a]',
    isCompactViewport && 'sticky left-0 z-[5] bg-[#f8fbfd]',
  )}
  style={{ minHeight: matrixHeight }}
>
  {/* linhas de 07:00 a 20:00 e terminal 20:00 */}
</div>
~~~

Detalhes:

- sticky fixa a régua no eixo horizontal;
- left-0 mantém a régua na borda esquerda;
- z-[5] dá prioridade visual local;
- bg-[#f8fbfd] impede transparência sobre cartões;
- minHeight acompanha a altura real da matriz;
- tabIndex={0} permanece nos horários;
- focus e hover continuam destacando a hora;
- data-ruler-position torna o estado observável nos testes;
- o limite 20:00 continua no elemento terminal.

A régua permanece no fluxo vertical da matriz. Ela não foi transformada em
elemento fixed global, pois isso poderia cobrir o topbar e se separar do
conteúdo durante a rolagem vertical.

### 7.7 Legenda e botão Status

#### Definição compartilhada

~~~tsx
const legendItems = [
  {
    label: 'Aguardando atendimento',
    description: 'Paciente agendado',
    colorClassName: 'bg-appointment-yellow',
    statuses: 'AGENDADO, REAGENDADO',
  },
  {
    label: 'Em atendimento',
    description: 'Atendimento em andamento',
    colorClassName: 'bg-appointment-blue',
    statuses: 'ATENDENDO',
  },
  {
    label: 'Atendida',
    description: 'Atendimento realizado',
    colorClassName: 'bg-appointment-green',
    statuses: 'FINALIZADO',
  },
  {
    label: 'Cancelado',
    description: 'Agendamento cancelado',
    colorClassName: 'bg-appointment-graphite',
    statuses: 'CANCELADO',
  },
  {
    label: 'Falta',
    description: 'Paciente não compareceu',
    colorClassName: 'bg-appointment-red',
    statuses: 'FALTA',
  },
] as const
~~~

| Cor | Rótulo | Descrição | Estados canônicos |
| --- | --- | --- | --- |
| Amarelo | Aguardando atendimento | Paciente agendado | AGENDADO, REAGENDADO |
| Azul | Em atendimento | Atendimento em andamento | ATENDENDO |
| Verde | Atendida | Atendimento realizado | FINALIZADO |
| Grafite | Cancelado | Agendamento cancelado | CANCELADO |
| Vermelho | Falta | Paciente não compareceu | FALTA |

#### Como era

A legenda ficava expandida no rodapé da agenda. Não havia botão mobile
separado: os grupos ficavam sempre visíveis e ocupavam espaço útil da matriz.

#### Como ficou

~~~tsx
{isCompactViewport ? (
  <div
    data-testid="appointments-legend"
    data-legend-position="disclosure"
    data-legend-density="compact"
    className="flex justify-end border-t border-[#dfe9ef] bg-white px-4 py-3"
  >
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          data-testid="appointments-status-toggle"
          aria-label="Status"
          aria-controls="appointments-status-list"
          className="h-10 rounded-xl border-[#dce8e1] px-4 text-[#20382d] shadow-sm"
        >
          Status
          <ChevronDown aria-hidden="true" className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        id="appointments-status-list"
        data-testid="appointments-status-list"
        aria-label="Legenda dos estados da agenda"
        align="end"
        side="top"
        className="w-[min(22rem,calc(100vw-2rem))] max-h-[min(28rem,calc(100vh-8rem))] overflow-y-auto p-3"
      >
        <ul className="grid gap-3">
          {legendItems.map((item) => (
            <li
              key={item.label}
              data-statuses={item.statuses}
              className="flex min-w-0 items-start gap-3"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 size-8 shrink-0 rounded-md shadow-inner',
                  item.colorClassName,
                )}
              />
              <span className="min-w-0">
                <strong>{item.label}</strong>
                <span>{item.description}</span>
              </span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  </div>
) : (
  /* aside desktop expandido e fixo permanece */
  null
)}
~~~

O Popover já existente no projeto oferece:

- lista fechada inicialmente;
- aria-expanded no trigger;
- relação aria-controls;
- fechamento por Escape;
- fechamento por clique fora;
- fechamento por nova ativação;
- retorno de foco ao acionador;
- superfície com rolagem interna;
- largura limitada para viewport estreita.

A lista é informativa. Abrir ou fechar Status não faz request, não filtra
cartões e não altera nenhum agendamento.

#### Legenda desktop

A ramificação ampla mantém:

~~~tsx
<aside
  aria-label="Legenda dos estados da agenda"
  data-testid="appointments-legend"
  data-legend-position="fixed"
  data-legend-density="compact"
  data-legend-reserved-space="true"
  className="fixed right-0 bottom-0 left-0 z-40 bg-white/95 backdrop-blur min-[981px]:left-[var(--app-sidebar-width)]"
>
  {/* os mesmos legendItems em cinco grupos */}
</aside>
~~~

Assim, a change mobile não substitui nem recolhe a legenda desktop.

### 7.8 Ação da hora corrente preservada

A change não criou um segundo fluxo para a hora corrente. A página continua
reutilizando:

- getCurrentHourContext para cálculo no fuso IANA da unidade;
- atualização do relógio a cada 15 segundos;
- atualização ao retornar para uma aba visível;
- expandedHourKey para controlar a abertura;
- startCurrentHour para a mutação existente;
- invalidação/atualização da query após sucesso;
- feedback de erro sem atualização otimista;
- fechamento por Escape e clique fora;
- foco no botão de ação.

A única diferença é que a matriz pode possuir uma coluna em vez de cinco.

### 7.9 Detalhes dos cartões preservados

Os cartões continuam exibindo os dados de Appointment retornados pela API:

- paciente;
- serviço;
- horário local;
- duração;
- preço;
- status;
- texto acessível do status;
- seleção para abrir AppointmentDetailsDialog.

O modelo de domínio e o diálogo de detalhes não foram duplicados nem alterados.

## 8. Testes criados e ajustados

### 8.1 Teste do topbar mobile

Arquivo: src/components/__tests__/app-topbar.test.tsx.

~~~tsx
it('simplifica o topbar da agenda mobile e navega por dia', async () => {
  const user = userEvent.setup()
  renderTopbar({ isCompactViewport: true, isAppointmentsRoute: true })

  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /novo agendamento/i }),
  ).not.toBeInTheDocument()
  expect(
    await screen.findByRole('button', { name: /agendamento de pacotes/i }),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Dia anterior' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Próximo dia' })).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Próximo dia' }))
  expect(screen.getByText('14 de Agosto de 2026')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Dia anterior' }))
  expect(screen.getByText('13 de Agosto de 2026')).toBeVisible()
})
~~~

O teste comprova ausência dos controles removidos, presença do fluxo de pacotes
e deslocamento exato de um dia.

### 8.2 Mock do breakpoint

Arquivo: src/features/appointments/__tests__/appointments-page.integration.test.tsx.

~~~tsx
function setCompactViewport(matches = true) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    ({
      matches: query === '(max-width: 980px)' ? matches : false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList,
  )
}
~~~

O teardown restaura timers e mocks:

~~~tsx
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})
~~~

### 8.3 Teste da coluna única e régua

~~~tsx
it('renderiza somente o dia selecionado e simplifica os controles no mobile', async () => {
  setCompactViewport()
  apiScenario.appointments = [
    {
      ...createdAppointment,
      startsAt: '2026-08-13T14:00:00.000Z',
    },
    {
      ...createdAppointment,
      id: 'appointment-next-day',
      startsAt: '2026-08-14T14:00:00.000Z',
    },
  ]

  const user = userEvent.setup()
  renderAppointmentsPage()

  const dailyGrid = await screen.findByTestId('weekly-appointments')
  expect(dailyGrid).toHaveAttribute('data-agenda-mode', 'day')
  expect(dailyGrid).toHaveAttribute('aria-label', 'Agenda do dia')
  expect(within(dailyGrid).getAllByRole('columnheader')).toHaveLength(1)
  expect(
    within(dailyGrid).getByTestId('appointments-day-header-2026-08-13'),
  ).toBeVisible()
  expect(
    within(dailyGrid).queryByTestId('appointments-day-header-2026-08-14'),
  ).not.toBeInTheDocument()
  expect(screen.queryByTestId('appointments-header-icon')).not.toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Visualização da agenda' })).not.toBeInTheDocument()
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /novo agendamento/i })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /agendamento de pacotes/i })).toBeVisible()
  expect(screen.getByText('Visualize e gerencie os atendimentos do dia.')).toBeVisible()

  const timeRuler = within(dailyGrid).getByTestId(
    'weekly-appointments-time-ruler',
  )
  expect(timeRuler).toHaveAttribute('data-ruler-position', 'sticky')
  expect(timeRuler).toHaveClass('sticky', 'left-0')
  expect(timeRuler).toHaveTextContent('07:00')
  expect(timeRuler).toHaveTextContent('20:00')

  await user.click(screen.getByRole('button', { name: 'Próximo dia' }))

  expect(
    await within(screen.getByTestId('weekly-appointments')).findByTestId(
      'appointments-day-header-2026-08-14',
    ),
  ).toBeVisible()
  expect(
    screen.queryByTestId('appointments-day-header-2026-08-13'),
  ).not.toBeInTheDocument()
  expect(screen.getByTestId('appointment-appointment-next-day')).toBeVisible()
})
~~~

### 8.4 Teste do Status recolhido

~~~tsx
it('mantém a legenda de status recolhida e abre a lista informativa no mobile', async () => {
  setCompactViewport()
  const user = userEvent.setup()
  renderAppointmentsPage()

  const dailyGrid = await screen.findByTestId('weekly-appointments')
  const toggle = within(dailyGrid).getByTestId('appointments-status-toggle')
  const queryCount = apiScenario.appointmentQueries.length

  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument()

  await user.click(toggle)

  const list = await screen.findByTestId('appointments-status-list')
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(list.querySelectorAll('li')).toHaveLength(5)
  expect(list).toHaveTextContent('Aguardando atendimento')
  expect(list).toHaveTextContent('Em atendimento')
  expect(list).toHaveTextContent('Atendida')
  expect(list).toHaveTextContent('Cancelado')
  expect(list).toHaveTextContent('Falta')
  expect(list.querySelector('[data-statuses="AGENDADO, REAGENDADO"]')).toBeTruthy()
  expect(list.querySelector('[data-statuses="ATENDENDO"]')).toBeTruthy()
  expect(list.querySelector('[data-statuses="FINALIZADO"]')).toBeTruthy()
  expect(list.querySelector('[data-statuses="CANCELADO"]')).toBeTruthy()
  expect(list.querySelector('[data-statuses="FALTA"]')).toBeTruthy()
  expect(apiScenario.appointmentQueries).toHaveLength(queryCount)

  await user.keyboard('{Escape}')
  await waitFor(() =>
    expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument(),
  )
  expect(toggle).toHaveFocus()

  await user.click(toggle)
  expect(await screen.findByTestId('appointments-status-list')).toBeVisible()
  await user.click(toggle)
  await waitFor(() =>
    expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument(),
  )

  await user.click(toggle)
  await user.click(screen.getByTestId('appointments-header'))
  await waitFor(() =>
    expect(screen.queryByTestId('appointments-status-list')).not.toBeInTheDocument(),
  )
})
~~~

Esse cenário confirma estado fechado, estado aberto, cinco grupos, mapeamento
de status, ausência de request adicional, Escape, toggle, clique fora e foco.

### 8.5 Teste de atravessamento de semana

~~~tsx
it('refaz a consulta quando a navegação diária atravessa outra semana', async () => {
  setCompactViewport()
  const user = userEvent.setup()
  renderAppointmentsPage()

  await screen.findByTestId('weekly-appointments')
  const initialQueryCount = apiScenario.appointmentQueries.length

  for (let index = 0; index < 4; index += 1) {
    await user.click(screen.getByRole('button', { name: 'Próximo dia' }))
  }

  await waitFor(() =>
    expect(apiScenario.appointmentQueries.length).toBeGreaterThan(
      initialQueryCount,
    ),
  )

  expect(
    await screen.findByTestId('appointments-day-header-2026-08-17'),
  ).toBeVisible()
})
~~~

### 8.6 Cobertura preservada

Os testes existentes continuam cobrindo:

- criação manual;
- recarga depois da criação;
- concorrência de horários;
- carregamento;
- erro e retry;
- estado vazio;
- cabeçalho desktop;
- seletor desktop;
- matriz semanal;
- ação da hora corrente;
- posicionamento da grade;
- cartões;
- status.

## 9. Documentação e OpenSpec

### 9.1 README da feature

O arquivo src/features/appointments/README.md recebeu a seção
Apresentação mobile, documentando:

- uma data por vez;
- navegação diária mobile;
- navegação semanal desktop;
- pesquisa, Hoje, Agendar e Semana/Dia/Lista ocultos somente na agenda mobile;
- preservação de pacote, notificações, perfil e menu lateral;
- coluna única;
- régua afixada;
- remoção do bloco decorativo;
- botão Status recolhido;
- mapeamento de REAGENDADO para aguardando atendimento;
- ausência de filtro ou alteração de agendamentos;
- legenda desktop expandida.

### 9.2 Artefatos da change

| Artefato | Conteúdo |
| --- | --- |
| proposal.md | motivação, escopo, impacto, ausência de mudanças HTTP e itens fora do escopo |
| design.md | decisões de viewport, data, grade, régua, disclosure, riscos e rollback |
| specs/weekly-appointments/spec.md | requisitos e cenários mobile e desktop |
| tasks.md | tarefas, evidências e pendências |
| este documento | passo a passo técnico da implementação |

## 10. Contratos HTTP, dados e segurança

A consulta continua usando o hook existente:

~~~tsx
const appointmentsQuery = useGetAppointmentsQuery(
  {
    unitId: session?.activeUnitId ?? '',
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
  },
  { skip: !session },
)
~~~

Não foram criados endpoint diário, endpoint da legenda, endpoint de filtro,
payload novo ou mutação para Status.

A API continua sendo autoridade para:

- autorização;
- isolamento de tenant;
- unidade ativa;
- conflitos;
- persistência;
- status definitivo;
- transições;
- validação.

Ocultar Agendar no mobile não revoga permissão server-side. A condição apenas
retira a entrada visual dessa tela.

### 10.1 Mapeamento de estados

~~~text
AGENDADO    -> amarelo  -> Aguardando atendimento
REAGENDADO  -> amarelo  -> Aguardando atendimento
ATENDENDO   -> azul     -> Em atendimento
FINALIZADO  -> verde    -> Atendida
CANCELADO   -> grafite  -> Cancelado
FALTA       -> vermelho -> Falta
~~~

O botão Status não seleciona valores, não altera a query e não modifica cartões.

## 11. Validações executadas

### 11.1 Testes integrados

Comando:

~~~bash
npm run test -- \
  src/components/__tests__/app-topbar.test.tsx \
  src/features/appointments/__tests__/appointments-page.integration.test.tsx \
  src/features/appointments/__tests__/current-hour-action.integration.test.tsx \
  src/features/appointments/__tests__/weekly-grid.test.ts \
  --run
~~~

Resultado:

~~~text
Test Files  4 passed (4)
Tests       53 passed (53)
~~~

### 11.2 Lint

Comando:

~~~bash
npm run lint
~~~

Resultado: aprovado sem erros.

### 11.3 Build

Comando:

~~~bash
npm run build
~~~

Resultado: aprovado com TypeScript e Vite. O processo emitiu somente o aviso
de chunk principal acima de 500 kB após minificação; o aviso não impediu o
build.

### 11.4 Validação OpenSpec

Comando:

~~~bash
openspec validate refatorar-agenda-mobile --strict
~~~

Resultado:

~~~text
Change 'refatorar-agenda-mobile' is valid
~~~

### 11.5 Verificação de diff

Comando:

~~~bash
git diff --check
~~~

Resultado: nenhuma inconsistência de whitespace foi reportada.

## 12. Inspeção visual pendente

A inspeção visual manual deveria cobrir em viewport compacta e ampla:

- controles removidos;
- navegação diária;
- uma coluna;
- régua afixada durante rolagem horizontal;
- cartões simultâneos sem sobreposição da régua;
- Status fechado e aberto;
- Escape;
- clique fora;
- foco;
- legenda desktop;
- ação da hora corrente.

O ambiente CUA utilizado durante a aplicação retornou browsers: [], portanto
não havia navegador disponível para executar essa etapa. Classes, atributos,
DOM e interações foram verificados pelos testes. As tarefas 2.3 e 4.3
permanecem abertas em tasks.md e não devem ser apresentadas como inspeção
visual concluída.

## 13. Arquivos alterados

| Arquivo | Alteração |
| --- | --- |
| src/_layout/use-compact-viewport.ts | novo hook compartilhado |
| src/_layout/app.tsx | usa o hook e identifica /appointments |
| src/_layout/app-shell-context.tsx | adiciona moveByDay |
| src/components/AppTopbar/index.tsx | remove ações mobile e troca passo de navegação |
| src/components/__tests__/app-topbar.test.tsx | testa topbar mobile |
| src/features/appointments/model/weekly-grid.ts | adiciona buildDailyAppointmentGrid |
| src/features/appointments/pages/appointments-page.tsx | renderização diária, régua sticky e Status |
| src/features/appointments/__tests__/appointments-page.integration.test.tsx | testes mobile e de status |
| src/features/appointments/README.md | documentação da apresentação mobile |
| openspec/changes/refatorar-agenda-mobile/proposal.md | escopo da change |
| openspec/changes/refatorar-agenda-mobile/design.md | decisões técnicas |
| openspec/changes/refatorar-agenda-mobile/specs/weekly-appointments/spec.md | delta spec |
| openspec/changes/refatorar-agenda-mobile/tasks.md | evidências e pendências |
| docs/IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE.md | este registro técnico |

O diretório .aws não rastreado foi preservado e não faz parte da implementação.

## 14. Estratégia de rollback

Como não houve alteração de API, banco, dependência, rota ou persistência, o
rollback fica limitado ao front-end:

1. remover use-compact-viewport.ts;
2. restaurar a detecção local do AppLayout;
3. remover isAppointmentsRoute do AppTopbar;
4. remover moveByDay do contexto;
5. voltar a chamar buildWeeklyAppointmentGrid diretamente;
6. remover as condições mobile da página;
7. remover os testes específicos mobile;
8. atualizar o README e os artefatos OpenSpec conforme o estado mantido.

Nenhuma migration, limpeza de dados ou reversão de contrato HTTP é necessária.

## 15. Checklist técnico

- [x] Breakpoint compacto centralizado.
- [x] Variante mobile escopada a /appointments.
- [x] Pesquisa removida no mobile da agenda.
- [x] Hoje removido no mobile da agenda.
- [x] Agendar manual removido no mobile da agenda.
- [x] Agendamento de Pacotes preservado.
- [x] Notificações, perfil e menu lateral preservados.
- [x] Navegação diária mobile implementada.
- [x] Navegação semanal desktop preservada.
- [x] Seleção direta de data preservada.
- [x] Grade diária reutiliza a geometria existente.
- [x] Grade semanal desktop preservada.
- [x] Cabeçalho mobile sem bloco decorativo grande.
- [x] Contexto textual de atendimentos do dia.
- [x] Régua sticky, opaca e com z-index local.
- [x] Limite 20:00 preservado.
- [x] Status recolhido por padrão.
- [x] Cinco grupos de status documentados.
- [x] Escape, clique fora e toggle cobertos.
- [x] Retorno de foco coberto.
- [x] Nenhum request adicional ao abrir Status.
- [x] Legenda desktop preservada.
- [x] Ação da hora corrente preservada.
- [x] 53 testes direcionados aprovados.
- [x] Lint aprovado.
- [x] Build aprovado.
- [x] OpenSpec validado com strict.
- [ ] Inspeção visual em navegador disponível.

## 16. Conclusão

A implementação funcional de refatorar-agenda-mobile está aplicada no
front-end. A agenda mobile agora prioriza um dia por vez, simplifica o topbar,
mantém a régua horária utilizável e apresenta a legenda de status apenas quando
solicitada.

O desktop continua semanal e preserva a pesquisa, Hoje, Agendar, o seletor de
visualização, a matriz, a legenda e a ação da hora corrente. Os testes
automatizados confirmam a composição, a navegação, o disclosure de status, a
ausência de chamadas adicionais e a preservação dos fluxos existentes.

A única pendência é a inspeção visual manual, bloqueada pela ausência de
navegador no ambiente. Por esse motivo, a change permanece ativa e não foi
arquivada.

