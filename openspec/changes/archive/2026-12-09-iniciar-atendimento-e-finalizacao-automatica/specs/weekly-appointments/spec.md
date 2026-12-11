# Spec Delta

## MODIFIED Requirements

### Requirement: O modal apresenta o estado inicial e a ação de início

O modal MUST mapear `AGENDADO` para `Aguardando atendimento`, selecionar esse
estado por padrão e oferecer a ação `Iniciar atendimento` para solicitar a
transição para `ATENDENDO`.

#### Scenario: Agendamento aguardando atendimento

- **WHEN** o modal for aberto para um agendamento com status `AGENDADO`
- **THEN** `Aguardando atendimento` MUST estar ativo, `Iniciar atendimento`
  MUST estar habilitado e `Cancelar agendamento` MUST estar habilitado

#### Scenario: Iniciar atendimento

- **WHEN** a pessoa acionar `Iniciar atendimento` e a API confirmar a
  transição
- **THEN** o status MUST ser `ATENDENDO`, a interface MUST comunicar
  `Em atendimento`, o controle de início MUST ficar indisponível e o
  cancelamento MUST ficar desabilitado

#### Scenario: Atendimento concluído pela API

- **WHEN** uma consulta retornar o agendamento com status `FINALIZADO`
- **THEN** o modal MUST comunicar `Atendida`, MUST impedir o início e MUST
  manter o cancelamento desabilitado

#### Scenario: Status já iniciado ou finalizado

- **WHEN** o agendamento for aberto com status `ATENDENDO` ou `FINALIZADO`
- **THEN** o modal MUST refletir o status retornado, MUST impedir o início
  novamente e MUST manter o cancelamento desabilitado

## ADDED Requirements

### Requirement: A agenda diferencia atendimento em andamento de atendimento concluído

A agenda MUST apresentar `ATENDENDO` como `Em atendimento` com uma tarja/cor
própria, diferente de `FINALIZADO`/`Atendida`, e MUST preservar o valor técnico
retornado pela API no atributo de status.

#### Scenario: Cartão em atendimento

- **WHEN** a matriz renderizar um agendamento com status `ATENDENDO`
- **THEN** o cartão MUST ter `data-status="ATENDENDO"`, MUST exibir
  `Em atendimento` quando o status for anunciado e MUST usar a apresentação
  visual própria do estado em andamento

#### Scenario: Cartão atendido

- **WHEN** a matriz renderizar um agendamento com status `FINALIZADO`
- **THEN** o cartão MUST ter `data-status="FINALIZADO"`, MUST usar o rótulo
  `Atendida` e MUST manter a apresentação visual de conclusão

### Requirement: A legenda explica os cinco estados da agenda

A legenda inferior MUST apresentar cinco grupos de cor, rótulo e descrição:
amarelo `Aguardando atendimento` / `Paciente agendado`; a cor própria de
andamento `Em atendimento` / `Atendimento em andamento`; verde `Atendida` /
`Atendimento realizado`; grafite `Cancelado` / `Agendamento cancelado`; e
vermelho `Falta` / `Paciente não compareceu`. Cada grupo MUST manter a
informação textual disponível independentemente da percepção da cor.

#### Scenario: Legenda com atendimento em andamento

- **WHEN** a agenda renderizar a legenda
- **THEN** MUST existir um grupo acessível com `Em atendimento` e
  `Atendimento em andamento`, distinto do grupo `Atendida`

#### Scenario: Acessibilidade dos grupos

- **WHEN** uma pessoa navegar pela legenda usando tecnologia assistiva
- **THEN** cada grupo MUST ser anunciado com estado e descrição, sem depender
  somente da cor ou de uma abreviação

## REMOVED Requirements

### Requirement: A ação usa o rótulo `Iniciar agendamento` e `ATENDENDO` é exibido como `Atendimento iniciado`

**Reason**: A linguagem deve distinguir o início do atendimento do estado de
atendimento em andamento solicitado pela operação.

**Migration**: Consumidores visuais devem usar `Iniciar atendimento` e
`Em atendimento`; o valor técnico `ATENDENDO` permanece compatível.
