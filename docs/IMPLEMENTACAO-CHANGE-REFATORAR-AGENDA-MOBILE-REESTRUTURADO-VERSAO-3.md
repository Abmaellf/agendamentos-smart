# Implementação reestruturada — change refatorar-agenda-mobile — versão 3

> Documento técnico do front-end, atualizado após a aplicação da change e
> renomeado com o sufixo VERSAO-3.
>
> Arquivo: docs/IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE-REESTRUTURADO-VERSAO-3.md
>
> O documento anterior, docs/IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE.md,
> permanece intacto. Esta versão preserva seu conteúdo técnico e acrescenta a
> reestruturação da implementação conforme a revisão atual da change OpenSpec.

## Como interpretar este documento

Este guia separa explicitamente três estados:

1. **Estado anterior**: comportamento existente antes da implementação-base.
2. **Estado atual confirmado**: comportamento encontrado no código em
   01/12/2026, por leitura dos arquivos, CodeGraph e testes existentes.
3. **Estado implementado na versão 3**: alterações descritas na revisão atual
   da change, aplicadas no código e cobertas por testes; a inspeção visual
   integrada permanece registrada como bloqueada somente quando o ambiente não
   disponibiliza navegador.

A palavra “atual” nesta versão significa o código efetivamente aplicado em
01/12/2026. Os trechos antigos são preservados como histórico comparativo; a
seção **30. Versão 3 — implementação efetivamente aplicada** é a referência
final para os códigos e decisões vigentes.

## Fontes de verdade

A ordem utilizada para produzir este documento é:

- solicitação explícita;
- proposal.md, delta spec, design.md e tasks.md da change;
- spec base weekly-appointments;
- código e testes do front-end;
- README da feature;
- imagem anexada SPEC_REFACTOR_AGENDA_MOBILEpng somente como referência visual.

A imagem não é contrato de domínio. Portanto, este documento não transforma em
requisito o botão Agendar atendimento nem o painel Sugestão de resolução
(mobile). Esses elementos permanecem explicitamente fora do escopo.

## Resumo executivo

A change refatorar-agenda-mobile possui como base uma variante mobile da rota
/appointments que:

- usa a mesma data compartilhada pelo topbar e pela agenda;
- navega um dia por vez no mobile;
- navega uma semana por vez no desktop;
- renderiza uma coluna no mobile e cinco dias úteis no desktop;
- mantém cartões, duração, fuso, seleção e detalhes;
- omite ações de baixa prioridade somente na agenda mobile;
- mantém a consulta semanal existente;
- mantém a régua de horários afixada no eixo horizontal;
- recolhe a legenda no botão Status;
- preserva o desktop.

A revisão atual acrescenta quatro refinamentos visuais e de interação:

- ordenar o topo mobile em faixas claras, sem rolagem horizontal;
- reduzir a largura da régua mantendo-a alinhada à esquerda;
- impedir que Iniciar todos seja cortado ao abrir o botão +;
- tornar Status totalmente arredondado e visível durante a rolagem.

Na versão 3, os quatro refinamentos estão aplicados: a régua compacta usa
60px, `Iniciar todos` é renderizado pelo `Popover` em portal, o acionador
`Status` usa `fixed`/`rounded-full` com espaço inferior reservado, e a ordem
do topbar mobile é observável por classes e `data-testid`.

Nenhum destes refinamentos cria endpoint, payload, rota, permissão, estado
canônico ou regra de negócio nova.

## Parte I — Registro base preservado da implementação

## 1. Identificação do documento

| Campo | Valor |
| --- | --- |
| Repositório | agendamento-smart-web/agendamentos-smart |
| Camada | Front-end React/TypeScript |
| Change | refatorar-agenda-mobile |
| Rota afetada | /appointments |
| Breakpoint compacto | (max-width: 980px) |
| Referência visual | SPEC_REFACTOR_AGENDA_MOBILEpng |
| Data do registro | 01/12/2026 |
| Estado OpenSpec | 17/18 tarefas concluídas; implementação aplicada, com inspeção visual integrada 4.3 bloqueada pela ausência de navegador CUA |

Este bloco preserva o registro da implementação-base da change refatorar-agenda-mobile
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
- a inspeção visual integrada que ainda não pode ser declarada como realizada
  neste ambiente.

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

A imagem SPEC_REFACTOR_AGENDA_MOBILEpng orientou a composição visual:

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
  ? 'grid-cols-[3.75rem_minmax(17rem,1fr)]'
  : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'

<div
  data-testid="weekly-appointments-scroll"
  className={cn(
    'overflow-x-auto pb-20 max-[639px]:pb-56 sm:pb-32 lg:pb-20',
    isCompactViewport
      ? 'pb-24 max-[639px]:pb-24 sm:pb-24'
      : null,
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

No mobile, 3.75rem (60px) fica reservado para a régua e 17rem é a largura
mínima da coluna de cartões. O min-w-[22rem] evita compressão excessiva,
mantendo o scroller horizontal quando necessário.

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
  data-ruler-width={isCompactViewport ? 'compact' : 'desktop'}
  className={cn(
    'relative w-full border-r border-[#dfe9ef] bg-[#f8fbfd] text-right text-xs font-semibold text-[#53657a]',
    isCompactViewport && 'sticky left-0 z-[5] bg-[#f8fbfd]',
  )}
  style={{
    minHeight: matrixHeight,
    width: isCompactViewport ? `${COMPACT_TIME_RULER_WIDTH_PX}px` : undefined,
  }}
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
- data-ruler-position e data-ruler-width tornam o estado observável nos testes;
- 60px/3.75rem reduz o recuo mobile sem cortar os horários;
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
    data-legend-position="fixed"
    data-legend-density="compact"
    data-legend-reserved-space="true"
    className="pointer-events-none fixed right-4 bottom-4 z-40 pb-[env(safe-area-inset-bottom)]"
  >
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          data-testid="appointments-status-toggle"
          aria-label="Status"
          aria-controls="appointments-status-list"
          className="pointer-events-auto h-11 rounded-full border-[#dce8e1] bg-white px-4 text-[#20382d] shadow-[0_8px_18px_rgb(32_56_45_/_18%)]"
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
        sideOffset={8}
        collisionPadding={8}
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
cartões e não altera nenhum agendamento. O wrapper é `fixed` no canto inferior
direito da viewport compacta, recebe `pointer-events-none` para não bloquear a
agenda e deixa o botão reativar eventos com `pointer-events-auto`. A matriz
recebe `pb-24` no mobile, reservando espaço para que o acionador não cubra
cartões ou a régua durante a rolagem.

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




# Parte II — Reestruturação da implementação

## 17. Auditoria do estado atual do código

### 17.1 Mapa de arquivos e símbolos

| Área | Arquivo | Símbolos ou responsabilidade | Situação atual |
| --- | --- | --- | --- |
| Breakpoint | src/_layout/use-compact-viewport.ts | COMPACT_VIEWPORT_QUERY, matchesCompactViewport, useCompactViewport | Já centralizado em max-width: 980px |
| Layout | src/_layout/app.tsx | AppLayout | Já injeta isAppointmentsRoute no topbar |
| Data | src/_layout/app-shell-context.tsx | selectedDate, moveByDay, moveByWeek | Já possui deslocamento diário e semanal |
| Topo | src/components/AppTopbar/index.tsx | AppTopbar, isMobileAppointments | Já omite pesquisa, Hoje e Agendar na agenda mobile |
| Grade | src/features/appointments/model/weekly-grid.ts | buildWeeklyAppointmentGrid, buildDailyAppointmentGrid | Já reutiliza o posicionamento para semana e dia |
| Agenda | src/features/appointments/pages/appointments-page.tsx | AppointmentsPage | Já seleciona a grade diária no mobile |
| Régua | src/features/appointments/pages/appointments-page.tsx | gridColumnsClassName e weekly-appointments-time-ruler | Sticky atual, ainda usa coluna de 4.75rem |
| Hora corrente | src/features/appointments/pages/appointments-page.tsx | expandedHourKey, startAllInCurrentHour | Fluxo funcional, superfície ainda absoluta dentro de 72px |
| API | src/features/appointments/api/appointments.ts | startCurrentHour, useStartCurrentHourMutation | Contrato existente preservado |
| Status | src/features/appointments/pages/appointments-page.tsx | legendItems, Popover, appointments-status-toggle | Disclosure existente, botão ainda rounded-xl e no fluxo da matriz |
| Testes | src/features/appointments/__tests__ | integração da agenda e hora corrente | Cobrem base; precisam dos critérios visuais novos |

### 17.2 Estado dos artefatos OpenSpec

O comando atual:

~~~bash
openspec status --change refatorar-agenda-mobile
~~~

deve mostrar:

~~~text
Progress: 4/4 artifacts complete
proposal
specs
design
tasks
~~~

A validação estrita da change foi executada após a revisão dos artefatos:

~~~bash
openspec validate refatorar-agenda-mobile --strict
~~~

Resultado confirmado:

~~~text
Change 'refatorar-agenda-mobile' is valid
~~~

A validação estrutural não significa que as tarefas de implementação estejam
concluídas. Ela apenas confirma que os documentos OpenSpec são coerentes e
válidos para iniciar ou continuar a aplicação.

### 17.3 Quais partes já estão confirmadas

A base atual confirma:

- hook de viewport compartilhado;
- escopo da variante mobile à rota /appointments;
- navegação diária mobile;
- navegação semanal desktop;
- seleção direta de data;
- grade de uma coluna no mobile;
- grade de cinco colunas no desktop;
- régua sticky atual;
- disclosure de Status;
- fechamento de Status por Escape, clique fora e toggle;
- foco devolvido ao acionador de Status;
- ação funcional de Iniciar todos;
- mutação única para a hora corrente;
- reconsulta após sucesso;
- feedback de erro;
- preservação do desktop.

### 17.4 Quais partes ainda são alvo da revisão

Os seguintes itens não devem ser descritos como concluídos sem nova evidência:

- ordem final do menu, notificações, perfil e Agendamento de Pacotes no topo
  mobile;
- menor largura visual da régua;
- alinhamento entre a célula vazia do cabeçalho e a régua do corpo;
- superfície de Iniciar todos fora de qualquer contêiner que possa cortá-la;
- botão Status em formato totalmente arredondado;
- permanência do botão Status na área visível durante a rolagem;
- inspeção visual em viewport compacta e ampla;
- validação OpenSpec novamente após a aplicação do código.

## 18. Pré-condições e ordem recomendada

Antes de editar qualquer código, o desenvolvedor deve:

1. Confirmar que está na raiz do front-end.
2. Ler AGENTS.md, README.md e docs/SDD-OpenSpec-CodeGraph.md.
3. Conferir a change e sua spec:
   - openspec/changes/refatorar-agenda-mobile/proposal.md;
   - openspec/changes/refatorar-agenda-mobile/design.md;
   - openspec/changes/refatorar-agenda-mobile/specs/weekly-appointments/spec.md;
   - openspec/changes/refatorar-agenda-mobile/tasks.md.
4. Conferir o índice estrutural:

~~~bash
codegraph status
codegraph explore "como o topo mobile chega à agenda?"
codegraph explore "como a hora corrente abre Iniciar todos?"
~~~

5. Conferir o estado de trabalho antes de editar:

~~~bash
git status --short
git diff --name-only
~~~

6. Preservar as alterações preexistentes.
7. Não criar endpoint nem alterar o contrato HTTP.
8. Aplicar uma tarefa de cada vez, mantendo a evidência no tasks.md.

A ordem técnica recomendada é:

1. topo mobile;
2. régua compacta;
3. superfície Iniciar todos;
4. Status persistente;
5. testes unitários e de integração;
6. README da feature;
7. inspeção visual;
8. lint, build e validação OpenSpec.

## 19. Passo 1 — Reorganizar o topo mobile

### 19.1 Intenção

No mobile da rota /appointments, o topo deve separar:

- faixa de ações: menu lateral, notificações, perfil e
  Agendamento de Pacotes;
- faixa de data: Dia anterior, data selecionada e Próximo dia.

A busca global, Hoje, o fluxo manual Agendar e Semana/Dia/Lista não entram nessa
composição. O cabeçalho da página continua exibindo Agendamentos e o contexto
diário, mas sem o bloco decorativo grande do calendário.

No desktop, a composição existente deve permanecer.

### 19.2 Como era no baseline

Antes da variante mobile, o topbar tratava os controles da agenda como se
todos coubessem na mesma composição:

~~~tsx
<div className="relative min-w-48 flex-1 basis-full md:basis-auto">
  <Search aria-hidden="true" />
  <Input
    type="search"
    aria-label="Buscar na aplicação"
    placeholder="Buscar paciente, serviço ou horário..."
  />
</div>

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

O bloco de criação manual também era renderizado sem considerar a rota:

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

### 19.3 Como está hoje na base atual

O AppLayout já identifica a rota:

~~~tsx
const compactViewport = useCompactViewport()
const location = useLocation()

<AppTopbar
  isCompactViewport={compactViewport}
  isAppointmentsRoute={location.pathname === '/appointments'}
  isSidebarCollapsed={isSidebarCollapsed}
  isCompactSidebarOpen={isCompactSidebarOpen}
  onToggleSidebar={...}
  onOpenCompactSidebar={...}
/>
~~~

O AppTopbar já calcula o contexto:

~~~tsx
const { selectedDate, setSelectedDate, goToToday, moveByDay, moveByWeek } =
  useAppShellDate()
const { data: session } = useGetAppointmentSessionQuery()
const isMobileAppointments = isCompactViewport && isAppointmentsRoute
~~~

A busca e Hoje já deixam de existir na árvore em mobile da agenda:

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

As setas já escolhem dia ou semana:

~~~tsx
<Button
  type="button"
  aria-label={isMobileAppointments ? 'Dia anterior' : 'Semana anterior'}
  onClick={() =>
    isMobileAppointments ? moveByDay(-1) : moveByWeek(-1)
  }
>
  <ChevronLeft aria-hidden="true" />
</Button>

<Button
  type="button"
  aria-label={isMobileAppointments ? 'Próximo dia' : 'Próxima semana'}
  onClick={() =>
    isMobileAppointments ? moveByDay(1) : moveByWeek(1)
  }
>
  <ChevronRight aria-hidden="true" />
</Button>
~~~

O fluxo manual já é omitido na agenda mobile, enquanto pacotes permanece:

~~~tsx
{session ? (
  <div className="flex min-w-0 flex-wrap items-center gap-2">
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

### 19.4 Como deve ficar após o refinamento

A implementação deve tornar a ordem explícita, em vez de depender apenas de
ordens espalhadas em wrappers flexíveis. Um caminho seguro é extrair a faixa de
ações mobile e manter uma única fonte para notificações, perfil e pacote:

~~~tsx
function AppointmentMobileActions({
  session,
  dateValue,
}: {
  session: AppointmentSession | undefined
  dateValue: string
}) {
  return (
    <div
      data-testid="appointments-mobile-actions"
      className="ml-auto flex min-w-0 items-center gap-2"
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Notificações"
        className="size-11 shrink-0 rounded-xl"
      >
        <Bell aria-hidden="true" className="size-5" />
      </Button>

      <div className="shrink-0 rounded-full">
        <AccountMenu />
      </div>

      {session ? (
        <PackageAppointmentDialog
          session={session}
          defaultDate={dateValue}
          className="min-w-0 max-w-[13rem] flex-1 px-3 text-xs"
        />
      ) : null}
    </div>
  )
}
~~~

O retorno da página deve usar uma composição mobile explícita:

~~~tsx
<header
  data-testid="appointments-topbar-mobile"
  className="flex min-w-0 flex-wrap items-center gap-3"
>
  <div className="flex w-full min-w-0 items-center gap-2">
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Abrir menu lateral"
      aria-controls="app-sidebar-compact"
    >
      <Menu aria-hidden="true" className="size-6" />
    </Button>

    <AppointmentMobileActions
      session={session}
      dateValue={dateValue}
    />
  </div>

  <nav
    aria-label="Navegação de data da agenda"
    className="flex w-full min-w-0 items-center justify-center"
  >
    {/* Dia anterior, data selecionada, Próximo dia */}
  </nav>
</header>
~~~

Esse bloco é um esqueleto de implementação. O projeto deve reutilizar o
handler existente do menu, a contagem de notificações e o AccountMenu atual. O
objetivo é tornar a ordem observável e testável, não duplicar lógica.

Verificações:

- a faixa superior não cria overflow-x;
- todos os alvos de toque continuam com pelo menos 44px;
- o pacote não empurra notificações ou perfil para fora da viewport;
- o input date continua acessível;
- Agendar atendimento e o painel de sugestões não aparecem;
- a composição desktop não muda;
- controles ocultos não entram no fluxo de foco.

## 20. Passo 2 — Reduzir e fixar a régua de horas

### 20.1 Como era

A coluna da régua e as cinco colunas da semana usavam uma largura fixa
diretamente na classe da matriz:

~~~tsx
const gridColumnsClassName = isCompactViewport
  ? 'grid-cols-[4.75rem_minmax(17rem,1fr)]'
  : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'
~~~

Na versão anterior, a régua estava no fluxo normal da grade e podia sair da
área visível durante a rolagem horizontal.

### 20.2 Como está hoje

A base atual já usa sticky no corpo da régua:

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
  {/* linhas de 07:00 a 20:00 */}
</div>
~~~

A largura ainda é 4.75rem. Esse é o ponto que a revisão deve reduzir.

### 20.3 Como deve ficar

Centralize o tamanho compacto em uma constante ou token visual. Um valor
inicial concreto para validação é 60px, equivalente a 3.75rem:

~~~tsx
const COMPACT_TIME_RULER_WIDTH_PX = 60
const DESKTOP_TIME_RULER_WIDTH_PX = 76

const gridColumnsClassName = isCompactViewport
  ? 'grid-cols-[3.75rem_minmax(17rem,1fr)]'
  : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'
~~~

O valor deve ser validado visualmente com a tipografia real. O requisito não é
reduzir a ponto de cortar 07:00; é remover espaço lateral excedente mantendo
todos os rótulos.

A célula vazia do cabeçalho deve respeitar a mesma coluna e, no mobile, a mesma
prioridade sticky:

~~~tsx
<div
  aria-hidden="true"
  className={cn(
    'border-r border-[#dfe9ef] bg-[#f8fbfd]',
    isCompactViewport && 'sticky left-0 z-[5]',
  )}
/>

<div
  data-testid="weekly-appointments-time-ruler"
  data-ruler-position={isCompactViewport ? 'sticky' : 'static'}
  data-ruler-width={isCompactViewport ? 'compact' : 'desktop'}
  className={cn(
    'relative w-full border-r border-[#dfe9ef] bg-[#f8fbfd] text-right text-xs font-semibold text-[#53657a]',
    isCompactViewport && 'sticky left-0 z-[5]',
  )}
  style={{ minHeight: matrixHeight }}
>
  {visualHourRows.map((row) => (
    <div
      key={row.hour}
      data-hour={row.hour}
      className="relative border-b border-[#dfe9ef] pr-2"
      style={{ height: row.heightPx }}
    >
      {formatHour(row.hour)}
    </div>
  ))}
</div>
~~~

A largura é definida pelo grid, não pelo texto. O pr-2 deve ser mantido
somente se a inspeção mostrar que o rótulo ainda tem respiro. Não usar width
automático baseado no conteúdo, pois isso faria a régua variar entre horários.

### 20.4 Regras de alinhamento

- O cabeçalho e o corpo precisam usar a mesma primeira coluna.
- A régua deve ter fundo opaco.
- z-index deve ser maior que as linhas e menor que overlays globais.
- Os cartões devem começar depois da régua.
- A régua não pode receber pointer-events que impeçam selecionar cartões.
- A rolagem horizontal da matriz deve preservar o sticky left-0.
- A rolagem vertical deve manter os rótulos na mesma posição relativa às linhas.
- O desktop mantém 4.75rem se essa for a composição já aprovada.
- A leitura de 07:00, 08:00 e 20:00 deve ser coberta por teste e inspeção.

## 21. Passo 3 — Corrigir a abertura de Iniciar todos

### 21.1 Fluxo de domínio preservado

O contrato existente continua sendo:

~~~ts
export interface StartCurrentHourInput {
  unitId: string
  hourStart: string
}

export interface StartCurrentHourResponse {
  unitId: string
  timeZone: string
  hourStart: string
  hourEnd: string
  evaluatedAt: string
  targetStatus: 'ATENDENDO'
  matchedCount: number
  updatedCount: number
  skippedCount: number
  skippedByStatus: Partial<Record<AppointmentStatus, number>>
}
~~~

A mutação não deve ser recriada:

~~~ts
startCurrentHour: builder.mutation<
  StartCurrentHourResponse,
  StartCurrentHourInput
>({
  query: (data) => ({
    url: '/api/appointments/start-current-hour',
    method: 'POST',
    data,
  }),
  invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
})
~~~

O problema desta tarefa é de apresentação, não de API.

### 21.2 Como era

A área atual é uma caixa absoluta de 72px:

~~~tsx
<div
  ref={actionContainerRef}
  data-testid="start-current-hour-container"
  data-action-anchor="current-hour-group-bottom-right"
  className="pointer-events-none absolute right-0 z-[4] size-[72px]"
  style={{
    top: Math.max(
      currentRow.topPx,
      currentHourGroupBottomPx - CURRENT_HOUR_ACTION_CORNER_SIZE_PX,
    ),
  }}
>
  {expandedHourKey === actionKey ? (
    <Button
      type="button"
      data-testid="start-current-hour-action"
      className="pointer-events-auto absolute right-1/2 bottom-[calc(100%+0.5rem)] h-10 translate-x-1/2 whitespace-nowrap rounded-full"
    >
      Iniciar todos
    </Button>
  ) : null}

  <Button
    type="button"
    data-testid="start-current-hour-toggle"
    aria-expanded={expandedHourKey === actionKey}
    className="pointer-events-auto absolute right-0 bottom-0 size-12 rounded-full"
  >
    <Plus aria-hidden="true" />
  </Button>
</div>
~~~

Por estar dentro da matriz e de contêineres com overflow, o rótulo pode ser
cortado nas bordas ou ficar sob outro conteúdo. O teste atual confirma que a
ação fica visível no DOM, mas JSDOM não prova clipping real.

### 21.3 Como está hoje

O domínio de abertura já possui:

- expandedHourKey;
- fechamento quando a data/hora muda;
- Escape;
- clique fora;
- retorno de foco;
- bloqueio de duplo envio;
- estado Iniciando...;
- ação desabilitada sem elegíveis;
- chamada única após confirmação.

Portanto, não remover essas garantias ao trocar a camada visual.

### 21.4 Como deve ficar

O Popover local existente já usa Portal. Em src/components/ui/popover.tsx:

~~~tsx
<PopoverPrimitive.Portal>
  <PopoverPrimitive.Content
    align={align}
    sideOffset={sideOffset}
    {...props}
  />
</PopoverPrimitive.Portal>
~~~

Use esse comportamento para retirar a superfície do clipping da célula:

~~~tsx
<Popover
  open={expandedHourKey === actionKey}
  onOpenChange={(open) =>
    setExpandedHourKey(open ? actionKey : null)
  }
>
  <PopoverTrigger asChild>
    <Button
      type="button"
      data-testid="start-current-hour-toggle"
      aria-label={getCurrentHourActionLabel(currentHour.hour)}
      aria-expanded={expandedHourKey === actionKey}
      className="size-12 rounded-full bg-transparent p-0 text-[#6F3CFF]"
    >
      <Plus aria-hidden="true" className="size-8 stroke-[1.5]" />
    </Button>
  </PopoverTrigger>

  <PopoverContent
    side="top"
    align="end"
    sideOffset={8}
    collisionPadding={8}
    avoidCollisions
    data-testid="start-current-hour-surface"
    className="z-[60] w-auto min-w-[10rem] p-2"
  >
    <Button
      type="button"
      data-testid="start-current-hour-action"
      disabled={
        eligibleCount === 0 || startCurrentHourState.isLoading
      }
      onClick={(event) => {
        event.stopPropagation()
        void startAllInCurrentHour()
      }}
      className="h-10 w-full whitespace-nowrap rounded-full bg-[#078f58] px-4 text-sm font-bold text-white"
      aria-label={getStartAllLabel(currentHour.hour)}
    >
      {startCurrentHourState.isLoading ? 'Iniciando...' : 'Iniciar todos'}
    </Button>
  </PopoverContent>
</Popover>
~~~

A função getCurrentHourActionLabel é apenas uma forma de retirar a construção
de texto do JSX; pode ser mantida inline se isso seguir a convenção do módulo.

Ao usar Popover controlado, remova o listener manual de pointerdown que possa
considerar o conteúdo portal como clique fora. Deixe o primitivo controlar:

- Escape;
- pointer down outside;
- retorno de foco;
- abertura e fechamento;
- collision boundary.

Se o listener manual permanecer, ele deve conhecer a área portalizada; caso
contrário, o clique em Iniciar todos poderá fechar o popover antes de executar
a ação.

### 21.5 Regras de posicionamento

- A superfície deve ficar próxima do +.
- O rótulo Iniciar todos deve aparecer completo.
- A superfície deve poder inverter o lado quando não houver espaço acima.
- A superfície deve se ajustar às bordas laterais.
- O z-index deve superar cartões e linhas, sem cobrir a régua sem necessidade.
- Abrir o + não envia POST.
- Pressionar Escape fecha e devolve foco ao +.
- Trocar data, hora, unidade ou contexto fecha a ação.
- A API continua recebendo somente unitId e hourStart.
- A resposta continua sendo seguida de refetch da agenda.

## 22. Passo 4 — Tornar Status arredondado e persistente

### 22.1 Como era

Antes da legenda recolhida, os cinco grupos ficavam sempre visíveis e
ocupavam a área inferior da agenda.

### 22.2 Como era antes do ajuste final

O mobile já usava Popover, mas o wrapper permanecia no fluxo após a matriz e o
trigger usava `rounded-xl`:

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
          className="h-10 rounded-xl border-[#dce8e1] px-4 text-[#20382d]"
        >
          Status
          <ChevronDown aria-hidden="true" className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        id="appointments-status-list"
        data-testid="appointments-status-list"
        side="top"
      >
        {/* cinco legendItems */}
      </PopoverContent>
    </Popover>
  </div>
) : null}
~~~

O desktop continua usando uma tarja fixed expandida e não deve ser alterado por
esta etapa.

### 22.3 Como está após o ajuste

A lista continua informativa e somente o acionador fica persistente:

~~~tsx
{isCompactViewport ? (
  <div
    data-testid="appointments-legend"
    data-legend-position="fixed"
    data-legend-density="compact"
    data-legend-reserved-space="true"
    className="pointer-events-none fixed right-4 bottom-4 z-40 pb-[env(safe-area-inset-bottom)]"
  >
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          data-testid="appointments-status-toggle"
          aria-label="Status"
          aria-controls="appointments-status-list"
          className="pointer-events-auto h-11 rounded-full border-[#dce8e1] bg-white px-4 text-[#20382d] shadow-[0_8px_18px_rgb(32_56_45_/_18%)]"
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
        sideOffset={8}
        collisionPadding={8}
        className="w-[min(22rem,calc(100vw-2rem))] max-h-[min(28rem,calc(100vh-8rem))] overflow-y-auto p-3"
      >
        {/* legendItems sem alteração de semântica */}
      </PopoverContent>
    </Popover>
  </div>
) : (
  <aside
    data-testid="appointments-legend"
    data-legend-position="fixed"
    className="fixed right-0 bottom-0 left-0 ..."
  >
    {/* legenda desktop preservada */}
  </aside>
)}
~~~

O wrapper usa `fixed` para acompanhar a área visível durante a rolagem da
agenda. A posição inferior direita evita a régua esquerda; `pb-24` no scroller
reserva espaço vertical, e o `safe-area-inset-bottom` protege dispositivos com
área de gesto. A inspeção visual final desse posicionamento continua pendente
porque a sessão não disponibilizou navegador CUA.

### 22.4 Comportamento de acessibilidade

O botão Status deve:

- ter nome acessível Status;
- manter aria-expanded;
- manter aria-controls;
- iniciar fechado;
- abrir sem request;
- fechar por Escape;
- fechar por clique fora;
- fechar ao ser acionado novamente;
- devolver foco ao trigger;
- permitir navegação por teclado;
- manter a lista legível em viewport baixa;
- não cobrir a régua ou os cartões.

## 23. Status, cores e dados: não duplicar

A fonte atual de apresentação permanece:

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

Não criar uma segunda tabela para a nova legenda. O botão apenas explica o
significado das cores. A API continua sendo a autoridade do status real.

Mapeamento:

~~~text
AGENDADO    -> amarelo  -> Aguardando atendimento
REAGENDADO  -> amarelo  -> Aguardando atendimento
ATENDENDO   -> azul     -> Em atendimento
FINALIZADO  -> verde    -> Atendida
CANCELADO   -> grafite  -> Cancelado
FALTA       -> vermelho -> Falta
~~~

## 24. Testes necessários para o refinamento

### 24.1 Topbar

Adicionar ou ajustar em src/components/__tests__/app-topbar.test.tsx:

~~~tsx
it('organiza as ações do topo mobile somente na agenda', async () => {
  renderTopbar({
    isCompactViewport: true,
    isAppointmentsRoute: true,
  })

  const actions = screen.getByTestId('appointments-mobile-actions')

  expect(actions).toBeVisible()
  expect(
    within(actions).getByRole('button', { name: 'Notificações' }),
  ).toBeVisible()
  expect(
    within(actions).getByRole('button', { name: /abrir menu do perfil/i }),
  ).toBeVisible()
  expect(
    within(actions).getByRole('button', { name: /agendamento de pacotes/i }),
  ).toBeVisible()
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /novo agendamento/i }),
  ).not.toBeInTheDocument()
})
~~~

Se a ordem visual não puder ser inferida somente por DOM, adicione atributos
observáveis, como data-layout e data-order, e complemente com inspeção visual.

### 24.2 Régua

Em appointments-page.integration.test.tsx:

~~~tsx
const timeRuler = within(dailyGrid).getByTestId(
  'weekly-appointments-time-ruler',
)

expect(timeRuler).toHaveAttribute('data-ruler-position', 'sticky')
expect(timeRuler).toHaveAttribute('data-ruler-width', 'compact')
expect(timeRuler).toHaveClass('sticky', 'left-0')
expect(timeRuler).toHaveTextContent('07:00')
expect(timeRuler).toHaveTextContent('20:00')
~~~

JSDOM não mede layout real. Por isso, a largura concreta deve ser verificada
também em navegador ou ferramenta visual.

### 24.3 Iniciar todos

Em current-hour-action.integration.test.tsx:

~~~tsx
const toggle = await screen.findByTestId('start-current-hour-toggle')
await user.click(toggle)

const surface = await screen.findByTestId('start-current-hour-surface')
const action = within(surface).getByTestId('start-current-hour-action')

expect(action).toBeVisible()
expect(action).toHaveTextContent('Iniciar todos')
expect(apiScenario.startCurrentHourRequests).toHaveLength(0)

await user.keyboard('{Escape}')

await waitFor(() =>
  expect(
    screen.queryByTestId('start-current-hour-surface'),
  ).not.toBeInTheDocument(),
)
expect(toggle).toHaveFocus()
~~~

Para clipping real, testar pelo menos:

- primeira faixa da agenda;
- faixa intermediária;
- última faixa;
- borda esquerda;
- borda direita;
- cartões simultâneos;
- viewport estreita;
- viewport ampla.

### 24.4 Status

Em appointments-page.integration.test.tsx:

~~~tsx
const legend = within(dailyGrid).getByTestId('appointments-legend')
const toggle = within(legend).getByTestId('appointments-status-toggle')

expect(legend).toHaveAttribute('data-legend-position', 'sticky')
expect(toggle).toHaveClass('rounded-full')
expect(toggle).toHaveAttribute('aria-expanded', 'false')

await user.click(toggle)

expect(
  await screen.findByTestId('appointments-status-list'),
).toBeVisible()
expect(apiScenario.appointmentQueries).toHaveLength(queryCount)
~~~

Manter os cenários existentes para cinco grupos, Escape, clique fora, toggle e
foco.

## 25. Documentação de módulo e OpenSpec

Após aplicar o código, atualizar src/features/appointments/README.md com:

- ordem do topbar mobile;
- exclusões explícitas da referência;
- largura compacta da régua;
- regra de alinhamento da régua;
- posicionamento sem clipping de Iniciar todos;
- Status arredondado e persistente;
- diferença entre controle persistente e lista sob demanda;
- manutenção da legenda desktop;
- ausência de endpoint e alteração de payload.

Atualizar tasks.md somente com evidência real. Não marcar tarefa visual apenas
porque o teste de DOM passou.

Manter os quatro artefatos:

~~~text
openspec/changes/refatorar-agenda-mobile/proposal.md
openspec/changes/refatorar-agenda-mobile/design.md
openspec/changes/refatorar-agenda-mobile/specs/weekly-appointments/spec.md
openspec/changes/refatorar-agenda-mobile/tasks.md
~~~

## 26. Verificações e ordem de execução

### 26.1 Testes direcionados

~~~bash
npm run test -- \
  src/components/__tests__/app-topbar.test.tsx \
  src/features/appointments/__tests__/appointments-page.integration.test.tsx \
  src/features/appointments/__tests__/current-hour-action.integration.test.tsx \
  src/features/appointments/__tests__/weekly-grid.test.ts \
  --run
~~~

### 26.2 Lint e build

~~~bash
npm run lint
npm run build
~~~

### 26.3 Validação OpenSpec

~~~bash
openspec validate refatorar-agenda-mobile --strict
~~~

### 26.4 Diferença estrutural

~~~bash
git diff --check
git diff --name-only
git diff --stat
~~~

### 26.5 Inspeção visual

Executar em viewport compacta e ampla:

- 393 x 852;
- 360 x 800;
- 412 x 915;
- uma viewport desktop com sidebar aberta;
- uma viewport desktop com sidebar recolhida.

Roteiro:

1. Abrir /appointments.
2. Confirmar faixa superior e ausência dos elementos excluídos.
3. Confirmar que data fica em faixa própria.
4. Avançar e voltar um dia.
5. Escolher data diretamente.
6. Rolar a matriz horizontalmente.
7. Confirmar régua compacta e fixa à esquerda.
8. Confirmar que 07:00, horário intermediário e 20:00 continuam legíveis.
9. Abrir o + da hora corrente.
10. Confirmar que Iniciar todos está completo e não cortado.
11. Fechar por Escape e conferir foco.
12. Abrir Status.
13. Confirmar botão arredondado e visível durante rolagem.
14. Confirmar cinco grupos.
15. Fechar por Escape, clique fora e toggle.
16. Repetir em desktop e confirmar que a composição anterior permanece.
17. Conferir que nenhum elemento da imagem fora do escopo foi criado.

## 27. Definition of Done reestruturada

A implementação revisada somente pode ser considerada concluída quando:

- [ ] o topo mobile tem ordem estável e não cria overflow horizontal;
- [ ] pesquisa, Hoje, Agendar manual, Semana/Dia/Lista, Agendar atendimento e
      sugestões não aparecem no mobile da agenda;
- [ ] Agendamento de Pacotes, notificações, perfil e menu continuam acessíveis;
- [ ] desktop permanece com sua composição aprovada;
- [ ] régua mobile usa largura reduzida e estável;
- [ ] cabeçalho e corpo usam o mesmo recuo da régua;
- [ ] régua permanece sticky, opaca e legível durante rolagem;
- [ ] Iniciar todos aparece completo após abrir +;
- [ ] Iniciar todos ajusta posição nas bordas;
- [ ] abrir + não faz request;
- [ ] confirmar Iniciar todos mantém o contrato POST existente;
- [ ] Status usa formato arredondado;
- [ ] Status permanece visível durante rolagem;
- [ ] Status começa fechado e abre lista informativa;
- [ ] Escape, clique fora, toggle e foco estão cobertos;
- [ ] testes direcionados passam;
- [ ] lint passa;
- [ ] build passa;
- [ ] inspeção visual foi executada ou o bloqueio foi documentado;
- [ ] tasks.md tem evidência real;
- [ ] openspec validate --strict passa;
- [ ] nenhum endpoint, payload, rota ou regra server-side foi alterado.

## 28. Rollback da revisão visual

Se o refinamento causar regressão:

1. preservar o documento e os artefatos para rastreabilidade;
2. reverter somente as mudanças de composição mobile;
3. manter o hook compartilhado, navegação diária e grade diária já entregues;
4. restaurar a coluna de régua anterior apenas se necessário;
5. restaurar a camada anterior de Iniciar todos apenas como rollback temporário;
6. restaurar a apresentação anterior do acionador Status;
7. executar novamente testes, lint, build e validação;
8. registrar a causa em nova change se o comportamento desejado mudar.

Não executar rollback destrutivo de banco, dados, API ou dependências: a revisão é
de front-end e não cria migration.

## 29. Conclusão operacional do planejamento original

Este bloco preserva o roteiro original de aplicação da change. Após a execução
da revisão, o estado efetivamente aplicado e os resultados dos comandos estão
registrados na seção 30. O próximo passo de desenvolvimento originalmente
previsto era:

~~~bash
openspec instructions apply --change refatorar-agenda-mobile --json
~~~

Depois de implementar e validar todas as tarefas:

~~~bash
openspec validate refatorar-agenda-mobile --strict
~~~

Somente após testes, documentação, inspeção visual e tarefas concluídas deve-se
considerar o arquivamento da change.

## 30. Versão 3 — implementação efetivamente aplicada

Esta seção é o registro final da aplicação realizada no front-end em
01/12/2026. As seções anteriores continuam preservadas para mostrar o
planejamento, a motivação, os comparativos e as decisões intermediárias. Quando
um trecho histórico divergir dos valores abaixo, este capítulo representa o
código vigente confirmado no repositório.

### 30.1 Resultado geral

A change `refatorar-agenda-mobile` foi aplicada na rota `/appointments` sem
alterar o domínio de agendamentos. O resultado final mantém a separação entre
apresentação responsiva e autoridade da API:

| Área | Resultado aplicado | Efeito de domínio |
| --- | --- | --- |
| Topbar mobile | Menu, notificações, perfil e pacote ficam na faixa superior; navegação de data fica em faixa própria | Nenhum |
| Régua de horários | Primeira coluna mobile reduzida para `3.75rem`/`60px`, com `sticky left-0` | Nenhum |
| Hora corrente | `+` abre `PopoverContent` em portal; `Iniciar todos` fica fora do clipping da matriz | Mantém o mesmo `POST` coletivo |
| Status | Acionador `fixed`, inferior direito, `rounded-full`, com lista sob demanda | Nenhum; lista não filtra cartões |
| Desktop | Grade semanal e legenda expandida continuam na composição ampla | Nenhum |
| Escopo visual da referência | `Agendar atendimento` e sugestões de resolução continuam ausentes | Nenhum |

O front-end não passou a autorizar ações, não ganhou permissões novas e não
alterou estados canônicos. A API continua sendo a autoridade para catálogo,
unidade, conflito, transição de status e integridade dos dados.

### 30.2 Arquivos envolvidos na versão 3

| Arquivo | Responsabilidade na implementação |
| --- | --- |
| `src/components/AppTopbar/index.tsx` | Ordenação responsiva das ações, ocultação contextual e navegação diária/semanal |
| `src/components/__tests__/app-topbar.test.tsx` | Ordem observável do topbar mobile, ações preservadas e navegação |
| `src/features/appointments/pages/appointments-page.tsx` | Grade diária, régua compacta, ação da hora corrente e legenda Status |
| `src/features/appointments/__tests__/appointments-page.integration.test.tsx` | Coluna única, régua, legenda mobile/desktop, foco e ausência de requests |
| `src/features/appointments/__tests__/current-hour-action.integration.test.tsx` | Abertura portalizada, confirmação coletiva, Escape, clique fora e foco |
| `src/features/appointments/README.md` | Contrato de apresentação documentado para a feature |
| `openspec/changes/refatorar-agenda-mobile/tasks.md` | Evidências e estado das tarefas |
| `docs/IMPLEMENTACAO-CHANGE-REFATORAR-AGENDA-MOBILE-REESTRUTURADO-VERSAO-3.md` | Registro técnico completo e comparativo antes/depois |
| `docs/README.md` | Link para esta versão do documento |

Também foram preservados e atualizados os artefatos `proposal.md`, `design.md`
e a delta spec da change. Nenhum endpoint novo foi criado.

### 30.3 Passo 1 — preparar e limitar o contexto mobile

#### Como era

O topbar compartilhava a mesma composição para qualquer rota e viewport. A
busca, o botão `Hoje`, a criação manual, o calendário, as notificações, o
perfil e os pacotes competiam pelo mesmo espaço. A agenda também poderia
receber a variante compacta sem que a regra estivesse explicitamente ligada à
rota.

O problema não era apenas reduzir tamanhos: seria possível esconder controles
de uma tela e, acidentalmente, escondê-los em outra rota. Por isso, a mudança
usa dois sinais já existentes e os combina somente para a agenda mobile:

~~~tsx
const compactViewport = useCompactViewport()
const location = useLocation()

<AppTopbar
  isCompactViewport={compactViewport}
  isAppointmentsRoute={location.pathname === '/appointments'}
  isSidebarCollapsed={isSidebarCollapsed}
  isCompactSidebarOpen={isCompactSidebarOpen}
  onToggleSidebar={onToggleSidebar}
  onOpenCompactSidebar={onOpenCompactSidebar}
/>
~~~

#### Como está hoje

`AppTopbar` calcula uma única flag contextual:

~~~tsx
const { selectedDate, setSelectedDate, goToToday, moveByDay, moveByWeek } =
  useAppShellDate()
const { data: session } = useGetAppointmentSessionQuery()
const isMobileAppointments = isCompactViewport && isAppointmentsRoute
~~~

Essa flag é a condição de todos os refinamentos mobile. Assim:

- uma viewport compacta fora de `/appointments` continua exibindo o fluxo
  normal de agendamento;
- uma viewport ampla em `/appointments` continua desktop;
- somente a combinação compacta + rota da agenda recebe a composição revisada;
- os contratos de sessão e data permanecem compartilhados.

### 30.4 Passo 2 — reorganizar o topbar mobile

#### Como era

A estrutura anterior usava wrappers flexíveis sem uma ordem específica para a
agenda mobile:

~~~tsx
<div className="ml-auto flex items-center gap-2 max-[720px]:order-2">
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
  <Button aria-label="Notificações">
    <Bell aria-hidden="true" />
  </Button>
  <AccountMenu />
</div>
~~~

Em telas estreitas, essa ordem deixava o pacote disputar espaço com
notificações e perfil. A referência visual não autorizava inserir outro botão;
portanto, `Agendar atendimento` não foi criado nem substituído por uma nova
ação.

#### Como está hoje

O wrapper de navegação de data é identificável e recebe a terceira ordem no
mobile da agenda:

~~~tsx
<div
  data-testid={
    isMobileAppointments ? 'appointments-date-navigation' : undefined
  }
  className="flex min-w-0 items-center gap-2 max-[720px]:order-3 max-[720px]:w-full max-[720px]:justify-center"
>
  {!isMobileAppointments ? (
    <Button type="button" variant="outline" onClick={goToToday}>
      <CalendarDays aria-hidden="true" className="size-4" />
      <span>Hoje</span>
    </Button>
  ) : null}

  <nav aria-label="Navegação de data da agenda">
    <Button
      type="button"
      aria-label={isMobileAppointments ? 'Dia anterior' : 'Semana anterior'}
      onClick={() =>
        isMobileAppointments ? moveByDay(-1) : moveByWeek(-1)
      }
    >
      <ChevronLeft aria-hidden="true" />
    </Button>
    {/* seletor direto da data */}
    <Button
      type="button"
      aria-label={isMobileAppointments ? 'Próximo dia' : 'Próxima semana'}
      onClick={() =>
        isMobileAppointments ? moveByDay(1) : moveByWeek(1)
      }
    >
      <ChevronRight aria-hidden="true" />
    </Button>
  </nav>
</div>
~~~

As ações do mobile recebem uma faixa própria e ordem observável:

~~~tsx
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
  {session ? (
    <div
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-2',
        isMobileAppointments
          ? 'max-[720px]:contents'
          : 'max-[720px]:order-2 max-[720px]:w-full max-[720px]:justify-start',
      )}
    >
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
        className={cn(
          'max-[720px]:min-w-0 max-[720px]:flex-1 max-[720px]:px-3 max-[720px]:text-xs',
          isMobileAppointments &&
            'max-[720px]:order-3 max-[720px]:max-w-[13rem]',
        )}
      />
    </div>
  ) : null}

  <Button
    type="button"
    variant="outline"
    size="icon"
    aria-label="Notificações"
    className={cn(
      'relative size-11 rounded-xl border-[#dce8e1] bg-white text-[#20382d] shadow-sm',
      isMobileAppointments && 'max-[720px]:order-1',
    )}
  >
    <Bell aria-hidden="true" className="size-5" />
  </Button>

  <div
    data-testid={
      isMobileAppointments ? 'appointments-account-action' : undefined
    }
    className={cn(
      'rounded-full',
      'focus-within:ring-2 focus-within:ring-[#78c85e]/40',
      isMobileAppointments && 'max-[720px]:order-2',
    )}
  >
    <AccountMenu />
  </div>
</div>
~~~

#### Explicação da ordenação

O menu lateral é o primeiro item natural do `header`, sem ordem especial. A
faixa de ações vem em seguida no mobile (`order-2`). Dentro dela, a ordem
visual é:

1. notificações (`order-1`);
2. perfil (`order-2`);
3. `Agendamento de Pacotes` (`order-3`);
4. navegação de data na faixa seguinte (`order-3` do `header`, com largura
   completa).

O `display: contents` no wrapper de sessão permite que pacote, notificações e
perfil participem da ordenação da mesma faixa sem duplicar componentes. No
desktop, o wrapper conserva o layout anterior e os modificadores condicionais
mobile não alteram o fluxo amplo.

O teste correspondente verifica `data-testid`, classes de `order`, presença de
notificações, perfil e pacotes, ausência de pesquisa/Hoje/novo agendamento na
agenda mobile e navegação por dia.

### 30.5 Passo 3 — navegação de data e agenda diária

#### Como era

A tela calculava e renderizava a semana em todas as larguras:

~~~tsx
const weeklyGrid = useMemo(
  () => buildWeeklyAppointmentGrid(appointments, weekStart),
  [appointments, weekStart],
)
~~~

Isso mantinha cinco colunas em um espaço estreito e fazia o usuário procurar o
dia no eixo horizontal.

#### Como está hoje

A consulta continua semanal, mas a composição escolhe o construtor conforme o
viewport:

~~~tsx
const weeklyGrid = useMemo(
  () =>
    isCompactViewport
      ? buildDailyAppointmentGrid(appointments, selectedDate)
      : buildWeeklyAppointmentGrid(appointments, weekStart),
  [appointments, isCompactViewport, selectedDate, weekStart],
)
~~~

O construtor diário retorna um array com um único `WeeklyGridDay`, preservando
tipagem, posicionamento, lanes de sobreposição, duração e o código de cartões:

~~~tsx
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

O cabeçalho da agenda remove o ícone decorativo grande somente no mobile e
troca o texto de contexto para “Visualize e gerencie os atendimentos do dia”.
No desktop, o texto continua semanal e a grade conserva cinco cabeçalhos.

### 30.6 Passo 4 — estreitar e afixar a régua de horários

#### Como era

A primeira coluna mobile tinha o mesmo recuo visual amplo usado pelo desktop:

~~~tsx
const gridColumnsClassName = isCompactViewport
  ? 'grid-cols-[4.75rem_minmax(17rem,1fr)]'
  : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'
~~~

O scroller mobile também reservava apenas `pb-8` para seu rodapé.

#### Como está hoje

O tamanho compacto é nomeado e aplicado tanto à coluna do grid quanto ao
elemento da régua:

~~~tsx
const HOUR_HEIGHT_PX = 64
const MINUTE_HEIGHT_PX = HOUR_HEIGHT_PX / 60
const COMPACT_TIME_RULER_WIDTH_PX = 60

const gridColumnsClassName = isCompactViewport
  ? 'grid-cols-[3.75rem_minmax(17rem,1fr)]'
  : 'grid-cols-[4.75rem_repeat(5,minmax(13rem,1fr))]'
~~~

O scroller passou a reservar espaço inferior compatível com o acionador
`Status` fixo:

~~~tsx
<div
  data-testid="weekly-appointments-scroll"
  className={cn(
    'overflow-x-auto pb-20 max-[639px]:pb-56 sm:pb-32 lg:pb-20',
    isCompactViewport
      ? 'pb-24 max-[639px]:pb-24 sm:pb-24'
      : null,
  )}
>
~~~

O cabeçalho e o corpo usam a mesma variável `gridColumnsClassName`; isso evita
que a célula vazia do cabeçalho fique deslocada em relação ao horário.

O corpo da régua está hoje assim:

~~~tsx
<div
  data-testid="weekly-appointments-time-ruler"
  aria-label="Régua de horários da agenda"
  data-ruler-position={isCompactViewport ? 'sticky' : 'static'}
  data-ruler-width={isCompactViewport ? 'compact' : 'desktop'}
  className={cn(
    'relative w-full border-r border-[#dfe9ef] bg-[#f8fbfd] text-right text-xs font-semibold text-[#53657a]',
    isCompactViewport && 'sticky left-0 z-[5] bg-[#f8fbfd]',
  )}
  style={{
    minHeight: `${matrixHeight}px`,
    width: isCompactViewport
      ? `${COMPACT_TIME_RULER_WIDTH_PX}px`
      : undefined,
  }}
>
  {visualHourRows.map((row) => (
    <div
      key={row.hour}
      data-hour={row.hour}
      data-row-top={row.topPx}
      data-row-height={row.heightPx}
      className="relative border-b border-[#dfe9ef] pr-2"
      style={{
        top: `${row.topPx}px`,
        height: `${row.heightPx}px`,
      }}
    >
      <span>{formatHour(row.hour)}</span>
    </div>
  ))}
</div>
~~~

O valor `60` foi escolhido porque preserva os textos `07:00` a `20:00` com o
respiro da tipografia atual e remove aproximadamente 16px do recuo anterior.
`sticky left-0` mantém a régua na lateral esquerda enquanto o conteúdo da
matriz se desloca horizontalmente. O fundo opaco e `z-[5]` impedem que cartões
ou linhas atravessem visualmente a régua; a régua continua sem bloquear a
interação dos cartões porque não recebeu uma camada de captura de ponteiro.

O atributo `data-ruler-width` permite verificar separadamente o modo compacto e
o desktop. Os testes também confirmam a presença de `07:00` e `20:00`.

### 30.7 Passo 5 — corrigir a superfície `Iniciar todos`

#### Como era

A ação era montada dentro do contêiner absoluto de `72px` da hora corrente:

~~~tsx
{expandedHourKey === actionKey ? (
  <Button
    type="button"
    data-testid="start-current-hour-action"
    className="pointer-events-auto absolute right-1/2 bottom-[calc(100%+0.5rem)] h-10 translate-x-1/2 whitespace-nowrap rounded-full"
  >
    Iniciar todos
  </Button>
) : null}
~~~

Embora `whitespace-nowrap` impedisse a quebra do texto, o botão continuava
dentro da árvore de layout da matriz. Em um extremo da grade, bordas,
`overflow` ou cartões simultâneos poderiam esconder parte da superfície.
Além disso, o componente mantinha um listener manual de `pointerdown` para
detectar cliques fora, que não reconhecia naturalmente um conteúdo renderizado
em portal.

#### Como está hoje

O `+` é um `PopoverTrigger` controlado pelo mesmo estado de hora corrente:

~~~tsx
<Popover
  open={expandedHourKey === actionKey}
  onOpenChange={(open) =>
    setExpandedHourKey(open ? actionKey : null)
  }
>
  <PopoverTrigger asChild>
    <Button
      type="button"
      data-testid="start-current-hour-toggle"
      data-button-color="#6F3CFF"
      ref={actionToggleRef}
      aria-label={`Ações da hora ${String(currentHour.hour).padStart(2, '0')}:00`}
      aria-expanded={expandedHourKey === actionKey}
      onClick={(event) => {
        event.stopPropagation()
      }}
      className="pointer-events-auto absolute right-0 bottom-0 size-12 rounded-full bg-transparent p-0 text-[#6F3CFF] shadow-none hover:bg-[#6F3CFF]/10 focus-visible:ring-[#6F3CFF]"
    >
      <Plus aria-hidden="true" className="size-8 stroke-[1.5]" />
    </Button>
  </PopoverTrigger>

  <PopoverContent
    side="top"
    align="end"
    sideOffset={8}
    collisionPadding={8}
    avoidCollisions
    data-testid="start-current-hour-surface"
    className="z-[60] w-auto min-w-[10rem] p-2"
  >
    <Button
      type="button"
      data-testid="start-current-hour-action"
      disabled={
        eligibleCount === 0 || startCurrentHourState.isLoading
      }
      onClick={(event) => {
        event.stopPropagation()
        void startAllInCurrentHour()
      }}
      className="h-10 w-full whitespace-nowrap rounded-full bg-[#078f58] px-4 text-sm font-bold text-white shadow-[0_8px_18px_rgb(4_92_57_/_28%)] hover:bg-[#057949] focus-visible:ring-[#078f58]"
      aria-label={`Iniciar todos os agendamentos de ${currentHour.hour}:00 nesta unidade`}
    >
      {startCurrentHourState.isLoading ? 'Iniciando...' : 'Iniciar todos'}
    </Button>
  </PopoverContent>
</Popover>
~~~

`PopoverContent` usa `PopoverPrimitive.Portal` em
`src/components/ui/popover.tsx`. Portanto, a superfície não é descendente
visual do scroller que poderia cortá-la. `side="top"`, `align="end"`,
`collisionPadding={8}` e `avoidCollisions` permitem que o Radix ajuste a
posição perto das bordas.

O efeito de fechamento deixou de registrar `pointerdown` manual e mantém
somente Escape e retorno de foco:

~~~tsx
useEffect(() => {
  if (!expandedHourKey) return

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    setExpandedHourKey(null)
    actionToggleRef.current?.focus()
  }

  document.addEventListener('keydown', onKeyDown)
  return () => document.removeEventListener('keydown', onKeyDown)
}, [expandedHourKey])
~~~

O componente Radix controla o clique fora, inclusive quando o conteúdo está no
portal. Abrir o `+` continua sem chamada HTTP. Somente o botão `Iniciar todos`
executa `startAllInCurrentHour()`, que mantém o contrato existente:

~~~ts
{
  unitId: session.activeUnitId,
  hourStart: currentHour.start.toISOString(),
}
~~~

O teste verifica, na ordem:

1. o contêiner de `72px` continua ancorado no canto inferior direito do grupo;
2. o `+` permanece circular e roxo;
3. a superfície aparece em `start-current-hour-surface`;
4. o rótulo completo está visível dentro da superfície;
5. abrir não cria request;
6. confirmar cria uma única requisição;
7. o status dos elegíveis é atualizado pela resposta;
8. estados não elegíveis permanecem preservados;
9. Escape fecha e devolve o foco;
10. clique fora fecha sem disparar a API.

### 30.8 Passo 6 — tornar `Status` arredondado e persistente

#### Como era

O botão mobile ficava no fluxo da agenda, após o scroller, com uma aparência
retangular:

~~~tsx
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
  </Popover>
</div>
~~~

Esse formato podia desaparecer durante a rolagem e ocupava uma faixa de
layout. O botão também não se diferenciava visualmente de um controle comum.

#### Como está hoje

O wrapper mobile é fixo no canto inferior direito, não captura ponteiros fora
do botão e protege a área segura inferior:

~~~tsx
{isCompactViewport ? (
  <div
    data-testid="appointments-legend"
    data-legend-position="fixed"
    data-legend-density="compact"
    data-legend-reserved-space="true"
    className="pointer-events-none fixed right-4 bottom-4 z-40 pb-[env(safe-area-inset-bottom)]"
  >
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          data-testid="appointments-status-toggle"
          aria-label="Status"
          aria-controls="appointments-status-list"
          className="pointer-events-auto h-11 rounded-full border-[#dce8e1] bg-white px-4 text-[#20382d] shadow-[0_8px_18px_rgb(32_56_45_/_18%)] hover:bg-[#edf8f2] hover:text-[#143f32]"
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
        sideOffset={8}
        collisionPadding={8}
        className="w-[min(22rem,calc(100vw-2rem))] max-h-[min(28rem,calc(100vh-8rem))] overflow-y-auto p-3"
      >
        {/* legendItems permanece compartilhado */}
      </PopoverContent>
    </Popover>
  </div>
) : (
  <aside
    aria-label="Legenda dos estados da agenda"
    data-testid="appointments-legend"
    data-legend-position="fixed"
    data-legend-density="compact"
    data-legend-reserved-space="true"
    className="fixed right-0 bottom-0 left-0 ..."
  >
    {/* legenda desktop preservada */}
  </aside>
)}
~~~

O botão usa `rounded-full`, altura `h-11` e sombra própria. O wrapper recebe
`z-40`, `right-4` e `bottom-4`, portanto permanece visível enquanto a matriz
rola. A matriz mobile recebe `pb-24` para que o controle fixo não cubra o
último cartão ou a régua. A lista continua fechada inicialmente, abre em
portal pelo `Popover`, permanece informativa e não altera os dados.

O desktop não usa esse wrapper: sua legenda continua expandida em uma tarja
`fixed` inferior que respeita a largura da sidebar. Essa separação evita que o
ajuste mobile modifique a composição ampla.

### 30.9 Dados e semântica do Status preservados

O ajuste visual reutiliza um único `legendItems`:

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

O botão `Status` não é filtro. Abrir, fechar, usar `Escape`, clicar fora ou
acionar novamente não altera cards, status ou quantidade de consultas. A
acessibilidade permanece baseada em `aria-expanded`, `aria-controls`, nome
`Status` e retorno de foco fornecidos pelo componente `Popover`.

### 30.10 Testes adicionados e alterados

#### Topbar

Em `src/components/__tests__/app-topbar.test.tsx`, o cenário de agenda mobile
confirma:

~~~tsx
const mobileActions = await screen.findByTestId(
  'appointments-mobile-actions',
)

expect(mobileActions).toHaveClass('max-[720px]:flex-1')
expect(mobileActions).toHaveClass('max-[720px]:justify-end')
expect(
  within(mobileActions).getByRole('button', { name: /notificações/i }),
).toHaveClass('max-[720px]:order-1')
expect(screen.getByTestId('appointments-account-action')).toHaveClass(
  'max-[720px]:order-2',
)
expect(
  await within(mobileActions).findByRole('button', {
    name: /agendamento de pacotes/i,
  }),
).toHaveClass('max-[720px]:order-3')
expect(screen.getByTestId('appointments-date-navigation')).toHaveClass(
  'max-[720px]:order-3',
)
~~~

O mesmo teste garante que pesquisa, `Hoje` e novo agendamento não aparecem na
rota mobile, mas pacote, notificações, perfil e navegação por dia permanecem.

#### Agenda e Status

Em `appointments-page.integration.test.tsx`:

~~~tsx
const timeRuler = within(dailyGrid).getByTestId(
  'weekly-appointments-time-ruler',
)
expect(timeRuler).toHaveAttribute('data-ruler-position', 'sticky')
expect(timeRuler).toHaveAttribute('data-ruler-width', 'compact')
expect(timeRuler).toHaveClass('sticky', 'left-0')
expect(timeRuler).toHaveTextContent('07:00')
expect(timeRuler).toHaveTextContent('20:00')

const legend = within(dailyGrid).getByTestId('appointments-legend')
const toggle = within(dailyGrid).getByTestId('appointments-status-toggle')

expect(legend).toHaveAttribute('data-legend-position', 'fixed')
expect(legend).toHaveAttribute('data-legend-reserved-space', 'true')
expect(legend).toHaveClass(
  'pointer-events-none',
  'fixed',
  'right-4',
  'bottom-4',
  'z-40',
)
expect(toggle).toHaveClass(
  'pointer-events-auto',
  'h-11',
  'rounded-full',
)
~~~

O cenário continua confirmando os cinco grupos de status, abertura sem nova
query, `aria-expanded`, Escape, toggle, clique fora e retorno de foco. Também
verifica o `pb-24` do scroller mobile.

#### Ação da hora corrente

Em `current-hour-action.integration.test.tsx`, a abertura agora é validada
por meio da superfície portalizada:

~~~tsx
await user.click(toggle)
const surface = await screen.findByTestId('start-current-hour-surface')
expect(surface).toBeVisible()
expect(
  within(surface).getByTestId('start-current-hour-action'),
).toBeVisible()
expect(apiScenario.startCurrentHourRequests).toHaveLength(0)
~~~

Depois, o teste confirma uma única chamada ao clicar em `Iniciar todos`, a
atualização dos elegíveis, o fechamento por Escape, clique fora e o retorno de
foco ao `+`.

### 30.11 Documentação da feature atualizada

`src/features/appointments/README.md` agora descreve explicitamente:

- uma data por vez no mobile e cinco dias no desktop;
- navegação diária mobile e semanal desktop;
- régua mobile de `60px`, `sticky left-0`, opaca e alinhada ao cabeçalho;
- reserva `pb-24` para o botão de Status;
- botão `Status` fixo, inferior direito e totalmente arredondado;
- lista de Status informativa, sem filtro ou mutação;
- `Popover` em portal para evitar clipping de `Iniciar todos`;
- abertura sem request e confirmação por chamada coletiva única;
- foco, Escape, clique fora e fechamento da superfície;
- manutenção da legenda desktop;
- ausência de `Agendar atendimento` e sugestões de resolução;
- ausência de endpoints, payloads, rotas e permissões novas.

### 30.12 OpenSpec e rastreabilidade

Os artefatos mantidos na change são:

~~~text
openspec/changes/refatorar-agenda-mobile/proposal.md
openspec/changes/refatorar-agenda-mobile/specs/weekly-appointments/spec.md
openspec/changes/refatorar-agenda-mobile/design.md
openspec/changes/refatorar-agenda-mobile/tasks.md
~~~

O estado das tarefas após a aplicação é `17/18` concluídas. A única tarefa
aberta é a inspeção visual integrada `4.3`. As verificações DOM, acessibilidade
e comportamento foram executadas; a inspeção visual não foi declarada como
realizada porque a CUA retornou `browsers: []` nesta sessão.

Essa distinção é importante: testes de JSDOM confirmam árvore, atributos,
classes, foco e requests, mas não comprovam sozinhos clipping real, posição
física do `fixed` ou comportamento visual da rolagem horizontal.

### 30.13 Comandos executados e resultados

#### Testes direcionados integrados

~~~bash
npm run test -- \
  src/components/__tests__/app-topbar.test.tsx \
  src/features/appointments/__tests__/appointments-page.integration.test.tsx \
  src/features/appointments/__tests__/current-hour-action.integration.test.tsx \
  src/features/appointments/__tests__/weekly-grid.test.ts \
  --run
~~~

Resultado confirmado:

~~~text
Test Files  4 passed (4)
Tests       53 passed (53)
~~~

Os testes isolados também passaram:

~~~text
appointments-page.integration.test.tsx: 30 passed
current-hour-action.integration.test.tsx: 7 passed
app-topbar.test.tsx: 11 passed na execução direcionada anterior
~~~

#### Qualidade e build

~~~bash
npm run lint
npm run build
git diff --check
~~~

Resultado:

- `npm run lint`: aprovado;
- `npm run build`: aprovado com TypeScript e Vite;
- `git diff --check`: aprovado;
- o build mantém somente o aviso conhecido de chunk principal acima de
  `500 kB`, sem falha de compilação.

#### Validação OpenSpec

~~~bash
openspec validate refatorar-agenda-mobile --strict
~~~

Resultado:

~~~text
Change 'refatorar-agenda-mobile' is valid
~~~

O comando confirma a coerência estrutural de proposta, delta spec, design e
tasks. A change não foi arquivada, pois a inspeção visual integrada continua
dependente de um navegador disponível.

### 30.14 Roteiro de inspeção visual pendente

Quando um navegador estiver disponível, executar o seguinte roteiro sem
alterar os artefatos de planejamento:

1. Abrir `/appointments` em `393x852`, `360x800` e `412x915`.
2. Confirmar o menu, notificações, perfil e pacote na faixa superior.
3. Confirmar a data na faixa seguinte, com `Dia anterior` e `Próximo dia`.
4. Confirmar que busca, `Hoje`, `Agendar atendimento` e sugestões não existem.
5. Confirmar que o seletor direto de data permanece acessível.
6. Rolar horizontalmente a matriz e observar a régua com largura reduzida.
7. Confirmar que `07:00`, horários intermediários e `20:00` permanecem legíveis.
8. Usar uma hora corrente com cartões simultâneos.
9. Abrir o `+` próximo à primeira faixa e à última faixa da matriz.
10. Confirmar que `Iniciar todos` aparece inteiro, sem clipping ou quebra.
11. Fechar a superfície por Escape e verificar o foco no `+`.
12. Confirmar que abrir o `+` não altera dados.
13. Abrir `Status` e rolar a agenda para confirmar que o botão permanece visível.
14. Confirmar formato circular, posição inferior direita e ausência de cobertura
    da régua/cartões.
15. Confirmar os cinco grupos na lista e fechar por Escape, clique fora e toggle.
16. Repetir em desktop para confirmar cinco colunas e legenda expandida fixa.
17. Registrar o resultado na tarefa `4.3` antes de arquivar a change.

### 30.15 Checklist final da versão 3

- [x] Documento renomeado para `...REESTRUTURADO-VERSAO-3.md`.
- [x] Conteúdo histórico preservado.
- [x] Topbar mobile reorganizado sem criar `Agendar atendimento`.
- [x] Painel de sugestões não criado.
- [x] Navegação diária mobile preservada.
- [x] Navegação semanal desktop preservada.
- [x] Agenda mobile renderizada em uma coluna.
- [x] Régua reduzida para `60px` e afixada à esquerda.
- [x] `Iniciar todos` movido para superfície portalizada.
- [x] Abertura do `+` sem request HTTP.
- [x] Confirmação coletiva preservada.
- [x] `Status` arredondado e fixo.
- [x] Espaço inferior reservado para não cobrir a matriz.
- [x] Legenda desktop preservada.
- [x] Testes direcionados aprovados.
- [x] Lint aprovado.
- [x] Build aprovado.
- [x] Validação OpenSpec estrita aprovada.
- [ ] Inspeção visual integrada, bloqueada pela ausência de navegador CUA.

### 30.16 Resumo para manutenção futura

Para alterar novamente a agenda mobile, o desenvolvedor deve começar pela
change OpenSpec e por este capítulo final, depois conferir o código atual:

~~~bash
rg -n "isMobileAppointments|appointments-mobile-actions|COMPACT_TIME_RULER_WIDTH_PX|start-current-hour-surface|appointments-status-toggle" \
  src/components/AppTopbar/index.tsx \
  src/features/appointments/pages/appointments-page.tsx
~~~

As regras de manutenção são:

1. não aumentar a régua sem validar a legibilidade e o alinhamento do
   cabeçalho;
2. não mover `Iniciar todos` de volta para dentro de um contêiner com
   `overflow` sem comprovar as bordas da matriz;
3. não trocar `fixed` do Status por fluxo normal sem verificar rolagem e área
   segura;
4. não duplicar `legendItems`;
5. não transformar a legenda em filtro;
6. não adicionar os elementos explicitamente excluídos da referência;
7. não alterar endpoint, payload, rota, permissão ou status canônico por meio
   de uma mudança visual;
8. atualizar testes, README, tasks e este documento quando o comportamento
   realmente mudar.

Este é o estado documentado da implementação da change
`refatorar-agenda-mobile` no front-end na versão 3.


