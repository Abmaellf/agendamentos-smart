# Implementação da change 'refinar-agendamento-pacotes-e-legenda'

## 1. Identificação do documento

| Campo | Valor |
| --- | --- |
| Repositório | agendamento-smart-web/agendamentos-smart |
| Camada | Front-end React/TypeScript |
| Change | refinar-agendamento-pacotes-e-legenda |
| Documento | Registro técnico de implementação |
| Data do registro | 30/11/2026 |
| Referências visuais | GPT-Agendamento_de_Pacotes_com_Horário_Aberto.png e ADICIONAR_STATUS_EM_AGENDAMENTO_DIMINUIR_FIXAR.jpg |

Este documento descreve como a experiência foi implementada, incluindo os
ajustes solicitados depois da primeira definição: a legenda/rodapé fixo durante
a rolagem até 20:00, o seletor de pacote somente com horas inteiras e o recuo
visual dos cartões para preservar a borda das células da agenda em horários
exatos e intermediários, como 07:10.

O documento foi escrito a partir dos artefatos OpenSpec, do diff da change, dos
arquivos atuais e dos testes executados. Ele separa comportamento visual de
contrato de domínio: o front-end orienta a operação, mas a API continua sendo
a autoridade para autorização, unidade, conflito, duração, persistência e
validação definitiva.

## 2. Limite de escopo

### Incluído nesta change

- Separação visual entre Agendar e Agendamento de Pacotes no topbar.
- Redesign do diálogo de contratação por pacote conforme a referência visual:
  cabeçalho orientativo, campos agrupados, seletores pesquisáveis, dias
  efetivos, prévia e confirmação.
- Seletor de horário controlado com somente 07:00, 08:00, ..., 20:00.
- Invalidação da prévia quando unidade, paciente, pacote, data, horário,
  profissional ou dias efetivos forem alterados.
- Tarja compacta com os quatro grupos de legenda da referência:
  Aguardando atendimento, Atendida, Cancelado e Falta.
- Tarja afixada no rodapé visível da área de conteúdo, com compensação para a
  sidebar e espaço reservado no final da matriz.
- Recuo visual interno dos cartões da agenda nos quatro lados.
- Preservação dos minutos reais dos agendamentos, inclusive 07:10, 07:30 e
  08:45; o recuo não arredonda o horário.
- Testes de interação, contratos observáveis do DOM, lint, build e validação
  estrita da change.

### Não incluído nesta change

O ciclo de status do atendimento solicitado posteriormente — botão Iniciar
atendimento, status Em atendimento, transição automática para Atendida após 55
minutos e monitoramento no back-end — pertence à change separada
iniciar-atendimento-e-finalizacao-automatica. Ele foi mantido fora deste
registro para não misturar duas especificações.

Este documento não atribui à refinar-agendamento-pacotes-e-legenda nenhum status
novo, endpoint de status, migration, scheduler, regra de transição ou alteração
de autorização. Se o arquivo atual apresentar uma quinta entrada Em atendimento
na legenda, ela veio da change posterior e não faz parte do delta documentado
aqui.

## 3. Resultado funcional antes e depois

| Área | Antes da change | Depois da change |
| --- | --- | --- |
| Entrada do pacote | Botão de outline junto às ações, com pouca diferenciação visual. | Ação Agendamento de Pacotes destacada, separada de Agendar e acessível também em viewport compacta. |
| Diálogo | Formulário vertical com select nativo e input livre de horário. | Cabeçalho com ícone e orientação, grade responsiva, SearchableSelect, seção de dias, prévia e rodapé de ação principal. |
| Dependências | A lógica existia, mas a apresentação não deixava claro que paciente e pacote dependiam da unidade. | Unidade é o primeiro contexto; paciente e pacote ficam desabilitados até existir unidade válida; a troca de unidade limpa seleções dependentes. |
| Horário do pacote | input type=time aceitava valores fracionados, inclusive 07:10 ou 07:30. | Popover com 14 opções controladas, de 07:00 até 20:00, somente em hora cheia. |
| Prévia | Ação disponível no fluxo vertical, com menor hierarquia visual. | Gerar prévia ocupa a largura do diálogo, é destacada e permanece desabilitada enquanto o formulário estiver incompleto. |
| Legenda | Depois da matriz, com padding maior, podia sair da área visível durante a rolagem. | Tarja compacta, opaca, fixa no rodapé visível, com sombra e espaço reservado para o fim da matriz. |
| Sidebar | A legenda não conhecia a largura da navegação lateral. | AppLayout publica --app-sidebar-width; em telas amplas a tarja começa depois da sidebar. |
| Cartões | O cartão podia ocupar a borda da célula de hora e esconder a linha da régua. | Recuo de 4px no topo, base, esquerda e direita, preservando as bordas das horas. |
| Horários intermediários | A apresentação visual podia dar a impressão de arredondamento ou colisão com a linha da hora. | O posicionamento continua baseado no minuto real; somente a caixa visual é recuada. |
| API e dados | Contrato de prévia/confirmação já existente. | O mesmo contrato, payload, fingerprint e Idempotency-Key; nenhum endpoint ou dado novo. |

## 4. Artefatos OpenSpec usados como fonte

Antes de alterar a implementação, foram conferidos:

- openspec/changes/refinar-agendamento-pacotes-e-legenda/proposal.md —
  motivação, escopo e impactos.
- openspec/changes/refinar-agendamento-pacotes-e-legenda/design.md —
  decisões de composição responsiva, horário controlado, tarja fixa e recuo
  dos cartões.
- openspec/changes/refinar-agendamento-pacotes-e-legenda/specs/package-appointment-experience/spec.md —
  requisitos do diálogo, dependências, prévia, confirmação e horários inteiros.
- openspec/changes/refinar-agendamento-pacotes-e-legenda/specs/weekly-appointments/spec.md —
  requisitos da legenda, rolagem, viewport estreita e borda da célula.
- openspec/changes/refinar-agendamento-pacotes-e-legenda/tasks.md —
  tarefas executadas e a pendência de inspeção visual manual, bloqueada pela
  ausência de navegador na sessão local.

A change foi validada com:

~~~bash
openspec validate refinar-agendamento-pacotes-e-legenda --strict
~~~

Resultado observado: Change 'refinar-agendamento-pacotes-e-legenda' is valid.

## 5. Implementação passo a passo — front-end

### 5.1 Preservação do contrato de pacote

O primeiro passo foi manter a integração existente e alterar somente a camada
de apresentação. O adaptador continua definindo uma entrada única para prévia
e confirmação:

~~~ts
// src/features/packages/api/package-appointments.ts
export interface PackageAppointmentInput {
  packageId: string
  patientId: string
  unitId: string
  startDate: string
  time: string
  professionalId?: string | null
  effectiveWeekDays: PackageWeekDay[]
}

previewPackageAppointment: builder.mutation<
  PackageAppointmentPreview,
  PackageAppointmentInput
>({
  query: (data) => ({
    url: '/api/package-appointments/preview',
    method: 'POST',
    data,
  }),
})

confirmPackageAppointment: builder.mutation<
  PackageAppointmentConfirmation,
  { data: PackageAppointmentInput; fingerprint?: string }
>({
  query: ({ data, fingerprint }) => ({
    url: '/api/package-appointments/confirm',
    method: 'POST',
    data,
    headers: {
      'Idempotency-Key': crypto.randomUUID(),
      ...(fingerprint ? { 'X-Preview-Fingerprint': fingerprint } : {}),
    },
  }),
  invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
})
~~~

Como era e como ficou:

- A forma do payload não foi duplicada nem alterada.
- unitId continua sendo enviado na prévia e na confirmação.
- time continua sendo uma string do contrato; a diferença é que a interface
  passou a oferecer apenas valores inteiros.
- A confirmação continua usando fingerprint e chave de idempotência.
- A prévia continua não reservante; a confirmação só ocorre depois de uma
  prévia atual.

Essa separação evita que a referência visual crie uma segunda regra de domínio
ou faça o navegador assumir o papel da API.

### 5.2 Separação das entradas no AppTopbar

#### Código anterior

Antes, a área de ações ficava escondida em viewport menor por meio de
hidden sm:flex:

~~~tsx
{session ? (
  <div className="hidden items-center gap-2 sm:flex">
    <CreateAppointmentDialog
      session={session}
      defaultDate={dateValue}
      triggerLabel="Agendar"
      triggerAriaLabel="Novo agendamento"
    />
    <PackageAppointmentDialog session={session} defaultDate={dateValue} />
  </div>
) : null}
~~~

O problema não era a existência do fluxo manual, e sim a perda de acesso e a
baixa distinção entre os dois caminhos em telas compactas.

#### Código atualizado pela change

~~~tsx
{session ? (
  <div className="flex min-w-0 flex-wrap items-center gap-2 max-[720px]:order-2 max-[720px]:w-full max-[720px]:justify-start">
    <CreateAppointmentDialog
      session={session}
      defaultDate={dateValue}
      triggerLabel="Agendar"
      triggerAriaLabel="Novo agendamento"
    />
    <PackageAppointmentDialog
      session={session}
      defaultDate={dateValue}
      className="max-[720px]:min-w-0 max-[720px]:flex-1 max-[720px]:px-3 max-[720px]:text-xs"
    />
  </div>
) : null}
~~~

Detalhes da decisão:

1. Agendar continua abrindo o fluxo manual existente.
2. Agendamento de Pacotes continua abrindo um diálogo próprio, sem navegação
   para uma rota diferente.
3. flex-wrap, min-w-0 e as regras max-[720px] permitem que os dois controles
   se reorganizem sem exigir uma largura fixa.
4. O aria-label do diálogo continua identificando o fluxo por pacote.
5. A mudança é visual e responsiva; não altera sessão, permissão ou consulta.

### 5.3 Variável de largura da sidebar no AppLayout

#### Código anterior

~~~tsx
<div className="min-w-0 flex-1">
  <AppTopbar ... />
  <main>...</main>
</div>
~~~

Sem uma variável de layout, um elemento position: fixed com left: 0 ocuparia
também a área da sidebar em telas amplas.

#### Código atualizado

~~~tsx
import { useEffect, useRef, useState, type CSSProperties } from 'react'

<div
  className="min-w-0 flex-1"
  data-testid="app-content-shell"
  style={
    {
      '--app-sidebar-width': isSidebarCollapsed ? '4.5rem' : '18rem',
    } as CSSProperties
  }
>
  <AppTopbar ... />
  <main>...</main>
</div>
~~~

O valor representa as duas situações da navegação desktop:

- sidebar recolhida: 4.5rem;
- sidebar expandida: 18rem.

A legenda usa essa variável somente acima do breakpoint de viewport ampla. Em
viewport compacta, a sidebar vira painel sobreposto e a legenda ocupa toda a
largura disponível.

### 5.4 Redesign do PackageAppointmentDialog

Arquivo principal:
[src/features/packages/components/package-appointment-dialog.tsx](../src/features/packages/components/package-appointment-dialog.tsx).

#### Estrutura anterior

O diálogo usava uma sequência vertical de elementos nativos:

~~~tsx
<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
  <DialogHeader>...</DialogHeader>

  <div className="grid gap-3">
    <label>
      Unidade
      <select aria-label="Unidade" ...>...</select>
    </label>

    <label>
      Paciente
      <select aria-label="Paciente" ...>...</select>
    </label>

    <label>
      Pacote
      <select aria-label="Pacote" ...>...</select>
    </label>

    <label>
      Data inicial
      <input aria-label="Data inicial" type="date" ... />
    </label>

    <label>
      Horário
      <input aria-label="Horário" type="time" ... />
    </label>

    <label>
      Profissional (opcional)
      <select aria-label="Profissional (opcional)" ...>...</select>
    </label>

    <fieldset>...</fieldset>
    <Button>Gerar prévia</Button>
  </div>
</DialogContent>
~~~

Isso mantinha o fluxo funcional, mas não reproduzia a hierarquia da referência:
unidade como contexto, campos dependentes lado a lado, seleção de horário
destacada, dias efetivos separados e ação principal no rodapé.

#### Imports e componentes novos

~~~tsx
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
} from 'lucide-react'
import { FormField } from '@/components/form-field'
import { SearchableSelect } from '@/components/searchable-select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
~~~

Esses componentes têm responsabilidades diferentes:

- FormField associa rótulo, controle e estados acessíveis.
- SearchableSelect substitui os select nativos sem fazer chamadas por tecla;
  recebe o catálogo já carregado e filtra localmente.
- Popover fornece a superfície de seleção do horário.
- DialogFooter reserva uma área visual consistente para Gerar prévia.
- Os ícones ajudam a reproduzir a hierarquia visual da referência sem carregar
  regras de negócio.

#### Estado e dependências preservados

O estado do domínio permaneceu no diálogo:

~~~tsx
const [unitId, setUnitId] = useState('')
const [patientId, setPatientId] = useState('')
const [packageId, setPackageId] = useState('')
const [startDate, setStartDate] = useState(defaultDate ?? '')
const [time, setTime] = useState('')
const [professionalId, setProfessionalId] = useState('')
const [effectiveWeekDays, setEffectiveWeekDays] = useState<PackageWeekDay[]>(
  [],
)

const patientsQuery = useGetAppointmentPatientsQuery(effectiveUnitId, {
  skip: !open || !effectiveUnitId,
})
const packagesQuery = useGetServicePackagesQuery(
  { active: true, unitId: effectiveUnitId || undefined, page: 0, size: 100 },
  { skip: !open || !effectiveUnitId },
)
const professionalsQuery = useGetProfessionalsQuery(
  selectedPackage?.serviceId ?? '',
  { skip: !open || !selectedPackage },
)
~~~

A sequência de dependência é:

1. Ao abrir, as consultas só executam quando o diálogo está aberto.
2. A unidade efetiva é escolhida pelo ADMIN ou derivada de
   session.activeUnitId para BASIC.
3. Pacientes e pacotes só consultam depois de existir unidade.
4. O pacote selecionado define o serviço usado para consultar profissionais.
5. O pacote pré-preenche effectiveWeekDays, que ainda pode ser ajustado só
   para aquela contratação.
6. A troca de unidade limpa paciente, pacote, profissional, dias e prévia.
7. A troca de paciente, pacote, data, horário, profissional ou dia efetivo
   chama resetPreview().

O código atualizado para a limpeza de dependências inclui o profissional, que
não estava sendo resetado na versão anterior:

~~~tsx
function changeUnit(nextUnitId: string) {
  setUnitId(nextUnitId)
  setPatientId('')
  setPackageId('')
  setProfessionalId('')
  setEffectiveWeekDays([])
  resetPreview()
}

function choosePackage(nextPackageId: string) {
  const item = availablePackages.find((value) => value.id === nextPackageId)
  setPackageId(nextPackageId)
  setProfessionalId('')
  setEffectiveWeekDays(item?.weekDays ?? [])
  resetPreview()
}
~~~

#### Mapeamento dos catálogos para controles visuais

Antes, o JSX consumia diretamente objetos da API (unit.name, item.name).
Agora, o componente cria opções com id e label, deixando a renderização
independente do formato do catálogo:

~~~tsx
const unitOptions = useMemo(
  () =>
    unitsQuery.data?.map((unit) => ({ id: unit.id, label: unit.name })) ?? [],
  [unitsQuery.data],
)

const patientOptions = useMemo(
  () =>
    patientsQuery.data?.map((patient) => ({
      id: patient.id,
      label: patient.name,
    })) ?? [],
  [patientsQuery.data],
)

const packageOptions = useMemo(
  () =>
    availablePackages.map((item) => ({
      id: item.id,
      label: item.name + ' — ' + item.totalSessions + ' sessões',
    })),
  [availablePackages],
)

const professionalOptions = useMemo(
  () => [
    { id: '', label: 'Sem profissional' },
    ...(professionalsQuery.data?.map((professional) => ({
      id: professional.id,
      label: professional.name,
    })) ?? []),
  ],
  [professionalsQuery.data],
)
~~~

Com isso, os controles conseguem informar carregamento, vazio, erro,
placeholder e busca sem alterar os hooks ou os endpoints.

#### Layout atualizado do formulário

O conteúdo passou a usar duas colunas a partir do breakpoint sm, mantendo a
unidade em linha própria e o profissional ocupando a largura completa:

~~~tsx
<DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-3xl">
  <div className="px-6 pt-6 pb-5 pr-14">
    <DialogHeader className="flex-row items-start gap-3 space-y-0 text-left">
      <div
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#078f58] text-white"
      >
        <CalendarDays className="size-6" />
      </div>
      <div className="min-w-0">
        <DialogTitle>Agendamento de Pacotes</DialogTitle>
        <DialogDescription>
          Este fluxo usa os mesmos dados de horário do agendamento manual.
          Os dias podem ser ajustados apenas para esta contratação.
        </DialogDescription>
      </div>
    </DialogHeader>
  </div>

  <div
    data-testid="package-appointment-form"
    className="grid gap-5 border-t border-[#e4ece8] px-6 py-5"
  >
    <div className="grid gap-4 sm:grid-cols-2">
      {/* Unidade com sm:col-span-2 */}
      {/* Paciente e Pacote */}
      {/* Data inicial e Horário */}
      {/* Profissional com sm:col-span-2 */}
    </div>
    {/* mensagens de catálogo */}
    {/* fieldset de Dias efetivos */}
    {/* prévia atual */}
  </div>

  <DialogFooter className="border-t border-[#e4ece8] px-6 py-5 sm:flex-col sm:justify-stretch">
    <Button
      type="button"
      data-testid="generate-package-preview"
      className="h-11 w-full rounded-xl bg-[#078f58] text-white"
      disabled={previewDisabled}
      onClick={() => void simulate()}
    >
      <CalendarDays aria-hidden="true" className="size-5" />
      {previewState.isLoading ? 'Gerando...' : 'Gerar prévia'}
    </Button>
  </DialogFooter>
</DialogContent>
~~~

Em telas estreitas, a mesma grade cai para uma coluna. Não foram criadas duas
implementações do formulário; apenas a composição CSS muda.

#### Regras da prévia e confirmação

O botão primário é calculado a partir dos dados necessários e dos estados das
consultas:

~~~tsx
const previewDisabled =
  !hasUnit ||
  !patientId ||
  !packageId ||
  !startDate ||
  !time ||
  effectiveWeekDays.length === 0 ||
  isLoading ||
  catalogsError ||
  previewState.isLoading
~~~

O envio continua com o mesmo payload:

~~~tsx
await preview({
  packageId,
  patientId,
  unitId: effectiveUnitId,
  startDate,
  time,
  professionalId: professionalId || null,
  effectiveWeekDays,
}).unwrap()
~~~

A confirmação só é permitida quando a prévia continua correspondendo aos
campos atuais:

~~~tsx
const previewIsCurrent =
  Boolean(previewState.data) &&
  previewState.data?.unitId === effectiveUnitId &&
  previewState.data?.patientId === patientId &&
  previewState.data?.packageId === packageId

if (!previewIsCurrent || !previewState.data) return

await confirm({
  data: {
    packageId,
    patientId,
    unitId: effectiveUnitId,
    startDate,
    time,
    professionalId: professionalId || null,
    effectiveWeekDays,
  },
  fingerprint: previewState.data.fingerprint,
}).unwrap()
~~~

Na prática, qualquer alteração relevante remove a seção package-preview,
impedindo que a pessoa confirme uma programação calculada para valores antigos.
Erros de catálogo, prévia e confirmação permanecem recuperáveis e exibem
toast ou mensagem no diálogo sem simular sucesso.

### 5.5 Restrição de horários inteiros no agendamento por pacote

#### Código anterior

O horário era editado livremente pelo navegador:

~~~tsx
<label>
  Horário
  <input
    aria-label="Horário"
    className={controlClassName}
    type="time"
    value={time}
    onChange={(event) => {
      setTime(event.target.value)
      resetPreview()
    }}
  />
</label>
~~~

Como não havia step nem lista controlada, valores como 07:10, 07:30 e 08:30
podiam ser digitados ou escolhidos pelo navegador.

#### Código atualizado

A lista é determinística e local:

~~~tsx
const timeOptions = Array.from({ length: 14 }, (_, index) =>
  String(7 + index).padStart(2, '0') + ':00',
)
~~~

O intervalo produzido é:

~~~text
07:00, 08:00, 09:00, 10:00, 11:00, 12:00, 13:00,
14:00, 15:00, 16:00, 17:00, 18:00, 19:00, 20:00
~~~

O controle visual completo é um combobox com popover:

~~~tsx
const PackageTimePicker = forwardRef<HTMLButtonElement, PackageTimePickerProps>(
  function PackageTimePicker({ value, onValueChange, disabled = false, id }, ref) {
    const [open, setOpen] = useState(false)

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls="package-time-options"
            aria-haspopup="listbox"
            disabled={disabled}
            className={cn(
              controlClassName,
              'flex items-center justify-between text-left',
            )}
          >
            <span>{value || 'Selecione o horário'}</span>
            <span className="flex items-center gap-2 text-[#087f52]">
              <Clock3 aria-hidden="true" className="size-5" />
              <ChevronDown aria-hidden="true" className="size-4" />
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent ...>
          <p>Somente horas inteiras</p>
          <div
            id="package-time-options"
            data-testid="package-time-options"
            role="listbox"
            aria-label="Horários disponíveis"
          >
            {timeOptions.map((option) => (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={option === value}
                data-time={option}
                onClick={() => {
                  onValueChange(option)
                  setOpen(false)
                }}
              >
                {option === value ? <Check aria-hidden="true" /> : null}
                {option}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    )
  },
)
~~~

Explicação da regra:

- length: 14 e início 7 produzem exatamente as 14 horas de 07:00 a 20:00,
  inclusive.
- Não há 07:30, 08:30 ou qualquer outro intervalo fracionado no DOM.
- A opção atual recebe aria-selected e destaque visual.
- Ao escolher uma opção, o popover fecha, o campo mostra o novo valor e o
  diálogo executa resetPreview().
- A lista não consulta catálogo remoto e não cria endpoint novo.
- A API continua validando o LocalTime recebido; o front apenas reduz as
  opções oferecidas neste fluxo.

### 5.6 Tarja compacta e fixa da legenda

#### Código anterior

A legenda era um bloco normal no final da seção, portanto acompanhava o fluxo
da matriz e podia ficar fora da viewport:

~~~tsx
<aside
  aria-label="Legenda dos estados da agenda"
  data-testid="appointments-legend"
  className="border-t border-[#dfe9ef] bg-white px-6 py-5"
>
  <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {legendItems.map((item) => (
      <li key={item.label} className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'size-11 shrink-0 rounded-lg shadow-inner',
            item.colorClassName,
          )}
        />
        <span className="min-w-0">
          <strong className="block text-sm font-bold text-[#20382d]">
            {item.label}
          </strong>
          <span className="block text-sm text-[#718196]">
            {item.description}
          </span>
        </span>
      </li>
    ))}
  </ul>
</aside>
~~~

#### Código atualizado pela change

Os quatro itens de legendItems permanecem os mesmos:

~~~tsx
const legendItems = [
  {
    label: 'Aguardando atendimento',
    description: 'Paciente agendado',
    colorClassName: 'bg-appointment-yellow',
  },
  {
    label: 'Atendida',
    description: 'Atendimento realizado',
    colorClassName: 'bg-appointment-green',
  },
  {
    label: 'Cancelado',
    description: 'Agendamento cancelado',
    colorClassName: 'bg-appointment-graphite',
  },
  {
    label: 'Falta',
    description: 'Paciente não compareceu',
    colorClassName: 'bg-appointment-red',
  },
] as const
~~~

A estrutura de apresentação passou a ser:

~~~tsx
<aside
  aria-label="Legenda dos estados da agenda"
  data-testid="appointments-legend"
  data-legend-position="fixed"
  data-legend-density="compact"
  data-legend-reserved-space="true"
  className="fixed right-0 bottom-0 left-0 z-40 min-w-0 border-t border-[#dfe9ef] bg-white/95 px-4 py-3 shadow-[0_-6px_14px_rgb(40_72_91_/_10%)] backdrop-blur min-[981px]:left-[var(--app-sidebar-width)]"
>
  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {legendItems.map((item) => (
      <li key={item.label} className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            'size-8 shrink-0 rounded-md shadow-inner',
            item.colorClassName,
          )}
        />
        <span className="min-w-0">
          <strong className="block text-xs font-bold leading-tight text-[#20382d]">
            {item.label}
          </strong>
          <span className="block text-xs leading-tight text-[#718196]">
            {item.description}
          </span>
        </span>
      </li>
    ))}
  </ul>
</aside>
~~~

O significado das classes é importante:

- fixed bottom-0: a tarja permanece no rodapé visível enquanto a pessoa rola
  para a faixa final, incluindo 20:00.
- right-0 left-0: ocupa a largura da área disponível.
- min-[981px]:left-[var(--app-sidebar-width)]: não cobre a sidebar em
  viewport ampla.
- bg-white/95 e backdrop-blur: preservam contraste sobre a matriz.
- z-40: mantém a legenda à frente da agenda, mas dentro da hierarquia da
  aplicação.
- size-8, px-4 py-3, gap-3 e textos text-xs: reduzem a proporção da tarja em
  relação ao bloco anterior.
- sm:grid-cols-2 e lg:grid-cols-4: permitem refluimento controlado sem cortar
  rótulos em telas estreitas.
- aria-label e textos explícitos evitam que a legenda dependa apenas da cor.

#### Espaço reservado para não cobrir o horário 20:00

O wrapper rolável da matriz passou de:

~~~tsx
<div data-testid="weekly-appointments-scroll" className="overflow-x-auto">
~~~

para:

~~~tsx
<div
  data-testid="weekly-appointments-scroll"
  className="overflow-x-auto pb-20 max-[639px]:pb-56 sm:pb-32 lg:pb-20"
>
~~~

Esse padding inferior não muda a altura temporal da grade. Ele cria uma área de
respiro no final do conteúdo para que o último cartão e a régua possam ser
rolados acima da tarja fixa. O valor é maior em tela muito estreita porque os
itens da legenda podem ocupar mais de uma linha.

A matriz continua com min-w-[70rem] e overflow-x-auto, portanto a rolagem
horizontal da agenda não arrasta a tarja para baixo nem cria uma segunda camada
de estados.

### 5.7 Recuo dos cartões e preservação de horários quebrados

#### Código anterior

O cartão usava a posição temporal e a altura calculadas sem recuo vertical:

~~~tsx
style={{
  top: positioned.visualTopPx + 'px',
  height: positioned.visualHeightPx + 'px',
  left: 'calc(' + positioned.visualColumn *
    (100 / Math.max(positioned.visualColumnCount, 1)) +
    '% + 0.25rem)',
  width: 'calc(' + 100 / Math.max(positioned.visualColumnCount, 1) +
    '% - 0.5rem)',
}}
~~~

O left e o width já criavam uma folga horizontal pequena, mas o top e a
height permitiam que a borda do cartão encostasse na linha da hora. Em uma
matriz com cards adjacentes, isso ocultava a leitura da borda da célula.

#### Código atualizado

Foi criado um único valor visual para que as quatro direções usem a mesma regra:

~~~tsx
const APPOINTMENT_CARD_INSET_PX = 4
~~~

O cartão agora recebe:

~~~tsx
<article
  data-card-inset-px={APPOINTMENT_CARD_INSET_PX}
  ...
  style={{
    top:
      positioned.visualTopPx + APPOINTMENT_CARD_INSET_PX + 'px',
    height:
      Math.max(
        positioned.visualHeightPx - APPOINTMENT_CARD_INSET_PX * 2,
        1,
      ) + 'px',
    left:
      'calc(' +
      positioned.visualColumn *
        (100 / Math.max(positioned.visualColumnCount, 1)) +
      '% + ' +
      APPOINTMENT_CARD_INSET_PX +
      'px)',
    width:
      'calc(' +
      100 / Math.max(positioned.visualColumnCount, 1) +
      '% - ' +
      APPOINTMENT_CARD_INSET_PX * 2 +
      'px)',
  }}
>
~~~

#### Por que isso resolve 07:10 sem alterar o agendamento

O modelo da agenda continua calculando topMinutes, heightMinutes e visualTopPx
a partir dos minutos reais. A implementação do recuo não toca em startsAt,
localTime, topMinutes nem no payload.

Exemplos:

- início 07:00: o cartão começa quatro pixels abaixo da borda superior da
  célula de 07:00;
- início 07:10: o data-top-minutes continua 10, e a posição temporal continua
  sendo dez minutos depois do início da grade; somam-se apenas os quatro pixels
  de separação visual;
- início 07:30: continua representando trinta minutos, sem ser convertido para
  07:00 ou 08:00;
- início 08:45: continua em quarenta e cinco minutos da hora 08:00, com o mesmo
  recuo visual;
- cartão muito curto: Math.max(..., 1) evita altura negativa ou zero depois da
  subtração dos dois recuos.

O atributo data-card-inset-px="4" torna a regra observável nos testes e ajuda
uma inspeção futura a identificar qual versão visual está sendo renderizada.

### 5.8 Acessibilidade e estados de erro

O redesign não depende apenas da aparência da imagem:

- diálogo continua nomeado por DialogTitle e descrito por DialogDescription;
- campos usam rótulos semânticos (Unidade, Paciente, Pacote, Data inicial,
  Horário, Profissional opcional e Dias efetivos);
- seletor de horário usa role="combobox", role="listbox", role="option" e
  aria-selected;
- mensagens de catálogo usam role="alert" e carregamento usa role="status";
- cartões da agenda continuam com role="button", tabIndex={0}, ativação por
  Enter/Espaço e aria-label com paciente, serviço, horário e estado;
- legenda mantém rótulo e descrição textual junto da cor;
- a tarja usa fundo opaco para garantir legibilidade sobre cards coloridos;
- estados de erro não removem valores válidos do formulário nem apresentam
  confirmação como concluída.

## 6. Arquivos alterados e responsabilidade

| Arquivo | Responsabilidade na change |
| --- | --- |
| [src/features/packages/components/package-appointment-dialog.tsx](../src/features/packages/components/package-appointment-dialog.tsx) | Redesign do diálogo, catálogos dependentes, seletor de horário inteiro, prévia e confirmação. |
| [src/components/AppTopbar/index.tsx](../src/components/AppTopbar/index.tsx) | Mantém Agendar e Agendamento de Pacotes distintos e utilizáveis em telas compactas. |
| [src/_layout/app.tsx](../src/_layout/app.tsx) | Expõe --app-sidebar-width para a tarja fixa respeitar a navegação. |
| [src/features/appointments/pages/appointments-page.tsx](../src/features/appointments/pages/appointments-page.tsx) | Renderiza legenda fixa, reserva espaço e aplica inset nos cartões. |
| [src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx](../src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx) | Cobre formulário, seleção de horário, invalidação da prévia e contrato de confirmação. |
| [src/components/__tests__/app-topbar.test.tsx](../src/components/__tests__/app-topbar.test.tsx) | Verifica acesso às duas ações em viewport compacta. |
| [src/features/appointments/__tests__/appointments-page.integration.test.tsx](../src/features/appointments/__tests__/appointments-page.integration.test.tsx) | Verifica tarja, padding, inset e horário intermediário. |
| [src/features/packages/README.md](../src/features/packages/README.md) | Documenta limites do fluxo, horários inteiros e autoridade da API. |
| [src/features/appointments/README.md](../src/features/appointments/README.md) | Documenta a composição da agenda, a tarja fixa e o recuo dos cards. |

## 7. Testes adicionados ou ajustados

### 7.1 Diálogo de pacote

O arquivo de integração passou a cobrir:

1. abertura do formulário orientado e presença de Dias efetivos;
2. ação Gerar prévia em largura completa e desabilitada inicialmente;
3. seleção por combobox em vez de depender de HTMLSelectElement;
4. reset de paciente e pacote ao trocar a unidade;
5. envio de unitId tanto na prévia quanto na confirmação;
6. presença de Idempotency-Key e X-Preview-Fingerprint;
7. destaque do horário atual;
8. remoção da prévia quando o horário muda;
9. exatamente 14 opções de horário;
10. presença de 07:00 e 20:00;
11. ausência de 07:30 e 08:30;
12. bloqueio quando o catálogo de pacientes está vazio.

### 7.2 Topbar

O teste de viewport compacta confirma que os dois controles continuam visíveis:

~~~tsx
expect(
  await screen.findByRole('button', { name: /novo agendamento/i }),
).toBeVisible()
expect(
  await screen.findByRole('button', { name: /agendamento de pacotes/i }),
).toBeVisible()
~~~

### 7.3 Agenda semanal

Os testes verificam:

- data-card-inset-px="4";
- redução da altura visual mantendo o tamanho temporal;
- posição do card intermediário com data-top-minutes="10";
- card intermediário dentro da altura da célula de hora;
- quatro grupos textuais da legenda;
- data-legend-position="fixed";
- data-legend-density="compact";
- data-legend-reserved-space="true";
- classes fixed, bottom-0, bg-white/95 e offset da sidebar;
- padding responsivo pb-20, sm:pb-32 e max-[639px]:pb-56.

O teste também confirma que a matriz continua com overflow-x-auto e largura
mínima suficiente para cinco dias.

## 8. Verificações executadas

| Verificação | Resultado |
| --- | --- |
| openspec validate refinar-agendamento-pacotes-e-legenda --strict | Aprovado. |
| Testes direcionados de pacote, topbar e agenda | 3 arquivos aprovados, 45 testes aprovados. |
| npm run lint | Aprovado no ciclo de implementação. |
| npm run build | Aprovado no ciclo de implementação; permanece apenas o aviso conhecido de chunk grande do Vite. |
| Suíte front-end serializada | 33 arquivos e 215 testes aprovados no ciclo completo. |
| git diff --check | Aprovado no registro deste documento. |
| Inspeção visual manual em navegador | Pendente: a sessão CUA não disponibilizou navegador (No browser is available). |

A ausência de navegador impediu conferir presencialmente quatro combinações:

1. diálogo amplo com o seletor de horário aberto;
2. diálogo em largura estreita;
3. agenda rolada horizontal e verticalmente;
4. último cartão e régua em 20:00 acima da tarja fixa.

Os contratos de DOM, classes, atributos, foco lógico, lint e build foram
verificados. A inspeção visual real deve ser repetida quando houver navegador
local disponível; isso não deve ser confundido com falha de teste de código.

## 9. Como reproduzir a validação

Na raiz do front-end:

~~~bash
npm install
npm run lint
npm run build

npm run test -- \
  src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx \
  src/components/__tests__/app-topbar.test.tsx \
  src/features/appointments/__tests__/appointments-page.integration.test.tsx \
  --reporter=dot --silent --maxWorkers=1

npm run test -- --reporter=dot --silent --maxWorkers=1
openspec validate refinar-agendamento-pacotes-e-legenda --strict
~~~

Para validar especificamente os horários, o teste deve abrir o combobox
Horário e afirmar:

~~~tsx
expect(options.querySelectorAll('[role="option"]')).toHaveLength(14)
expect(within(options).getByRole('option', { name: '07:00' })).toBeVisible()
expect(within(options).getByRole('option', { name: '20:00' })).toBeVisible()
expect(
  within(options).queryByRole('option', { name: '07:30' }),
).not.toBeInTheDocument()
~~~

Para validar o problema visual dos horários quebrados, a massa deve conter um
agendamento com startsAt em 11:10 e verificar que:

~~~tsx
expect(card).toHaveAttribute('data-top-minutes', '10')
expect(card).toHaveAttribute('data-card-inset-px', '4')
expect(Number.parseFloat(card.style.top)).toBeGreaterThan(0)
~~~

## 10. Rollback seguro

Esta change não criou migration, alteração de contrato HTTP, cache persistente
ou dado novo. Um rollback de implementação deve ser feito de forma seletiva nos
arquivos listados na seção 6, preservando mudanças de outras changes que também
estejam no mesmo checkout.

Ao reverter somente esta change, os efeitos esperados seriam:

- retorno dos select e do input de hora anterior;
- retorno da legenda ao fluxo normal da matriz;
- remoção da variável de largura da sidebar;
- retorno do posicionamento sem inset nos cartões.

Não se deve usar git reset --hard ou restaurar a árvore inteira, porque os
arquivos atuais também podem conter a change independente de status do
atendimento.

## 11. Conclusão técnica

A implementação entrega a melhoria visual solicitada sem duplicar domínio:

- o fluxo por pacote ficou orientado pela sequência visual da referência;
- o horário do pacote ficou limitado a horas inteiras de 07:00 a 20:00;
- a legenda de quatro estados ficou compacta, fixa e responsiva;
- a área final da matriz ficou protegida contra sobreposição da tarja;
- os cartões passaram a respeitar uma margem interna de 4px;
- horários quebrados continuam representados pelo minuto real, sem
  arredondamento;
- a API, a prévia, a confirmação, a idempotência e as regras de autorização
  permaneceram intactas.

A única verificação ainda dependente do ambiente é a inspeção visual manual em
navegador. O restante da implementação e das verificações automatizadas está
registrado acima com os comandos e resultados observados.

