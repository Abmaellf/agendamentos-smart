# Spec Delta

## Purpose

Define uma experiência clara, acessível e responsiva para iniciar uma
contratação por pacote, sem duplicar o contrato de domínio ou autorização.

## ADDED Requirements

### Requirement: A entrada de pacote é distinta da ação manual

O topbar MUST apresentar `Agendamento de Pacotes` como ação identificável e
separada de `Agendar` quando o fluxo estiver disponível para a sessão.

#### Scenario: Abrir o fluxo pelo topbar

- **WHEN** a pessoa ativar `Agendamento de Pacotes`
- **THEN** a interface MUST abrir um diálogo nomeado `Agendamento de Pacotes`,
  sem navegar para outra rota, e MUST manter a ação manual `Agendar` disponível
  como controle distinto

#### Scenario: Entrada em viewport estreita

- **WHEN** o topbar for exibido em uma viewport estreita
- **THEN** as ações de agendamento MUST continuar identificáveis e utilizáveis,
  sem criar rolagem horizontal ou ocultar o acesso ao fluxo de pacote

### Requirement: O diálogo organiza os campos na ordem da contratação

O diálogo MUST apresentar título, orientação e os campos de unidade, paciente,
pacote, data inicial, horário, profissional opcional e dias efetivos, com
dependências e obrigatoriedades identificáveis.

#### Scenario: Formulário inicial

- **WHEN** o diálogo for aberto
- **THEN** a pessoa MUST encontrar a unidade antes dos catálogos dependentes,
  paciente e pacote na mesma etapa, data e horário agrupados, profissional
  opcional e os dias efetivos abaixo desses campos

#### Scenario: Catálogo dependente sem unidade

- **WHEN** a unidade efetiva ainda não estiver definida
- **THEN** paciente, pacote, prévia e confirmação MUST permanecer indisponíveis
  e a interface MUST orientar a seleção da unidade primeiro

#### Scenario: Formulário em tela compacta

- **WHEN** o diálogo for exibido em uma viewport estreita
- **THEN** os campos MUST refluír para uma única coluna, permanecer dentro da
  área do diálogo e manter rótulos, foco e mensagens de erro acessíveis

### Requirement: O horário possui seleção visual clara

O campo de horário MUST permitir abrir uma lista ou grade de opções válidas,
mostrar o valor selecionado com destaque e manter a semântica de horário usada
pela contratação por pacote. As opções visíveis MUST ser somente horas inteiras
entre `07:00` e `20:00`, sem intervalos fracionados como `07:30` ou `08:30`.

#### Scenario: Abrir o seletor de horário

- **WHEN** a pessoa ativar o campo `Horário`
- **THEN** a interface MUST exibir opções selecionáveis em uma superfície
  associada ao campo, com a opção atualmente selecionada distinguível e sem
  apresentar opções de meia hora

#### Scenario: Horários somente em horas inteiras

- **WHEN** a lista de horários estiver aberta
- **THEN** MUST estar disponível `07:00`, `08:00` e os demais horários inteiros
  até `20:00`, e MUST não estar disponível `07:30`, `08:30` ou qualquer outro
  intervalo fracionado

#### Scenario: Trocar o horário antes da prévia

- **WHEN** a pessoa escolher outro horário
- **THEN** o campo MUST refletir o novo valor, a opção anterior MUST deixar de
  estar selecionada e uma prévia anterior MUST ser considerada desatualizada

### Requirement: A prévia é a ação primária do formulário

O diálogo MUST apresentar `Gerar prévia` como ação primária destacada e MUST
impedir a prévia enquanto faltar dado obrigatório, catálogo válido ou dia efetivo.

#### Scenario: Formulário incompleto

- **WHEN** faltar unidade, paciente, pacote, data, horário ou dia efetivo
- **THEN** `Gerar prévia` MUST permanecer indisponível e a interface MUST
  preservar os valores válidos já informados

#### Scenario: Gerar prévia válida

- **WHEN** todos os campos obrigatórios estiverem válidos e a pessoa ativar
  `Gerar prévia`
- **THEN** a interface MUST enviar uma única solicitação pelo contrato de
  prévia existente, comunicar carregamento e, em caso de sucesso, apresentar a
  programação calculada e `Confirmar agendamentos`

#### Scenario: Alterar dados após uma prévia

- **WHEN** a pessoa alterar unidade, paciente, pacote, data, horário,
  profissional ou dias efetivos após uma prévia
- **THEN** a prévia exibida MUST deixar de ser confirmável até ser recalculada,
  sem criar ou alterar agendamentos

### Requirement: A apresentação preserva confirmação e erros do contrato

O redesenho MUST manter a confirmação posterior, os estados de carregamento e
erro e a ausência de reserva durante a prévia.

#### Scenario: Confirmação após prévia

- **WHEN** a pessoa ativar `Confirmar agendamentos` para uma prévia ainda atual
- **THEN** a interface MUST usar o contrato de confirmação existente, impedir
  duplicidade durante o envio e fechar ou atualizar o diálogo somente após a
  resposta confirmada

#### Scenario: Erro de catálogo, prévia ou confirmação

- **WHEN** uma consulta ou mutação retornar erro
- **THEN** o diálogo MUST permanecer recuperável, informar o problema sem
  descartar os dados válidos e MUST não apresentar sucesso nem confirmação
  como concluídos
