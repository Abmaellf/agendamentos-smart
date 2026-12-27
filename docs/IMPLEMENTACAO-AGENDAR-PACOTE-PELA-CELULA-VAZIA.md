# Implementação da change `agendar-pacote-pela-celula-vazia` no frontend

## 1. Escopo, referência e estado do código

Este guia descreve como a célula livre de dia/hora da agenda abre o **mesmo** `PackageAppointmentDialog` do topbar. O dia da célula vira `Data inicial`, o começo da hora vira `Horário` e a unidade exibida na agenda inicia `Unidade`. A abertura não cria agendamentos; a criação continua dependendo de prévia e confirmação da API.

Fonte de requisitos: `openspec/changes/agendar-pacote-pela-celula-vazia/proposal.md:1`, `design.md:1`, `specs/weekly-appointments/spec.md:1` e `tasks.md:1`. A referência visual citada na proposta é `../images/AGENDAR-PARA-HORÁRIO-E CLINICA-DA-AGENDA.jpg`. “Clínica” nessa referência corresponde à **unidade da clínica** selecionada na agenda, sem troca de tenant. Não se cria modal, rota, endpoint, payload ou campo separado para tipo de atendimento.

O comparativo “antes” usa o pai do commit frontend `4170a5b` (`git show 4170a5b^:<arquivo>`). “Hoje” corresponde ao checkout examinado em **19/12/2026**, no HEAD `e42748b`. A refatoração posterior `b810d9f` também alterou o modal: política de dias efetivos, consistência da prévia e reuso da chave de idempotência. Esses detalhes são descritos como estado atual e não atribuídos à change da célula. Os números de linha abaixo são do checkout atual e podem mudar após novas edições.

## 2. Mapa dos arquivos

| Papel | Caminho e linha atual | Situação |
| --- | --- | --- |
| Regra de célula livre e horário futuro | `src/features/appointments/model/agenda-cell.ts:1` | Criado pela change |
| Estado, botão e montagem do modal na agenda | `src/features/appointments/pages/appointments-page.tsx:136`, `:826`, `:1224` | Atualizado |
| Abertura controlada, prévia e confirmação | `src/features/packages/components/package-appointment-dialog.tsx:202`, `:217`, `:460`, `:511` | Atualizado; também recebeu refatoração posterior |
| Contratos HTTP reutilizados | `src/features/packages/api/package-appointments.ts:5`, `:41`, `:51` | Reutilizado; idempotência aprimorada depois |
| Teste unitário da elegibilidade | `src/features/appointments/__tests__/agenda-cell.test.ts:1` | Criado |
| Teste de integração da entrada pela agenda | `src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx:1` | Criado; adaptado depois |
| Teste do modal | `src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx:158`, `:686` | Ampliado |
| Documentação dos módulos | `src/features/appointments/README.md:75`; `src/features/packages/README.md:119` | Atualizada |
| Dependência da API e evidências históricas | `openspec/changes/agendar-pacote-pela-celula-vazia/backend-dependency.md:1`; `verification.md:1` | Registradas |

## 3. Passo 1 — definir se a célula pode abrir o modal

**Criar** `src/features/appointments/model/agenda-cell.ts:1`. Antes da change não havia esse arquivo nem uma regra específica de disponibilidade para a entrada por célula; os blocos horários eram apenas apresentação e hover.

Código atual, `src/features/appointments/model/agenda-cell.ts:3-20`:

```ts
const slotInstantCache = new Map<string, number | null>()

interface AppointmentInterval {
  startMinutes: number
  endMinutes: number
}

export function isEmptyAppointmentHour(
  appointments: readonly AppointmentInterval[],
  hour: number,
) {
  const start = hour * 60
  const end = start + 60
  return appointments.every(
    (appointment) =>
      appointment.startMinutes >= end || appointment.endMinutes <= start,
  )
}
```

A hora representa o intervalo semiaberto `[hour * 60, (hour + 1) * 60)`. Ela só está vazia quando **todos** os agendamentos terminam antes ou exatamente no começo, ou começam depois ou exatamente no fim. Portanto, um atendimento `12:30–13:00` ocupa a célula `12:00`; um atendimento `11:45–12:15` também ocupa parte dela. `startMinutes` e `endMinutes` são os intervalos reais gerados em `src/features/appointments/model/weekly-grid.ts`; altura e expansão visual do cartão não entram nessa decisão. O teste está em `src/features/appointments/__tests__/agenda-cell.test.ts:9`.

Código atual de horário futuro, `src/features/appointments/model/agenda-cell.ts:22-68`:

```ts
export function isFutureLocalAppointmentTime(
  date: string,
  time: string,
  timeZone: string,
  now: Date,
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return false
  }

  const key = `${date}|${time}|${timeZone}`
  const cached = slotInstantCache.get(key)
  if (cached !== undefined) return cached !== null && cached > now.getTime()

  try {
    const candidate = zonedDateTimeToDate(date, time, timeZone)
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(candidate)
        .map((part) => [part.type, part.value]),
    )
    const localDate = `${parts.year}-${parts.month}-${parts.day}`
    const localTime = `${parts.hour}:${parts.minute}`

    const instant = localDate === date && localTime === time
      ? candidate.getTime()
      : null
    if (slotInstantCache.size >= 512) slotInstantCache.clear()
    slotInstantCache.set(key, instant)
    return instant !== null && instant > now.getTime()
  } catch {
    if (slotInstantCache.size >= 512) slotInstantCache.clear()
    slotInstantCache.set(key, null)
    return false
  }
}
```

`Intl.DateTimeFormat(..., { timeZone, hourCycle: 'h23' }).formatToParts(candidate)` confere o horário local e rejeita datas locais inválidas. `zonedDateTimeToDate` vem de `src/features/appointments/model/appointment-form-schema.ts:48`. A comparação final usa instantes absolutos e exige `candidate > now`; a hora atual, mesmo começada há um minuto, fica indisponível. O cache de até 512 combinações evita recalcular conversões de fuso em cada renderização da grade; o relógio **não** faz parte da chave, então a comparação com `now` é refeita mesmo quando o instante já está em cache. O teste de fusos, data passada, hora atual e hora futura está em `src/features/appointments/__tests__/agenda-cell.test.ts:22`.

## 4. Passo 2 — guardar o contexto da célula na página

**Atualizar** `src/features/appointments/pages/appointments-page.tsx:136-141`:

```ts
interface SelectedAgendaCell {
  date: string
  time: string
  unitId: string
  agendaDate: number
  sessionKey: string
}
```

Antes, a página guardava apenas o agendamento selecionado para detalhes e o estado da ação `+`. Hoje `selectedCell` é declarado em `src/features/appointments/pages/appointments-page.tsx:201`; `clockNow` já alimenta a hora corrente e passa a alimentar também a elegibilidade da célula. O início e fim da semana são memorizados em `:147-151`, mantendo as dependências da consulta estáveis entre renders da página.

Código atual, `src/features/appointments/pages/appointments-page.tsx:245-263`:

```ts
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

useEffect(() => {
  setSelectedCell(null)
}, [agendaDate, sessionKey])
```

`date` e `time` são valores do botão; `unitId` é a unidade **exibida**. `agendaDate` e `sessionKey` detectam mudança de data ou identidade. A troca de unidade, data ou sessão fecha o modal associado ao contexto anterior. A troca de unidade da agenda é controlada por `useAgendaUnit` em `src/_layout/agenda-unit-context.tsx:98`; a escolha feita dentro do modal não altera essa unidade visualizada.

## 5. Passo 3 — transformar a faixa horária em ação acessível

**Atualizar** `src/features/appointments/pages/appointments-page.tsx:816-904`. Antes, `hourLabels.map` desenhava apenas um `<div aria-hidden="true" />` com hover e borda roxa, sem controle de agendamento. Hoje a mesma faixa conserva a apresentação e recebe um botão apenas quando a condição abaixo é verdadeira (`:826-837`):

```tsx
const time = `${String(hour).padStart(2, '0')}:00`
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
```

`day.key` é a data local exibida na coluna. O catálogo da unidade fornece o fuso IANA; o fuso do navegador não decide a elegibilidade. A grade só aceita uma célula como livre depois de receber dados confiáveis da unidade em exibição. Quando uma consulta começa ou falha, a ação desaparece. A mesma composição de grade atende a semana e o dia compacto.

Código atual do disparador, `src/features/appointments/pages/appointments-page.tsx:865-897`:

```tsx
{canOpenPackage ? (
  <button
    type="button"
    data-testid={`appointment-cell-${cellKey}`}
    aria-label={`Agendar pacote em ${dayName(day.date)} ${dayDateLabel(day.date)} às ${time} na ${selectedUnitName}`}
    className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6F3CFF] focus-visible:outline-offset-[-2px]"
    onClick={() => {
      if (
        !session || !selectedUnitId || !activeUnit?.timeZone ||
        appointmentsQuery.isFetching || appointmentsQuery.isError ||
        !isEmptyAppointmentHour(day.appointments, hour) ||
        !isFutureLocalAppointmentTime(day.key, time, activeUnit.timeZone, new Date())
      ) return
      setSelectedCell({
        date: day.key,
        time,
        unitId: selectedUnitId,
        agendaDate,
        sessionKey,
      })
    }}
  />
) : null}
```

O código acima foi compactado apenas nas quebras de linha: as condições e valores são os da implementação. O clique revalida com `new Date()` para cobrir o intervalo entre renderização e interação. O botão recebe foco e nome acessível com dia, hora e unidade. O contêiner da célula usa `z-0` em `src/features/appointments/pages/appointments-page.tsx:857`; cartões de atendimento usam `z-[2]` em `:1073` e a ação `+` usa `z-[4]` em `:934`, preservando seus cliques próprios. O teste da célula ocupada, cartão e `+` está em `src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx:87`.

## 6. Passo 4 — montar o modal existente com os valores iniciais

**Atualizar** `src/features/appointments/pages/appointments-page.tsx:1224-1234`:

```tsx
{selectedCell && cellContextIsCurrent && session ? (
  <PackageAppointmentDialog
    session={session}
    open
    onOpenChange={(open) => {
      if (!open) setSelectedCell(null)
    }}
    initialSlot={selectedCell}
  />
) : null}
```

Antes, a página encerrava após `AppointmentDetailsDialog`; o pacote era aberto somente pelo topbar. Hoje a página monta a **mesma classe de componente** em modo controlado. Fechar remove `selectedCell` e desmonta essa instância; outra célula cria uma instância com outro dia, hora e unidade. Se a identidade ou unidade da agenda deixar de coincidir, o modal deixa de ser renderizado mesmo antes do efeito limpar o estado. Não há criação de dados nessa etapa.

## 7. Passo 5 — adaptar `PackageAppointmentDialog` sem duplicar o formulário

**Atualizar** `src/features/packages/components/package-appointment-dialog.tsx:202-242`. Antes, as props eram somente `session`, `defaultDate` e `className`; havia `const [open, setOpen] = useState(false)`, `unitId = ''`, `startDate = defaultDate ?? ''` e `time = ''`. Hoje:

```tsx
interface PackageAppointmentDialogProps {
  session: AppointmentSession
  defaultDate?: string
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  initialSlot?: { date: string; time: string; unitId: string }
}

const [internalOpen, setInternalOpen] = useState(false)
const open = controlledOpen ?? internalOpen
const [unitId, setUnitId] = useState(initialSlot?.unitId ?? '')
const [startDate, setStartDate] = useState(initialSlot?.date ?? defaultDate ?? '')
const [time, setTime] = useState(initialSlot?.time ?? '')
```

O topbar continua sem `open` controlado e mantém seu disparador próprio, `src/features/packages/components/package-appointment-dialog.tsx:593-609`; a abertura pela célula recebe `open` e `initialSlot` e não renderiza outro `DialogTrigger`. Em `:382-399`, o efeito da abertura controlada reinicia unidade, paciente, pacote, data, horário, profissional, dias, prévia, erro e relógio quando o slot muda. `handleOpenChange` em `:422-436` também reinicia esses valores ao abrir; no modo não controlado atualiza `internalOpen`, no controlado comunica o fechamento ao pai. O teste de duas células consecutivas e retorno ao topbar está em `src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx:686`.

### Unidade, catálogos e papéis

Antes, `effectiveUnitId` recebia diretamente `unitId` e `unitOptions` espelhava todo o catálogo. Hoje `src/features/packages/components/package-appointment-dialog.tsx:245-262` confirma a unidade encontrada no catálogo e no `tenantId` da sessão; pacientes e pacotes só são consultados depois de existir `effectiveUnitId`. `unitOptions` é filtrado por tenant em `:288-296`. `ADMIN` pode trocar a unidade autorizada dentro do modal; `BASIC` usa `activeUnitId` da sessão (`:401-418`) e o seletor fica desabilitado (`:638-650`). `changeUnit` em `:438-446` limpa paciente, pacote, profissional, dias e prévia; não muda a unidade da agenda. Os campos Paciente, Pacote, Data inicial, Horário e Profissional permanecem em `:653-737`; dias efetivos, prévia e confirmação continuam no mesmo formulário em `:780-925`.

### Data inicial e recorrência

`Data inicial` é o **limite inferior** usado pelo contrato, não a garantia de uma sessão no dia clicado. A seleção de pacote preenche dias efetivos (`choosePackage`, `:452-458`). Uma célula de sexta-feira pode selecionar pacote com segunda e quarta e obter a primeira sessão na segunda seguinte. O frontend não filtra pacotes pelo dia clicado. A refatoração posterior acrescentou `allowWeekDayEdit`, validação dos dias e bloqueio de edição quando a política do pacote proíbe alterações (`:265-279`, `:841-872`). A mudança de data, hora, profissional ou dias chama `resetPreview`, invalidando a prévia anterior.

### Horário passado e prévia atual

Antes, o modal não tinha regra temporal própria da entrada pela célula: uma prévia podia ser disparada com os campos preenchidos sem revalidar o instante clicado. Hoje `timingValid` em `src/features/packages/components/package-appointment-dialog.tsx:337-351` usa o fuso da unidade efetiva e `clockNow`. O relógio é atualizado a cada 15 segundos e quando a visibilidade da página muda (`:370-379`). `simulate` revalida com `new Date()` antes da chamada (`:460-506`); `submit` faz a mesma checagem antes da confirmação (`:511-558`). Quando o horário passa, a prévia perde a chave de validade, aparece o alerta em `:754-773` e as ações ficam impedidas. Essa proteção aplica-se à entrada pela célula; a validação definitiva pertence à API.

Antes, `previewIsCurrent` comparava apenas `unitId`, `patientId` e `packageId` da resposta. Hoje `currentRequestKey` (`:352-361`) inclui unidade, paciente, pacote, data, hora, profissional, dias e definição do pacote; `previewRequestKey` (`:238`) identifica os valores simulados. A prévia só aparece se as chaves coincidirem, os dias forem válidos, o horário ainda for futuro e os IDs da resposta baterem (`:362-369`). Isso evita confirmar uma prévia pertencente a valores antigos. A refatoração posterior passou a reutilizar uma chave de idempotência por requisição enquanto a confirmação é repetida após falha (`:538-553`). Erros da API são mostrados no formulário e em toast; uma prévia stale limpa seu estado e recarrega o pacote (`:554-560`).

## 8. Passo 6 — reutilizar os contratos HTTP

Não criar endpoint para a célula. `src/features/packages/api/package-appointments.ts:5-14` define `PackageAppointmentInput` com `packageId`, `patientId`, `unitId`, `startDate`, `time`, `professionalId` opcional e `effectiveWeekDays`. `:41-49` chama `POST /api/package-appointments/preview`; `:51-65` chama `POST /api/package-appointments/confirm`, envia `Idempotency-Key` e, quando presente, `X-Preview-Fingerprint`. A confirmação invalida `Appointment/LIST` em `:64`, provocando nova consulta da agenda visível. O ajuste para aceitar uma chave de idempotência fornecida pelo modal é posterior à change da célula. O backend continua autoridade para tenant, unidade, vínculo do paciente, conflitos, pacote e persistência.

## 9. Passo 7 — testes e documentação do módulo

- **Criar** `src/features/appointments/__tests__/agenda-cell.test.ts:9-31`: faixa livre, minuto intermediário, continuação da hora anterior, expansão somente visual, dia passado, hora iniciada, hora futura, fusos distintos e data inválida.
- **Criar** `src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx:79-237`: teclado, célula ocupada, cartão e `+`, unidade ADMIN e BASIC, modo diário compacto, consulta atrasada, troca de unidade ou sessão, edição dos valores, payload, erro recuperável, fingerprint, idempotência e nova consulta após sucesso.
- **Ampliar** `src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx:686-847`: abertura por duas células, comportamento independente do topbar, alteração de unidade/data/hora, primeiro dia efetivo posterior e passagem do tempo durante o modal. Os testes acrescentados depois para a política de dias começam em `:407`.
- **Atualizar** `src/features/appointments/README.md:75-92` e `src/features/packages/README.md:119-132`: condições do botão, valores iniciais editáveis, semântica da data inicial, unidade por papel e responsabilidade final da API.

A evidência executada na implementação original está em `openspec/changes/agendar-pacote-pela-celula-vazia/verification.md:1-21`: 35 testes direcionados aprovados, build aprovado, ESLint dos arquivos alterados aprovado, `git diff --check` aprovado e validação OpenSpec estrita aprovada. O `npm run lint` global falhava em 18 erros preexistentes de `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. Cinco testes antigos de `appointments-page.integration.test.tsx` procuravam `Novo agendamento`, cujo JSX já estava comentado no topbar. Essa evidência é de **15/12/2026** e não equivale a uma nova execução após os commits posteriores.

## 10. Verificação do backend em 19/12/2026

Repositório irmão examinado: `../../api-agendamento-smart-api/agendamento-smart-api` em relação à raiz deste frontend. `git status --short` está vazio, sem alterações locais. O HEAD da API é `3f0c40f`; o commit `5cf47f4` **modificou** `src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java` e outros arquivos para política de dias, fingerprint, locks, vínculo do contrato e idempotência. Portanto, houve modificações no backend **depois** da implementação frontend, mas não foram feitas por esta tarefa de documentação e não implementam a exigência de rejeição de sessão passada na prévia.

Evidência atual:

- `../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java:42-50`: `preview` valida escopo, pacote, paciente e dias efetivos, calcula `sessions` e retorna a resposta. Não há comparação de `session.startsAt()` com o relógio.
- Mesmo arquivo `:53-88`: `confirm` exige chave e fingerprint, obtém locks, chama `preview`, salva contrato e cria sessões com `AppointmentService.create` em uma transação. A ausência de persistência parcial em caso de erro é uma inferência dessa transação, ainda sem teste integrado desta change.
- Mesmo arquivo `:139-153`: `sessions` percorre os dias efetivos a partir de `request.startDate()` e converte data/hora pelo fuso da unidade; também não rejeita instantes passados.
- `../../api-agendamento-smart-api/agendamento-smart-api/src/main/java/com/agendamento/smart/service/appointment/AppointmentService.java:94-99`: a criação individual rejeita `startsAt` que não seja posterior a `clock.instant()` com `APPOINTMENT_IN_THE_PAST`.

Logo, a **tarefa 1.3 permanece aberta** em `openspec/changes/agendar-pacote-pela-celula-vazia/tasks.md:7`. É preciso criar a change correspondente na API, rejeitar qualquer sessão passada já na prévia e antes da persistência na confirmação, e provar por teste integrado que não restam contrato nem agendamentos após a rejeição. `backend-dependency.md:1-23` registra a dependência detectada em 15/12/2026, quando a API local também não respondia em `localhost:8080`. A inspeção atual é de código e Git; não afirma que o serviço está executando nem que o rollback foi medido. Não arquivar a change ou liberar o fluxo como concluído antes dessa verificação.
