# Proposal

## Why

O fluxo de detalhes já envia `ATENDENDO` ao iniciar um agendamento, mas a
interface ainda chama a ação de `Iniciar agendamento` e apresenta o estado como
`Atendimento iniciado`. Isso não diferencia visualmente o atendimento em curso
do atendimento concluído e não acompanha a tarja de status solicitada.

## What Changes

- Renomear a ação para `Iniciar atendimento`, mantendo o comando existente
  `PATCH /api/appointments/{id}/status` com `ATENDENDO`.
- Apresentar `ATENDENDO` como `Em atendimento` no modal, nos cartões e na
  legenda da agenda.
- Adicionar uma cor/tarja própria para `Em atendimento`, separada de
  `Atendida`, `Aguardando atendimento`, `Cancelado` e `Falta`.
- Continuar tratando a resposta da API como fonte de verdade: depois que o
  backend alterar `ATENDENDO` para `FINALIZADO`, a agenda e o modal devem
  apresentar `Atendida` e impedir o início novamente.
- Atualizar testes e documentação do módulo com os rótulos e estados
  observáveis.

O valor técnico persistido continua sendo `ATENDENDO`; `Em atendimento` é o
rótulo de apresentação. A conclusão automática após 55 minutos pertence à
change correspondente do backend e não será implementada por um timer no
frontend.

## Capabilities

### Modified Capabilities

- `weekly-appointments`: alinhar a apresentação do novo estado em atendimento,
  a legenda e o modal de detalhes.

## Impact

- Frontend: modal de detalhes, cartões da matriz, legenda, tokens de cor,
  testes de integração e README da feature de agendamentos.
- Contratos HTTP: nenhum endpoint ou payload novo; o comando continua usando
  `ATENDENDO` e o retorno pode trazer `FINALIZADO` após a reconciliação do
  backend.
- Dados, autorização e regras de transição: permanecem sob autoridade da API.

## Fora de escopo

- Criar o valor persistido `EM_ATENDIMENTO` ou migrar o enum da API.
- Criar endpoint de conclusão manual, timer de 55 minutos ou regra de
  autorização no frontend.
- Alterar o fluxo de pacotes, a duração do atendimento ou as regras de falta.
