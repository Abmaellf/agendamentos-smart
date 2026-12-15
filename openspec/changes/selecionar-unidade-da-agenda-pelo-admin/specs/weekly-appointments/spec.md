# Spec Delta

## ADDED Requirements

### Requirement: A agenda do administrador inicia na unidade da sessão

A agenda de `ADMIN` MUST usar `activeUnitId` como seleção inicial quando essa unidade constar no catálogo autorizado da sessão. O seletor MUST oferecer somente as unidades retornadas para a clínica autenticada e MUST identificar a unidade cujos agendamentos estão visíveis.

#### Scenario: Unidade inicial disponível

- **WHEN** um `ADMIN` abrir a agenda e `activeUnitId` estiver entre as unidades retornadas pela API
- **THEN** essa unidade MUST aparecer selecionada e a agenda MUST consultar seus agendamentos para o período exibido

#### Scenario: Unidade da sessão indisponível no catálogo

- **WHEN** o catálogo autorizado for carregado e não incluir `activeUnitId`
- **THEN** a interface MUST informar que a unidade inicial não está disponível e MUST não substituir silenciosamente a seleção por outra unidade

#### Scenario: Catálogo indisponível

- **WHEN** a consulta de unidades falhar
- **THEN** o seletor MUST informar o erro e oferecer nova tentativa, MUST impedir a troca de unidade até obter o catálogo e MUST não apresentar outra unidade como selecionada

### Requirement: A troca de unidade atualiza a agenda visível

Ao selecionar outra unidade autorizada, a agenda de `ADMIN` MUST consultar os agendamentos dessa unidade para o período atualmente selecionado, manter a data e identificar o novo contexto. A interface MUST não apresentar registros ou ações pendentes da unidade anterior como pertencentes à nova unidade.

#### Scenario: Administrador troca de unidade

- **WHEN** o `ADMIN` selecionar outra unidade disponível
- **THEN** a agenda MUST consultar essa unidade para o período exibido, MUST manter a data selecionada e MUST mostrar o nome da nova unidade como contexto da agenda

#### Scenario: Resposta anterior chega depois da troca

- **WHEN** a resposta da consulta da unidade anterior chegar após a pessoa escolher outra unidade
- **THEN** a agenda MUST não renderizar esses agendamentos no contexto da unidade recém-selecionada

#### Scenario: Unidade selecionada sem agendamentos

- **WHEN** a consulta da unidade selecionada retornar vazia
- **THEN** a agenda MUST mostrar o estado vazio para essa unidade e o período exibido

#### Scenario: Falha ao carregar a nova unidade

- **WHEN** a consulta de agendamentos da unidade recém-selecionada falhar
- **THEN** a agenda MUST informar a falha e permitir nova tentativa para essa mesma unidade, sem mostrar os agendamentos da unidade anterior

#### Scenario: Ação iniciada na agenda após a troca

- **WHEN** o `ADMIN` iniciar uma ação disponível sobre a agenda da nova unidade
- **THEN** a ação MUST usar somente o agendamento ou contexto da unidade exibida e MUST não operar sobre uma seleção pendente da unidade anterior

### Requirement: A seleção da agenda não amplia o acesso da sessão

O controle de unidade MUST respeitar o papel e o catálogo autorizados pela API. Uma sessão `BASIC` MUST continuar consultando somente sua `activeUnitId`; a API MUST validar o `unitId` solicitado segundo a clínica e a identidade autenticadas.

#### Scenario: Usuário básico abre a agenda

- **WHEN** uma pessoa `BASIC` abrir `/appointments`
- **THEN** a agenda MUST consultar a unidade autorizada da sessão e MUST não oferecer troca de unidade

#### Scenario: Identificador de unidade fora do escopo

- **WHEN** uma requisição de agenda informar um `unitId` que não pertence ao escopo da pessoa autenticada
- **THEN** a API MUST impedir a exposição dos agendamentos dessa unidade e a interface MUST não apresentar esses dados como resultado da seleção
