# Implementação da change corrigir-formatacao-agenda-e-menu-basic

## Identificação

| Item | Valor |
| --- | --- |
| Projeto | agendamentos-smart |
| Área | Front-end React, TypeScript e Vite |
| Change | corrigir-formatacao-agenda-e-menu-basic |
| Branch solicitada | ajuste-div-front |
| Branch no checkout | refactor/ajuste-div-front |
| Status | Implementada; 21/21 tarefas concluídas |

Este documento registra a implementação da change, o código anterior, o código
atual, os paths, as linhas alteradas, as decisões técnicas, os testes, o
ajuste complementar do botão de hover da célula de hora e o campo controlado
de data inicial do agendamento por pacote.

---

## 1. Escopo

Foram implementados:

- datas da prévia de pacote em pt-BR;
- campo `Data inicial` do agendamento por pacote em `dd/MM/yyyy`, mantendo o
  valor técnico ISO para a API;
- distinção visual entre Hoje e a data selecionada;
- grade horizontal sobre todas as colunas, inclusive hoje;
- ocultação de menus administrativos para BASIC;
- affordance visual de + para a célula livre e futura em hover e foco.

Não foram alterados endpoints, contratos HTTP, payloads, rotas, banco, regras de
recorrência, fusos, dependências ou autorização server-side.

A ocultação do menu é apenas apresentação. A API continua sendo a autoridade
para acesso, escopo, conflitos e integridade.

---

## 2. Planejamento OpenSpec

Artefatos:

- openspec/changes/corrigir-formatacao-agenda-e-menu-basic/proposal.md
- openspec/changes/corrigir-formatacao-agenda-e-menu-basic/specs/weekly-appointments/spec.md
- openspec/changes/corrigir-formatacao-agenda-e-menu-basic/specs/application-shell-baseline/spec.md
- openspec/changes/corrigir-formatacao-agenda-e-menu-basic/design.md
- openspec/changes/corrigir-formatacao-agenda-e-menu-basic/tasks.md

A change contém proposal, specs, design e tasks. As extensões do hover e do
campo controlado de data foram registradas também na proposal, na spec de
agenda, no design e nas tarefas.

Validação:

~~~bash
openspec validate corrigir-formatacao-agenda-e-menu-basic --strict
~~~

Resultado:

~~~text
Change 'corrigir-formatacao-agenda-e-menu-basic' is valid
~~~

---

## 3. Formatação da prévia de pacote

### Arquivos e linhas

- Código: src/features/packages/components/package-appointment-dialog.tsx
- Helper: linhas 69–73
- Resumo: linhas 954–958
- Sessões: linhas 960–964
- Teste: src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx,
  linhas 330–353
- README: src/features/packages/README.md, linhas 145–147

### Como era

~~~tsx
<p className="mt-1 text-sm text-[#355746]">
  {previewState.data.sessions.length} sessões ·{' '}
  {previewState.data.firstDate} até {previewState.data.lastDate}
</p>

<li key={item.sequence}>
  {item.sequence}. {item.date} às {item.time}
</li>
~~~

A tela exibia diretamente a data ISO recebida da API, como 2026-12-17.

### Como está hoje

Path: src/features/packages/components/package-appointment-dialog.tsx,
linhas 69–73.

~~~tsx
function formatPreviewDate(date: string) {
  const [year, month, day] = date.split('-')
  if (!year || !month || !day) return date
  return `${day}/${month}/${year}`
}
~~~

O código atual usa template string equivalente na última linha. O helper é
aplicado apenas no texto visível:

~~~tsx
<p className="mt-1 text-sm text-[#355746]">
  {previewState.data.sessions.length} sessões ·{' '}
  {formatPreviewDate(previewState.data.firstDate)} até{' '}
  {formatPreviewDate(previewState.data.lastDate)}
</p>

<li key={item.sequence}>
  {item.sequence}. {formatPreviewDate(item.date)} às {item.time}
</li>
~~~

O estado, o contrato e o payload continuam em yyyy-MM-dd. A implementação não
converte para Date, evitando alteração do dia por timezone.

### Teste

Path: src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx,
linhas 330–352.

~~~tsx
it('apresenta as datas da prévia no padrão pt-BR sem alterar o payload', async () => {
  const user = userEvent.setup()
  const { previewRequests } = setupPackageApi()

  renderWithProviders(
    <PackageAppointmentDialog
      session={adminSession}
      defaultDate="2026-12-17"
    />,
  )

  await openDialog(user)
  expect(screen.getByLabelText('Data inicial')).toHaveValue('17/12/2026')
  await selectOption(user, 'Unidade', 'unit-a')
  await selectOption(user, 'Paciente', 'patient-a')
  await selectOption(user, 'Pacote', 'package-unit-a')
  await chooseTime(user, '08:00')
  await user.click(screen.getByRole('button', { name: /gerar prévia/i }))

  const preview = await screen.findByTestId('package-preview')
  expect(preview).toHaveTextContent('1 sessões · 17/12/2026 até 30/12/2026')
  expect(preview).toHaveTextContent('1. 17/12/2026 às 08:00')
  expect(preview).not.toHaveTextContent('2026-12-17')
  expect(previewRequests[0]).toMatchObject({ startDate: '2026-12-17' })
})
~~~

### Campo controlado `Data inicial`

#### Arquivos e linhas

- Helpers: `src/features/packages/components/package-appointment-dialog.tsx`,
  linhas 75–102.
- Estado visual e estado técnico: o mesmo arquivo, linhas 265–282.
- Sincronização ao abrir/trocar célula: linhas 420–439 e 462–478.
- Campo renderizado: linhas 731–764.
- Testes: `src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx`,
  linhas 330–408, 749, 816, 829 e 873–875.
- Documentação do módulo: `src/features/packages/README.md`, linhas 126–129.

#### Como era

Path: `src/features/packages/components/package-appointment-dialog.tsx`,
linhas 699–708 antes da alteração.

~~~tsx
<input
  aria-label="Data inicial"
  className={controlClassName}
  type="date"
  value={startDate}
  onChange={(event) => {
    setStartDate(event.target.value)
    resetPreview()
  }}
/>
~~~

O controle nativo mantinha o valor técnico correto em `yyyy-MM-dd`, mas o
navegador decidia a ordem visual dos números. Em uma localidade en-US, por
exemplo, a mesma data aparecia como `12 / 29 / 2026`. O texto exibido e o
estado técnico eram o mesmo valor, portanto o frontend não conseguia impor
`dd/MM/yyyy` de forma consistente.

#### Como está hoje

O componente separa o valor digitado do valor usado pela regra de negócio:

- `startDateInput` contém o texto visível, como `29/12/2026`;
- `startDate` contém a representação ISO, como `2026-12-29`;
- somente `startDate` entra em `currentRequestKey`, validações, prévia e
  payloads.

Path: `src/features/packages/components/package-appointment-dialog.tsx`,
linhas 75–102.

~~~tsx
function maskDateInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8)

  if (digits.length <= 2) return digits
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

function parseDateInput(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (!match) return ''

  const [, day, month, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return ''
  }

  return `${year}-${month}-${day}`
}
~~~

`maskDateInput` remove caracteres não numéricos, limita a oito algarismos e
insere as barras depois do dia e do mês. `parseDateInput` só devolve ISO quando
a entrada tem dez caracteres e corresponde a uma data civil real; datas como
`31/02/2026` resultam em string vazia.

Path: `src/features/packages/components/package-appointment-dialog.tsx`,
linhas 265–282.

~~~tsx
const initialStartDate = initialSlot?.date ?? defaultDate ?? ''
const [startDate, setStartDate] = useState(initialStartDate)
const [startDateInput, setStartDateInput] = useState(() =>
  formatPreviewDate(initialStartDate),
)
const startDateInputIsInvalid =
  startDateInput.length === 10 && !parseDateInput(startDateInput)
~~~

Quando o diálogo abre ou recebe uma nova célula, os dois estados são
sincronizados a partir da data ISO:

~~~tsx
const nextStartDate = initialSlot?.date ?? defaultDate ?? ''
setStartDate(nextStartDate)
setStartDateInput(formatPreviewDate(nextStartDate))
~~~

Path: `src/features/packages/components/package-appointment-dialog.tsx`,
linhas 731–764.

~~~tsx
<FormField
  label="Data inicial"
  labelClassName={requiredLabelClassName}
  error={
    startDateInputIsInvalid
      ? 'Informe uma data válida no formato dd/mm/aaaa.'
      : undefined
  }
>
  <input
    aria-label="Data inicial"
    className={controlClassName}
    type="text"
    inputMode="numeric"
    maxLength={10}
    placeholder="dd/mm/aaaa"
    value={startDateInput}
    aria-invalid={startDateInputIsInvalid}
    onChange={(event) => {
      const nextInput = maskDateInput(event.target.value)
      const nextStartDate = parseDateInput(nextInput)

      setStartDateInput(nextInput)
      setStartDate(nextStartDate)
      resetPreview()
    }}
  />
</FormField>
~~~

O `input` permanece como filho direto de `FormField` porque esse componente
compartilhado clona o controle para injetar `id` e `aria-describedby`. O erro é
entregue pela propriedade `error`, mantendo o vínculo acessível entre label,
campo e mensagem.

Path: `src/features/packages/components/package-appointment-dialog.tsx`,
linhas 529–537. O request continua enviando ISO:

~~~tsx
const request = {
  unitId: effectiveUnitId,
  patientId,
  packageId,
  startDate,
  time,
  professionalId: professionalId || null,
  effectiveWeekDays,
}
~~~

Assim, a relação final é:

~~~text
Exibição:       29/12/2026
Estado técnico: 2026-12-29
API:            startDate = "2026-12-29"
~~~

#### Testes do campo

Path: `src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx`,
linhas 330–408.

Os testes cobrem:

1. data recebida em ISO sendo exibida como `17/12/2026`;
2. digitação de `18/12/2026` e envio de `2026-12-18` no payload;
3. rejeição de `31/02/2026`, aplicação de `aria-invalid="true"`, mensagem de
   erro e botão `Gerar prévia` desabilitado;
4. sincronização de datas abertas pela célula da agenda em `13/08/2026` e
   `14/08/2026`;
5. edição de data em teste de confirmação usando `14/08/2026` na interface e
   `2026-08-14` no request.

Não houve alteração no endpoint, no tipo `PackageAppointmentInput` ou no
contrato do backend.

---

## 4. Hoje e data selecionada

### Arquivos e linhas

- Código: src/features/appointments/pages/appointments-page.tsx
- Chaves: linhas 310–314
- Cabeçalho: linhas 620–668
- Colunas: linhas 772–829
- Testes: src/features/appointments/__tests__/appointments-page.integration.test.tsx,
  linhas 418–497
- README: src/features/appointments/README.md, linhas 19–23

### Como era

A aparência verde era derivada apenas de isSelected:

~~~tsx
const isSelected = day.key === selectedDayKey

className={cn(
  'relative flex min-h-[5.5rem] items-center justify-between gap-2 border-r border-[#dfe9ef] px-4 py-3 last:border-r-0',
  isSelected && 'bg-[#d6f3e4] shadow-[inset_0_3px_0_#069b6d]',
)}
~~~

O mesmo estado também controlava texto, ícone e tarja. Assim, uma data
selecionada em outra semana podia parecer Hoje.

### Como está hoje

Path: src/features/appointments/pages/appointments-page.tsx, linhas 310–314.

~~~tsx
const selectedDayKey = format(selectedDate, 'yyyy-MM-dd')
const todayKey = format(new Date(), 'yyyy-MM-dd')
~~~

Path: src/features/appointments/pages/appointments-page.tsx, linhas 620–638.

~~~tsx
{weeklyGrid.map((day) => {
  const isSelected = day.key === selectedDayKey
  const isToday = day.key === todayKey

  return (
    <div
      key={day.key}
      role="columnheader"
      data-selected={isSelected}
      data-today={isToday}
      className={cn(
        'relative flex min-h-[5.5rem] items-center justify-between gap-2 border-r border-[#dfe9ef] px-4 py-3 last:border-r-0',
        isToday &&
          'bg-[#d6f3e4] shadow-[inset_0_3px_0_#069b6d]',
        isSelected &&
          !isToday &&
          'bg-[#eef8f3] shadow-[inset_0_0_0_1px_#b8e4cf]',
      )}
    >
~~~

O rótulo Hoje também depende exclusivamente de isToday:

~~~tsx
{isToday ? (
  <span className="mt-1 inline-flex rounded-full bg-[#069b6d] px-2.5 py-0.5 text-xs font-bold text-white">
    Hoje
  </span>
) : null}
~~~

Path: src/features/appointments/pages/appointments-page.tsx, linhas 813–828.

~~~tsx
<section
  key={day.key}
  role="region"
  data-selected={isSelected}
  data-today={day.key === todayKey}
  className={cn(
    'relative z-0 min-w-0 border-r border-[#dfe9ef] last:border-r-0',
    day.key === todayKey && 'bg-[#f4fcf8]/60',
    isSelected &&
      day.key !== todayKey &&
      'bg-[#f7fcf9]/80',
  )}
>
~~~

A coluna atual recebe o fundo de hoje. Outra data selecionada recebe apenas o
fundo neutro de navegação.

### Teste

Path: src/features/appointments/__tests__/appointments-page.integration.test.tsx,
linhas 440–479.

O teste:

1. confirma data corrente com data-today=true;
2. navega para 2026-08-05;
3. confirma data-selected=true;
4. confirma data-today=false em todas as colunas;
5. confirma que Hoje não existe;
6. retorna para a semana atual;
7. confirma que 2026-08-13 continua sendo hoje e 2026-08-12 é apenas selecionado.

---

## 5. Grade horizontal

### Arquivos e linhas

- Código: src/features/appointments/pages/appointments-page.tsx, linhas 745–770
- Teste: src/features/appointments/__tests__/appointments-page.integration.test.tsx,
  linhas 481–497

### Como era

~~~tsx
<div
  aria-hidden="true"
  className="pointer-events-none absolute inset-0 z-0"
>
  {visualHourRows.map((row) => (
    <div
      key={row.hour}
      className="absolute inset-x-0 border-b border-[#dfe9ef]"
      style={{ top: row.topPx + row.heightPx - 1 + 'px' }}
    />
  ))}
</div>
~~~

### Como está hoje

~~~tsx
<div
  aria-hidden="true"
  data-testid="weekly-appointments-grid-lines"
  className="pointer-events-none absolute inset-0 z-[1]"
>
  {visualHourRows.map((row) => (
    <div
      key={row.hour}
      data-testid={'weekly-grid-line-' + row.hour}
      className="absolute inset-x-0 border-b border-[#dfe9ef]"
      style={{ top: row.topPx + row.heightPx - 1 + 'px' }}
    />
  ))}
</div>
~~~

A camada única atravessa toda a matriz. z-[1] coloca os divisores acima dos
fundos das colunas; pointer-events-none mantém as células interativas.

O teste procura o container e confirma 13 divisores, verificando também a coluna
de hoje e uma coluna que não é hoje.

---

## 6. Menus administrativos para BASIC

### Arquivos e linhas

- Código: src/components/AppSidebar/index.tsx
- Tipo: linha 20
- Tipos de item: linhas 22–45
- Itens protegidos: linhas 66–120
- Filtro: linhas 191–201
- Teste: src/components/__tests__/app-sidebar.test.tsx, linhas 93–115
- README: src/components/AppSidebar/README.md, linhas 22–24

### Como era

~~~tsx
type AvailableNavigationItem = {
  label: string
  icon: LucideIcon
  to: string
  availability: 'available'
  roles?: Array<'ADMIN' | 'SUPER_ADMIN_GLOBAL'>
}

type UnavailableNavigationItem = {
  label: string
  icon: LucideIcon
  availability: 'unavailable'
}

type NavigationSubmenuItem = {
  label: string
  icon: LucideIcon
  children: Array<{
    label: string
    to: string
  }>
}
~~~

Financeiro e Serviços não possuíam roles.

### Como está hoje

Path: src/components/AppSidebar/index.tsx, linhas 20–45.

~~~tsx
type NavigationRole = 'ADMIN' | 'SUPER_ADMIN_GLOBAL'

type AvailableNavigationItem = {
  label: string
  icon: LucideIcon
  to: string
  availability: 'available'
  roles?: NavigationRole[]
}

type UnavailableNavigationItem = {
  label: string
  icon: LucideIcon
  availability: 'unavailable'
  roles?: NavigationRole[]
}

type NavigationSubmenuItem = {
  label: string
  icon: LucideIcon
  roles?: NavigationRole[]
  children: Array<{
    label: string
    to: string
  }>
}
~~~

Os itens solicitados passaram a declarar ADMIN:

Path: src/components/AppSidebar/index.tsx, linhas 66–120.

~~~tsx
{
  label: 'Importar pacientes e agendamentos',
  icon: FileUp,
  to: '/imports/patients-appointments',
  availability: 'available',
  roles: ['ADMIN'],
},
{
  label: 'Profissionais',
  icon: Stethoscope,
  to: '/doctor',
  availability: 'available',
  roles: ['ADMIN'],
},
{
  label: 'Configurações',
  icon: Settings,
  to: '/configuration',
  availability: 'available',
  roles: ['ADMIN'],
},
{
  label: 'Serviços',
  icon: CircleHelp,
  roles: ['ADMIN'],
  children: [
    { label: 'Serviços oferecidos', to: '/services/offerings' },
    { label: 'Pacotes', to: '/services/packages' },
  ],
},
{
  label: 'Financeiro',
  icon: CircleDollarSign,
  availability: 'unavailable',
  roles: ['ADMIN'],
},
~~~

O filtro existente continua sendo aplicado após confirmação do perfil:

~~~tsx
const { data: profile, isSuccess, isFetching } = useGetProfileQuery()
const confirmedRole = isSuccess && !isFetching ? profile?.role : undefined

{sidebarNavigationItems.map((item) => {
  if (
    confirmedRole === 'SUPER_ADMIN_GLOBAL' &&
    (!('roles' in item) ||
      !item.roles?.includes('SUPER_ADMIN_GLOBAL'))
  ) {
    return null
  }

  if (
    'roles' in item &&
    item.roles &&
    !item.roles.some((role) => role === confirmedRole)
  ) {
    return null
  }
~~~

O teste de BASIC verifica desktop e compacto e confirma que os itens não estão
presentes no DOM.

---

## 7. Botão de hover da célula

### Arquivos e linhas

- Código: src/features/appointments/pages/appointments-page.tsx
- Elegibilidade: linhas 835–847
- Botão e foco: linhas 876–915
- Affordance: linhas 917–929
- Teste: src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx,
  linhas 116–137
- README: src/features/appointments/README.md, linhas 91–93

### Como era

O botão era uma superfície transparente:

~~~tsx
{canOpenPackage ? (
  <button
    type="button"
    data-testid={cellTestId}
    aria-label={cellAccessibleName}
    className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6F3CFF] focus-visible:outline-offset-[-2px]"
    onClick={openCellPackageDialog}
  />
) : null}
~~~

O clique e as validações já funcionavam. Faltava apenas uma indicação visual.

### Elegibilidade atual

~~~tsx
const cellKey = day.key + '-' + hour
const time = String(hour).padStart(2, '0') + ':00'

const canOpenPackage =
  Boolean(session && activeUnit?.timeZone && selectedUnitId) &&
  !appointmentsQuery.isFetching &&
  !appointmentsQuery.isError &&
  isEmptyAppointmentHour(day.appointments, hour) &&
  isFutureLocalAppointmentTime(
    day.key,
    time,
    activeUnit?.timeZone ?? '',
    clockNow,
  )
~~~

A affordance só existe em célula livre, futura, com sessão, unidade, timezone e
consulta da agenda confiável.

### Como está hoje

Path: src/features/appointments/pages/appointments-page.tsx, linhas 877–915.

~~~tsx
<button
  type="button"
  data-testid={cellTestId}
  data-hover-action-visible={hoveredDayHour === cellKey}
  aria-label={cellAccessibleName}
  className="group absolute inset-0 z-[2] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6F3CFF] focus-visible:outline-offset-[-2px]"
  onFocus={() => {
    setHoveredHour(hour)
    setHoveredDayHour(cellKey)
  }}
  onBlur={() => {
    setHoveredHour(null)
    setHoveredDayHour(null)
  }}
  onClick={openCellPackageDialog}
>
~~~

Na implementação real, o onClick completo foi mantido. As mudanças são:

- group habilita group-hover e group-focus-visible;
- z-[2] coloca a superfície acima dos divisores;
- data-hover-action-visible torna o estado testável;
- onFocus e onBlur deixam teclado e mouse com o mesmo feedback.

Path: src/features/appointments/pages/appointments-page.tsx, linhas 917–929.

~~~tsx
<span
  aria-hidden="true"
  data-testid="appointment-cell-hover-action"
  className={cn(
    'pointer-events-none absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#078f58] text-white shadow-[0_6px_14px_rgb(4_92_57_/_28%)] transition-opacity duration-150',
    hoveredDayHour === cellKey
      ? 'opacity-100'
      : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
  )}
>
  <Plus className="size-5" />
</span>
~~~

O span é decorativo, possui aria-hidden e não rouba o clique. O botão circular
fica centralizado e aparece no hover, no foco ou quando o estado React indica a
célula ativa.

### Teste

Path: src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx,
linhas 116–137.

~~~tsx
it('exibe a affordance de hover e foco na célula livre futura', async () => {
  setupPackageApi()
  renderAgenda()

  const cell = await screen.findByTestId('appointment-cell-2026-08-13-13')
  const cellContainer = cell.parentElement as HTMLElement
  const hoverAction = within(cell).getByTestId('appointment-cell-hover-action')

  expect(cell).toHaveAttribute('data-hover-action-visible', 'false')
  expect(hoverAction).toHaveClass('opacity-0')

  fireEvent.mouseEnter(cellContainer)
  expect(cell).toHaveAttribute('data-hover-action-visible', 'true')
  expect(hoverAction).toHaveClass('opacity-100')

  fireEvent.mouseLeave(cellContainer)
  fireEvent.focus(cell)

  expect(cell).toHaveAttribute('data-hover-action-visible', 'true')
  expect(hoverAction).toHaveClass('opacity-100')
})
~~~

O cenário cobre estado inicial, mouse enter, mouse leave e foco de teclado.
Células ocupadas, passadas ou não elegíveis continuam sem o botão.

---

## 8. READMEs atualizados

Path: src/features/appointments/README.md, linhas 19–23.

~~~md
Na matriz semanal, a data selecionada para navegação e a data corrente são
estados visuais distintos: somente a coluna cuja data é hoje recebe o rótulo e
a tarja de Hoje; selecionar uma data diferente mantém apenas o destaque de
navegação. As linhas horizontais da grade atravessam todas as colunas, inclusive
a coluna de hoje e quando ela também está selecionada.
~~~

Path: src/features/appointments/README.md, linhas 91–93.

~~~md
Ao passar o mouse ou focar uma célula elegível, o botão exibe uma affordance
visual circular com +; células ocupadas, passadas ou indisponíveis não exibem
essa ação.
~~~

Path: src/features/packages/README.md, linhas 126–129 e 145–147.

~~~md
O campo `Data inicial` é controlado e exibe `dd/MM/yyyy`, inserindo as barras
durante a digitação e rejeitando datas civis impossíveis. O estado técnico
continua em `yyyy-MM-dd`, que é o valor usado nas validações, na prévia e nos
payloads; a máscara não altera o contrato da API.

As datas exibidas no resumo e na lista da prévia são localizadas para o padrão
pt-BR (dd/MM/yyyy); os valores técnicos enviados e recebidos pelo contrato
continuam em ISO (yyyy-MM-dd).
~~~

Path: src/components/AppSidebar/README.md, linhas 22–24.

~~~md
- para sessões BASIC, o menu oculta Importar pacientes e agendamentos,
  Profissionais, Configurações, Serviços e Financeiro; essa ocultação é apenas
  de apresentação e não substitui a autorização das rotas ou da API;
~~~

---

## 9. Passo a passo

1. Confirmar a branch refactor/ajuste-div-front e a change OpenSpec.
2. Ler proposal, specs, design e tasks.
3. Criar formatPreviewDate e aplicá-lo somente ao texto visível.
4. Substituir o input nativo de data por controle `dd/MM/yyyy`, máscara e
   conversão para ISO no estado técnico.
5. Separar isToday de isSelected no cabeçalho e no corpo da matriz.
6. Colocar a grade em camada única com z-[1] e pointer-events-none.
7. Criar NavigationRole e marcar os cinco grupos com roles ADMIN.
8. Preservar o botão da célula e adicionar Plus, hover, foco e z-[2].
9. Adicionar testes de datas, navegação, grade, BASIC, affordance e entrada
   controlada da data.
10. Atualizar os READMEs e os artefatos OpenSpec.
11. Executar testes, build, validação strict e git diff check.

---

## 10. Verificações

Testes direcionados:

~~~text
package-appointment-dialog.integration.test.tsx: 21 passed
app-sidebar.test.tsx: 9 passed
agenda-cell-entry.integration.test.tsx: 8 passed
~~~

O teste específico do diálogo de pacote passou 21/21, incluindo os cenários do
campo controlado. As verificações anteriores da agenda registraram 35 testes
aprovados e 5 falhas preexistentes; essas falhas antigas procuram
/novo agendamento/i, enquanto a interface atual apresenta Agendamento de
Pacotes.

Build:

~~~bash
npm run build
~~~

Resultado: aprovado. O único aviso foi o já existente sobre chunks maiores que
500 kB após minificação.

Lint:

~~~bash
npm run lint
~~~

O lint global continua com 18 erros preexistentes em
.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs. O arquivo
está fora do escopo e não foi alterado.

OpenSpec:

~~~bash
openspec validate corrigir-formatacao-agenda-e-menu-basic --strict
~~~

Resultado: Change corrigir-formatacao-agenda-e-menu-basic is valid.

Diff:

~~~bash
git diff --check
~~~

Resultado: aprovado, sem erros de whitespace.

---

## 11. Validação manual

### Prévia

1. Abrir Agendamento de Pacotes.
2. Selecionar unidade, paciente, pacote e horário.
3. Gerar a prévia.
4. Confirmar datas em dd/MM/yyyy.
5. Confirmar request com startDate em yyyy-MM-dd.

### Campo Data inicial

1. Abrir `Agendamento de Pacotes` com uma data inicial preenchida.
2. Confirmar que o campo exibe `dd/MM/yyyy`, por exemplo `29/12/2026`.
3. Digitar somente números e verificar a inserção automática das barras.
4. Informar `31/02/2026` e confirmar a mensagem de data inválida.
5. Confirmar que `Gerar prévia` fica desabilitado enquanto a data é inválida.
6. Informar `18/12/2026`, gerar a prévia e confirmar que o request usa
   `startDate: "2026-12-18"`.

### Hoje e grade

1. Abrir a semana atual.
2. Confirmar Hoje somente na coluna atual.
3. Selecionar outra data e verificar que a tarja não muda.
4. Navegar para a semana anterior e verificar ausência de Hoje.
5. Conferir linhas horizontais na coluna atual e nas demais.

### Célula

1. Encontrar uma célula livre e futura.
2. Passar o mouse e confirmar o botão circular verde com +.
3. Usar Tab e confirmar o mesmo botão no foco.
4. Pressionar Enter e abrir o modal.
5. Confirmar ausência do botão em célula ocupada ou passada.

### BASIC

1. Entrar com uma sessão BASIC.
2. Confirmar a ausência de Importar pacientes e agendamentos, Profissionais,
   Configurações, Serviços, Serviços oferecidos, Pacotes e Financeiro.
3. Repetir no menu compacto.

---

## 12. Rollback

Para reverter somente o hover, remover data-hover-action-visible, onFocus,
onBlur, o span appointment-cell-hover-action, as classes group e z-[2], o teste,
o texto do README e as tarefas complementares da change.

Para reverter somente o campo controlado, restaurar o `input type="date"`,
remover `startDateInput`, `maskDateInput`, `parseDateInput` e os testes de
máscara/validação, mantendo `startDate` e os payloads ISO.

Para reverter toda a change, remover também o formatter de datas, o controle
`startDateInput`/`parseDateInput`, os estados de hoje e seleção, a camada
identificada da grade, os papéis da sidebar, os testes e os textos de
documentação.

Não há migrations ou dados persistidos para reverter.

---

## 13. Conclusão

A branch refactor/ajuste-div-front contém a implementação da change
corrigir-formatacao-agenda-e-menu-basic.

O resultado final exibe o campo e as datas da prévia em pt-BR, mantém ISO nos
contratos, distingue Hoje de seleção, mantém a grade em todas as colunas,
oculta menus administrativos para BASIC e exibe o botão circular de + no hover
e no foco da célula livre.

Os testes e READMEs foram atualizados. O build e a validação OpenSpec strict
passaram. As falhas de testes e lint registradas são preexistentes e permanecem
separadas do escopo funcional desta implementação.

