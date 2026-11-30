# Implementação da change 'iniciar-atendimento-e-finalizacao-automatica' — front-end

## 1. Identificação

| Campo | Valor |
| --- | --- |
| Repositório | agendamento-smart-web/agendamentos-smart |
| Camada | Front-end React/TypeScript |
| Change | iniciar-atendimento-e-finalizacao-automatica |
| Data | 30/11/2026 |

Este documento registra a implementação do fluxo de início, andamento e
finalização automática do atendimento.

## 2. Escopo e separação em relação às outras changes

### Incluído

- Renomeação do botão para Iniciar atendimento.
- Atualização do nome acessível do botão.
- Mapeamento visual de ATENDENDO para Em atendimento.
- Distinção de cor entre atendimento em andamento e atendimento concluído.
- Aplicação do token azul nos cartões da agenda para ATENDENDO.
- Inclusão de Em atendimento na legenda, totalizando cinco grupos.
- Manutenção de Atendida para FINALIZADO.
- Bloqueio das ações depois que a API confirma ATENDENDO ou retorna FINALIZADO.
- Tratamento de erro sem atualização otimista.
- Invalidação da lista de appointments após PATCH bem-sucedido.
- Testes de modal, agenda, cartões, legenda e contrato observável.

### Não incluído

- Não foi criado EM_ATENDIMENTO como enum persistido.
- Não foi criado endpoint novo de início.
- Não foi criado endpoint manual de conclusão.
- Não foi criado timer no navegador.
- Não foi criada migration.
- Não foi alterada a duração do serviço ou do pacote.
- Não foram alteradas as regras de FALTA após dez minutos.
- Não foi alterado o fluxo de agendamento por pacote.
- Não foi alterado o footer fixo, o inset dos cards ou a lista de horas
  inteiras da change visual anterior, exceto pela inclusão do quinto grupo na
  legenda.
- Não foram criadas notificações, auditoria de eventos ou deploy.

A conclusão automática é executada exclusivamente no back-end. O front-end
apenas reconcilia o resultado retornado pelas consultas da agenda.

## 3. Vocabulário técnico e de apresentação

A change usa dois níveis de nomenclatura:

| Camada | Valor | Significado |
| --- | --- | --- |
| Banco/API | ATENDENDO | Atendimento iniciado e em execução. |
| Interface | Em atendimento | Rótulo legível para ATENDENDO. |
| Banco/API | FINALIZADO | Atendimento concluído pela regra temporal. |
| Interface | Atendida | Rótulo legível para FINALIZADO. |
| Banco/API | AGENDADO | Registro aguardando início. |
| Interface | Aguardando atendimento | Rótulo do estado inicial. |

A interface não deve enviar a string Em atendimento para a API. O PATCH recebe
ATENDENDO, que já pertence ao contrato de status existente.

## 4. Ciclo completo do atendimento

### 4.1 Abertura

Um agendamento novo nasce com status AGENDADO. Ao abrir o card, o modal lê o
status recebido pela consulta e monta sua apresentação a partir de um mapa único.

Resultado visual:

- tarja Aguardando atendimento;
- botão Iniciar atendimento habilitado;
- botão Cancelar agendamento habilitado;
- botão Atendida desabilitado porque continua sendo recurso Em breve.

### 4.2 Início manual

Ao ativar Iniciar atendimento:

~~~text
Usuário
  -> AppointmentDetailsDialog
  -> useUpdateAppointmentStatusMutation
  -> PATCH /api/appointments/{id}/status
     body: { status: "ATENDENDO" }
  -> API valida tenant, unidade, transição e prazo de falta
  -> resposta Appointment.status = "ATENDENDO"
  -> onStatusUpdated(updated)
  -> modal e card mostram "Em atendimento"
~~~

O front-end não altera o status antes da resposta. Se a API rejeitar, a
interface continua mostrando Aguardando atendimento e exibe o erro retornado.

### 4.3 Durante o atendimento

Quando o status confirmado é ATENDENDO:

- a apresentação usa azul;
- o rótulo é Em atendimento;
- Iniciar atendimento fica desabilitado;
- Cancelar agendamento fica desabilitado;
- nenhuma nova chamada é feita pelo navegador para concluir a sessão;
- o card preserva data-status="ATENDENDO" para testes e integração.

### 4.4 Finalização automática

O monitor do back-end executa periodicamente. Quando identifica:

~~~text
status = ATENDENDO
e startsAt <= agora - 55 minutos
~~~

atualiza o registro para FINALIZADO. Na próxima consulta da agenda, o front
recebe o valor técnico FINALIZADO e apresenta Atendida.

### 4.5 Depois da finalização

Quando o modal recebe FINALIZADO:

- a tarja mostra Atendida;
- o botão Iniciar atendimento fica desabilitado;
- Cancelar agendamento fica desabilitado;
- a conclusão não é reenviada pelo navegador;
- o card usa a apresentação verde de atendimento concluído.

## 5. Estado anterior e estado atual

| Área | Antes da change | Depois da change |
| --- | --- | --- |
| Botão | Iniciar agendamento. | Iniciar atendimento. |
| Nome acessível | O teste e a tecnologia assistiva encontravam Iniciar agendamento. | O controle é encontrado como Iniciar atendimento. |
| ATENDENDO no modal | Atendimento iniciado. | Em atendimento. |
| ATENDENDO no card | Cor verde, igual à conclusão, e rótulo antigo. | Cor azul própria e rótulo Em atendimento. |
| FINALIZADO no card/modal | Concluído ou Atendida, dependendo do componente. | Atendida, com verde próprio de conclusão. |
| Legenda | Quatro grupos; ATENDENDO não era diferenciado. | Cinco grupos, com Em atendimento separado de Atendida. |
| Início | Já usava PATCH com ATENDENDO. | Continua usando o mesmo PATCH e payload. |
| Conclusão | Não era simulada no front. | Continua não sendo simulada; o monitor da API conclui. |
| Contrato | AppointmentStatus já continha ATENDENDO e FINALIZADO. | O enum permanece igual; apenas a apresentação é alinhada. |

## 6. Artefatos OpenSpec usados

Foram conferidos os seguintes arquivos:

- openspec/changes/iniciar-atendimento-e-finalizacao-automatica/proposal.md;
- openspec/changes/iniciar-atendimento-e-finalizacao-automatica/design.md;
- openspec/changes/iniciar-atendimento-e-finalizacao-automatica/specs/weekly-appointments/spec.md;
- openspec/changes/iniciar-atendimento-e-finalizacao-automatica/tasks.md.

A spec modifica o comportamento observável do modal e da agenda:

- AGENDADO continua sendo Aguardando atendimento;
- o comando manual continua sendo ATENDENDO;
- ATENDENDO passa a ser apresentado como Em atendimento;
- FINALIZADO passa a ser apresentado como Atendida;
- a legenda passa a ter cinco grupos;
- o atributo data-status preserva o valor técnico retornado pela API.

A change foi validada com:

~~~bash
openspec validate iniciar-atendimento-e-finalizacao-automatica --strict
~~~

Resultado registrado: validação estrita aprovada.

## 7. Implementação passo a passo no front-end

### 7.1 Conferência do tipo de status

O tipo já possuía os valores necessários:

~~~ts
export type AppointmentStatus =
  | 'AGENDADO'
  | 'ATENDENDO'
  | 'FALTA'
  | 'REAGENDADO'
  | 'CANCELADO'
  | 'FINALIZADO'

export type AppointmentStatusCommand = 'ATENDENDO' | 'CANCELADO'
~~~

Como era:

- ATENDENDO já existia como status de leitura;
- FINALIZADO já existia como status de leitura;
- o comando manual aceitava ATENDENDO ou CANCELADO;
- não existia comando manual para FINALIZADO.

Como está:

- os tipos continuam exatamente compatíveis;
- não foi adicionado EM_ATENDIMENTO;
- o front usa ATENDENDO para iniciar;
- FINALIZADO continua sendo um retorno da API e não um comando manual.

Essa decisão evita divergência entre o TypeScript, o enum Java, a coluna
persistida e as constraints do banco.

### 7.2 Adaptador RTK Query

O adaptador de status também não precisava de um endpoint novo.

#### Código anterior

~~~ts
updateAppointmentStatus: builder.mutation<
  Appointment,
  { id: string; status: AppointmentStatusCommand }
>({
  query: ({ id, status }) => ({
    url: '/api/appointments/' + id + '/status',
    method: 'PATCH',
    data: { status },
  }),
  invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
})
~~~

#### Código atual

O trecho permanece igual:

~~~ts
updateAppointmentStatus: builder.mutation<
  Appointment,
  { id: string; status: AppointmentStatusCommand }
>({
  query: ({ id, status }) => ({
    url: '/api/appointments/' + id + '/status',
    method: 'PATCH',
    data: { status },
  }),
  invalidatesTags: [{ type: 'Appointment', id: 'LIST' }],
})
~~~

A mudança não está no transporte HTTP. Ela está no vocabulário e no mapa visual
consumidos pelo modal, card e agenda.

Efeitos importantes do adaptador:

1. id identifica o agendamento.
2. status é validado pelo tipo AppointmentStatusCommand.
3. o body enviado é { status: 'ATENDENDO' } ao iniciar;
4. a resposta é um Appointment atualizado;
5. a tag Appointment/LIST é invalidada depois do sucesso;
6. a agenda pode buscar o status confirmado novamente;
7. nenhum estado otimista é escrito no cache antes da resposta.

### 7.3 Mapa de apresentação do modal

#### Código anterior

No modal, ATENDENDO compartilhava a apresentação verde com a conclusão:

~~~tsx
ATENDENDO: {
  label: 'Atendimento iniciado',
  className: 'border-[#0b9b63] bg-[#dff7eb] text-[#075e46]',
},
FINALIZADO: {
  label: 'Atendida',
  className: 'border-[#0b9b63] bg-[#dff7eb] text-[#075e46]',
},
~~~

Esse código tinha dois problemas:

- o texto Atendimento iniciado descrevia a ação, não o estado corrente;
- ATENDENDO e FINALIZADO eram visualmente muito próximos.

#### Código atual

~~~tsx
ATENDENDO: {
  label: 'Em atendimento',
  className: 'border-[#2563eb] bg-[#dbeafe] text-[#1e3a8a]',
},
FINALIZADO: {
  label: 'Atendida',
  className: 'border-[#0b9b63] bg-[#dff7eb] text-[#075e46]',
},
~~~

A explicação da separação:

- azul #2563eb: atendimento em andamento;
- fundo azul claro #dbeafe: estado ativo, mas não concluído;
- texto azul escuro #1e3a8a: contraste no chip;
- verde: atendimento já concluído;
- o valor usado para selecionar o mapa continua sendo o enum técnico.

O restante dos estados também permanece no mesmo mapa:

~~~tsx
const statusPresentation: Record<
  AppointmentStatus,
  { label: string; className: string }
> = {
  AGENDADO: {
    label: 'Aguardando atendimento',
    className: 'border-[#f6c343] bg-[#fff1b8] text-[#4b3a00]',
  },
  ATENDENDO: {
    label: 'Em atendimento',
    className: 'border-[#2563eb] bg-[#dbeafe] text-[#1e3a8a]',
  },
  CANCELADO: {
    label: 'Cancelado',
    className: 'border-[#343438] bg-[#ececef] text-[#29292e]',
  },
  FALTA: {
    label: 'Falta',
    className: 'border-[#e11d48] bg-[#ffe4e8] text-[#9f1239]',
  },
  FINALIZADO: {
    label: 'Atendida',
    className: 'border-[#0b9b63] bg-[#dff7eb] text-[#075e46]',
  },
  REAGENDADO: {
    label: 'Reagendado',
    className: 'border-[#c7ced7] bg-[#f4f6f8] text-[#53657a]',
  },
}
~~~

### 7.4 Regra de habilitação dos controles

O modal já usava uma condição única para as ações manuais:

~~~tsx
const canChangeStatus = currentAppointment.status === 'AGENDADO'
~~~

Como era:

- somente AGENDADO habilitava iniciar;
- qualquer status diferente de AGENDADO bloqueava iniciar e cancelar;
- a regra continuava correta, mas o rótulo do botão precisava ser alinhado.

Como está:

- AGENDADO: iniciar e cancelar disponíveis;
- ATENDENDO: início e cancelamento desabilitados;
- FINALIZADO: início e cancelamento desabilitados;
- CANCELADO: início e cancelamento desabilitados;
- FALTA: início e cancelamento desabilitados;
- REAGENDADO: início e cancelamento desabilitados.

O bloqueio do front é uma proteção de experiência. A API repete a autorização e
a transição válida, portanto o usuário não consegue contornar a regra alterando
o DOM.

### 7.5 Fluxo do método changeStatus

O método não foi transformado em um timer nem em uma atualização local.

~~~tsx
async function changeStatus(status: AppointmentStatusCommand) {
  if (!canChangeStatus || isLoading) return

  setErrorMessage(null)
  try {
    const updated = await updateStatus({
      id: currentAppointment.id,
      status,
    }).unwrap()
    onStatusUpdated(updated)
  } catch (error) {
    setErrorMessage(appointmentStatusErrorMessage(error))
  }
}
~~~

Explicação linha a linha:

1. canChangeStatus impede ação para ATENDENDO, FINALIZADO e outros estados.
2. isLoading evita dois cliques concorrentes no mesmo modal.
3. o erro anterior é limpo antes de uma nova tentativa.
4. updateStatus chama o PATCH existente.
5. unwrap faz o fluxo de sucesso cair no bloco normal e o erro no catch.
6. onStatusUpdated(updated) substitui o appointment selecionado pela resposta
   confirmada.
7. o modal recalcula presentation e canChangeStatus com o novo status.
8. appointmentStatusErrorMessage transforma erros de domínio/rede em mensagem
   legível.
9. não há setStatus('ATENDENDO') otimista.
10. não há setTimeout, setInterval ou cálculo de 55 minutos no navegador.

### 7.6 Renomeação do botão

#### Código anterior

~~~tsx
<Button
  type="button"
  disabled={!canChangeStatus || isLoading}
  onClick={() => void changeStatus('ATENDENDO')}
  className="bg-[#087b52] text-white hover:bg-[#075e46]"
>
  <ArrowRight aria-hidden="true" className="size-4" />
  {isLoading ? 'Salvando...' : 'Iniciar agendamento'}
</Button>
~~~

#### Código atual

~~~tsx
<Button
  type="button"
  disabled={!canChangeStatus || isLoading}
  onClick={() => void changeStatus('ATENDENDO')}
  className="bg-[#087b52] text-white hover:bg-[#075e46]"
>
  <ArrowRight aria-hidden="true" className="size-4" />
  {isLoading ? 'Salvando...' : 'Iniciar atendimento'}
</Button>
~~~

O que mudou:

- somente o texto visível;
- o nome acessível derivado do conteúdo do botão;
- a mutation e o comando técnico continuam ATENDENDO;
- o estado de loading continua Salvando...;
- o botão continua desabilitado durante o request;
- o botão não vira um comando de finalização.

### 7.7 Atualização do modal depois da resposta

A propriedade onStatusUpdated é implementada pela página:

~~~tsx
<AppointmentDetailsDialog
  appointment={selectedAppointment}
  open={selectedAppointment !== null}
  onOpenChange={(open) => {
    if (!open) setSelectedAppointment(null)
  }}
  onStatusUpdated={setSelectedAppointment}
/>
~~~

Antes, uma resposta ATENDENDO ainda aparecia como Atendimento iniciado. Agora:

1. a API devolve Appointment.status = ATENDENDO;
2. setSelectedAppointment grava o objeto devolvido;
3. o modal re-renderiza;
4. statusPresentation.ATENDENDO.label retorna Em atendimento;
5. canChangeStatus vira false;
6. os botões de início e cancelamento ficam desabilitados;
7. a tag Appointment/LIST é invalidada para a consulta da agenda.

Quando uma consulta posterior traz FINALIZADO, a mesma sequência ocorre:

1. a agenda recebe o objeto com status FINALIZADO;
2. o card usa a cor verde;
3. o rótulo acessível vira Atendida;
4. o modal usa a apresentação de conclusão;
5. não existe caminho de retorno para o botão de início.

## 8. Implementação visual dos cartões

### 8.1 CardPatient compartilhado/legado

#### Código anterior

~~~tsx
const statusPresentation = {
  AGENDADO: {
    label: 'Agendado',
    className: 'border-white bg-[#8d8d99] text-white',
  },
  FALTA: {
    label: 'Em atendimento',
    className: 'border-white bg-appointment-rescheduled text-white',
  },
  ATENDENDO: {
    label: 'Atendimento iniciado',
    className: 'border-white bg-brand text-[#29292e]',
  },
  FINALIZADO: {
    label: 'Concluído',
    className: 'border-white bg-brand text-[#29292e]',
  },
}
~~~

#### Código atual

~~~tsx
const statusPresentation = {
  AGENDADO: {
    label: 'Aguardando atendimento',
    className: 'border-white bg-appointment-yellow text-black',
  },
  FALTA: {
    label: 'Falta',
    className: 'border-white bg-appointment-red text-white',
  },
  ATENDENDO: {
    label: 'Em atendimento',
    className: 'border-white bg-appointment-blue text-white',
  },
  FINALIZADO: {
    label: 'Atendida',
    className: 'border-white bg-appointment-green text-white',
  },
}
~~~

A alteração faz o card comunicar o mesmo vocabulário do modal e da legenda.
O atributo data-status permanece com o valor técnico:

~~~tsx
<Card
  aria-label={
    'Agendamento de ' +
    appointment.patient.name +
    ': ' +
    presentation.label
  }
  data-status={appointment.status}
  className={cn(..., presentation.className)}
>
~~~

A regra é:

- data-status="ATENDENDO" é mantido para integração;
- o aria-label informa Em atendimento;
- bg-appointment-blue diferencia o andamento;
- data-status="FINALIZADO" é mantido para integração;
- o aria-label informa Atendida;
- bg-appointment-green diferencia conclusão.

### 8.2 Cartões da matriz semanal

A página de appointments usa seu próprio mapa porque o card é renderizado
diretamente na grade:

~~~tsx
const appointmentStatusClassNames = {
  AGENDADO: 'bg-appointment-yellow text-black',
  FALTA: 'bg-appointment-red text-white',
  REAGENDADO: 'bg-appointment-yellow text-black',
  CANCELADO: 'bg-appointment-graphite text-white',
  ATENDENDO: 'bg-appointment-blue text-white',
  FINALIZADO: 'bg-appointment-green text-white',
} satisfies Record<AppointmentStatus, string>

const appointmentStatusLabels = {
  AGENDADO: 'Aguardando atendimento',
  FALTA: 'Falta',
  REAGENDADO: 'Aguardando atendimento',
  CANCELADO: 'Cancelado',
  ATENDENDO: 'Em atendimento',
  FINALIZADO: 'Atendida',
} satisfies Record<AppointmentStatus, string>
~~~

Como era:

~~~tsx
ATENDENDO: 'bg-appointment-green text-white'

ATENDENDO: 'Atendimento iniciado'
~~~

Como está:

~~~tsx
ATENDENDO: 'bg-appointment-blue text-white'

ATENDENDO: 'Em atendimento'
~~~

O card da grade mantém:

~~~tsx
<article
  data-status={positioned.appointment.status}
  aria-label={
    patientFullName +
    ', ' +
    positioned.appointment.service.name +
    ', ' +
    positioned.localTime +
    ', ' +
    statusLabel
  }
  role="button"
  tabIndex={0}
>
~~~

O status técnico fica disponível em data-status e no conteúdo para tecnologia
assistiva; o rótulo humano fica em statusLabel.

### 8.3 Token azul no CSS

#### Código anterior

A paleta possuía amarelo, verde, grafite e vermelho:

~~~css
--color-appointment-yellow: var(--appointment-yellow);
--color-appointment-green: var(--appointment-green);
--color-appointment-graphite: var(--appointment-graphite);
--color-appointment-red: var(--appointment-red);

--appointment-yellow: #ffcf2e;
--appointment-green: #069b6d;
--appointment-graphite: #2f3032;
--appointment-red: #f51f3d;
~~~

#### Código atual

Foi acrescentado o token de andamento:

~~~css
--color-appointment-yellow: var(--appointment-yellow);
--color-appointment-green: var(--appointment-green);
--color-appointment-blue: var(--appointment-blue);
--color-appointment-graphite: var(--appointment-graphite);
--color-appointment-red: var(--appointment-red);

--appointment-yellow: #ffcf2e;
--appointment-green: #069b6d;
--appointment-blue: #2563eb;
--appointment-graphite: #2f3032;
--appointment-red: #f51f3d;
~~~

O token foi exposto na camada de tema e usado com as classes Tailwind
bg-appointment-blue. Assim, os componentes não precisam repetir a cor azul em
cada cartão.

## 9. Implementação da legenda com cinco grupos

A legenda fixa e compacta da change anterior já existia. Esta change alterou a
quantidade e a semântica dos grupos.

### 9.1 Código anterior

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

A grade usava quatro colunas em tela larga:

~~~tsx
<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
~~~

### 9.2 Código atual

Foi inserido o grupo azul entre aguardando e atendida:

~~~tsx
const legendItems = [
  {
    label: 'Aguardando atendimento',
    description: 'Paciente agendado',
    colorClassName: 'bg-appointment-yellow',
  },
  {
    label: 'Em atendimento',
    description: 'Atendimento em andamento',
    colorClassName: 'bg-appointment-blue',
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

A grade larga passou a comportar cinco grupos:

~~~tsx
<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
~~~

A tarja continua:

- fixed no rodapé;
- com fundo opaco;
- alinhada à largura da sidebar;
- com espaço reservado no wrapper da matriz;
- responsiva em duas colunas e depois uma coluna;
- com textos e cores, sem depender apenas de cor.

A alteração de lg:grid-cols-4 para lg:grid-cols-5 evita que o quinto grupo fique
espremido em uma nova linha desnecessária em telas largas. Em telas compactas,
o grid continua refluindo.

## 10. Não implementar um timer no front-end

A proposta poderia sugerir um setTimeout ao clicar em Iniciar atendimento, mas
isso foi rejeitado por motivos técnicos:

- a aba pode ficar suspensa;
- o computador pode dormir;
- a conexão pode cair;
- o relógio do cliente pode estar incorreto;
- dois navegadores podem calcular tempos diferentes;
- o status precisa ser único para todos os usuários;
- o servidor deve continuar funcionando sem a página aberta.

O front-end, portanto, não possui:

~~~tsx
setTimeout(() => changeStatus('FINALIZADO'), 55 * 60 * 1000)
~~~

A responsabilidade é:

~~~text
AppointmentStatusMonitor
  -> AppointmentService
  -> AppointmentRepository
  -> UPDATE condicional ATENDENDO -> FINALIZADO
~~~

Quando a agenda for consultada novamente, o status canônico chega ao front.

## 11. Tratamento de erros e sincronização

### Sucesso

Depois de um PATCH bem-sucedido:

- o retorno atualizado é aplicado ao modal;
- o chip passa a exibir Em atendimento;
- os botões são recalculados;
- a lista Appointment/LIST é invalidada;
- a agenda pode buscar os dados novamente;
- não há toast de sucesso obrigatório que substitua o estado real.

### Erro de transição

Se a API retornar conflito porque o status já mudou:

- appointmentStatusErrorMessage traduz a falha;
- o modal permanece aberto;
- o status apresentado continua sendo o objeto atualmente conhecido;
- o botão de início não é artificialmente marcado como concluído;
- a próxima consulta reconcilia o valor real.

### Erro de prazo de falta

Se o agendamento estiver atrasado além dos dez minutos sem início:

- o back-end pode atualizar para FALTA;
- o PATCH de ATENDENDO é rejeitado;
- o front mostra a mensagem de domínio;
- o agendamento não é apresentado como Em atendimento.

### Reabertura ou consulta posterior

O front não persiste estado de atendimento no localStorage. A fonte é:

- resposta do PATCH;
- consulta GET da agenda;
- consulta de detalhes quando disponível;
- cache RTK Query invalidado após mutação.

## 12. Acessibilidade

A implementação preserva:

- nome acessível Iniciar atendimento;
- nome do modal Detalhes do agendamento;
- texto Status do atendimento;
- rótulo textual Em atendimento;
- descrição Atendimento em andamento na legenda;
- descrição Atendimento realizado para Atendida;
- aria-label do card com paciente, serviço, hora e estado;
- data-status técnico para integração e diagnóstico;
- disabled real dos botões após mudança de estado;
- mensagem de erro com role="alert";
- foco e fechamento do diálogo conforme o primitivo Radix existente.

A cor azul é informação complementar. O estado continua disponível por texto,
atributo e anúncio assistivo.

## 13. Arquivos alterados

| Arquivo | Responsabilidade |
| --- | --- |
| [src/features/appointments/components/appointment-details-dialog.tsx](../src/features/appointments/components/appointment-details-dialog.tsx) | Renomeia o botão e apresenta ATENDENDO como Em atendimento. |
| [src/components/Card/CardPatient/cardPatient.tsx](../src/components/Card/CardPatient/cardPatient.tsx) | Atualiza mapa visual do card compartilhado/legado. |
| [src/features/appointments/pages/appointments-page.tsx](../src/features/appointments/pages/appointments-page.tsx) | Usa azul para ATENDENDO, rótulo Em atendimento e quinto item da legenda. |
| [src/globals.css](../src/globals.css) | Registra o token appointment-blue. |
| [src/features/appointments/__tests__/appointment-details-dialog.integration.test.tsx](../src/features/appointments/__tests__/appointment-details-dialog.integration.test.tsx) | Atualiza testes de ação, sucesso, erro e bloqueio. |
| [src/features/appointments/__tests__/appointments-page.integration.test.tsx](../src/features/appointments/__tests__/appointments-page.integration.test.tsx) | Verifica status técnico, classes, legenda e layout. |
| [src/features/appointments/README.md](../src/features/appointments/README.md) | Documenta vocabulário, PATCH, conclusão pelo back-end e cinco estados. |
| [src/@types/appointment.ts](../src/@types/appointment.ts) | Contrato já existente; não recebeu novo enum. |
| [src/features/appointments/api/appointments.ts](../src/features/appointments/api/appointments.ts) | Mutation já existente; endpoint/payload não foram alterados. |

## 14. Testes do front-end

### 14.1 Modal: sucesso

O teste passou a procurar o novo nome:

~~~tsx
await user.click(
  screen.getByRole('button', { name: /iniciar atendimento/i }),
)

await waitFor(() =>
  expect(apiScenario.statusUpdateRequests).toHaveLength(1),
)

const dialog = screen.getByRole('dialog', {
  name: /detalhes do agendamento/i,
})

expect(within(dialog).getByText('Em atendimento')).toBeVisible()
expect(
  screen.getByRole('button', { name: /cancelar agendamento/i }),
).toBeDisabled()
expect(
  screen.getByRole('button', { name: /iniciar atendimento/i }),
).toBeDisabled()
~~~

Esse cenário confirma simultaneamente:

- texto novo;
- PATCH executado;
- retorno ATENDENDO aplicado;
- texto Em atendimento renderizado;
- início bloqueado;
- cancelamento bloqueado.

### 14.2 Modal: erro recuperável

O teste de erro mantém o modal aberto, verifica o alerta e confirma que o botão
continua disponível quando a API não confirmou a transição. Isso impede
atualização otimista falsa.

### 14.3 Modal: estado já iniciado ou finalizado

Os cenários verificam que:

- ATENDENDO aberto diretamente não permite novo início;
- FINALIZADO aberto diretamente não permite novo início;
- cancelamento permanece bloqueado;
- o texto correto é apresentado.

### 14.4 Agenda: token e status

A suíte da agenda verifica o mapeamento:

~~~tsx
[
  ['ATENDENDO', 'bg-appointment-blue', 'text-white'],
  ['FINALIZADO', 'bg-appointment-green', 'text-white'],
]
~~~

Também verifica:

~~~tsx
expect(card).toHaveAttribute('data-status', 'ATENDENDO')
expect(legend).toHaveTextContent('Em atendimento')
expect(legend).toHaveTextContent('Atendimento em andamento')
expect(legend.querySelectorAll('li')).toHaveLength(5)
~~~

Os testes da tarja fixa e do inset de 4px continuam presentes porque a agenda
atual combina a change visual anterior com a inclusão do quinto status.

## 15. Verificações executadas

| Verificação | Resultado |
| --- | --- |
| Testes direcionados de modal e agenda | Aprovados no ciclo da change. |
| Testes direcionados de agenda/hora corrente | 12 testes aprovados no ciclo da change. |
| Suíte front-end serializada | 33 arquivos e 215 testes aprovados com maxWorkers=1. |
| npm run lint | Aprovado. |
| npm run build | Aprovado; permanece o alerta conhecido de chunk grande do Vite. |
| openspec validate iniciar-atendimento-e-finalizacao-automatica --strict | Aprovado. |

A inspeção visual manual em navegador não foi executada nesta sessão porque não
havia navegador disponível no ambiente de automação. Os comportamentos
observáveis foram cobertos por testes de DOM, classes, atributos, mensagens,
habilitação dos botões e integração da mutation.

## 16. Como reproduzir

Na raiz do front-end:

~~~bash
npm install
npm run lint
npm run build

npm run test -- \
  src/features/appointments/__tests__/appointment-details-dialog.integration.test.tsx \
  src/features/appointments/__tests__/appointments-page.integration.test.tsx \
  --reporter=dot --silent --maxWorkers=1

npm run test -- \
  src/features/appointments/__tests__/current-hour-action.integration.test.tsx \
  src/features/appointments/__tests__/appointments-page.integration.test.tsx \
  --reporter=dot --silent --maxWorkers=1

npm run test -- --reporter=dot --silent --maxWorkers=1

openspec validate iniciar-atendimento-e-finalizacao-automatica --strict
~~~

Para validar manualmente o contrato do início:

~~~text
PATCH /api/appointments/{id}/status
Content-Type: application/json

{ "status": "ATENDENDO" }
~~~

Para validar a apresentação:

~~~text
AGENDADO   -> Aguardando atendimento
ATENDENDO  -> Em atendimento
FINALIZADO  -> Atendida
~~~

## 17. Rollback seguro

O rollback do front-end deve ser seletivo:

1. restaurar o rótulo Iniciar agendamento somente se a mudança de vocabulário
   precisar ser revertida;
2. restaurar Atendimento iniciado somente se o contrato visual antigo ainda
   for intencional;
3. remover o token appointment-blue e suas referências;
4. remover o quinto item da legenda e retornar a grade larga para quatro grupos;
5. manter qualquer alteração da change anterior que não pertença ao status.

Não se deve usar git reset --hard ou restaurar todos os arquivos, porque a
árvore também contém a change refinar-agendamento-pacotes-e-legenda e outras
alterações de trabalho.

A reversão do front-end não desfaz automaticamente uma finalização já feita no
back-end. FINALIZADO é persistido pela API e não deve ser convertido para
ATENDENDO pelo navegador.

## 18. Conclusão

A implementação de front-end entrega o vocabulário e o feedback corretos para
o ciclo de atendimento:

- o usuário inicia pelo botão Iniciar atendimento;
- o comando técnico continua sendo ATENDENDO;
- a resposta confirmada aparece como Em atendimento;
- o estado em andamento usa azul e não se confunde com Atendida;
- o card e a legenda apresentam os cinco grupos;
- o front não faz conclusão local;
- após o monitor do back-end concluir, FINALIZADO aparece como Atendida;
- a UI não oferece início ou cancelamento para um atendimento já iniciado ou
  finalizado;
- contratos, autorização, persistência e tempo continuam sob autoridade da
  API.

A distinção entre valor técnico e texto de interface é a parte central desta
change e deve ser mantida em qualquer evolução futura.
