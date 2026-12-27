# Spec Delta

## ADDED Requirements

### Requirement: Datas da prévia de pacote usam o padrão pt-BR

A prévia de contratação por pacote MUST apresentar suas datas em formato
pt-BR, sem expor a representação ISO usada pelo contrato técnico.

#### Scenario: Resumo da prévia

- **WHEN** uma prévia válida informar primeira e última data
- **THEN** o resumo MUST exibir cada data no padrão `dd/mm/aaaa`

#### Scenario: Lista de sessões

- **WHEN** a prévia válida listar as sessões calculadas
- **THEN** cada sessão MUST exibir sua data no padrão `dd/mm/aaaa`, mantendo o
  horário local no formato `HH:mm`

#### Scenario: Dados técnicos permanecem estáveis

- **WHEN** a pessoa gerar ou confirmar uma prévia
- **THEN** os valores enviados ao contrato MUST continuar usando os formatos
  técnicos existentes, sem converter a apresentação em um novo payload

### Requirement: Campo de data inicial usa entrada controlada pt-BR

O campo editável `Data inicial` do agendamento por pacote MUST apresentar e
aceitar a data civil no formato `dd/MM/yyyy`, com máscara e validação de
calendário. O estado técnico e os contratos MUST continuar usando a string ISO
`yyyy-MM-dd`.

#### Scenario: Data inicial recebida do fluxo

- **WHEN** o diálogo abrir com `defaultDate` ou `initialSlot.date` em ISO
- **THEN** o campo MUST exibir a mesma data na ordem `dd/MM/yyyy`, sem alterar
  o valor ISO usado pela lógica do diálogo

#### Scenario: Digitação de data válida

- **WHEN** a pessoa digitar uma data válida no formato `dd/MM/yyyy`
- **THEN** o campo MUST manter as barras visíveis e o próximo preview MUST
  receber a data convertida para `yyyy-MM-dd`

#### Scenario: Data inválida ou incompleta

- **WHEN** a pessoa informar uma data incompleta ou impossível, como
  `31/02/2026`
- **THEN** o diálogo MUST indicar a entrada inválida e MUST impedir que essa
  string seja enviada como data técnica para a API

### Requirement: A indicação de hoje depende da data corrente

A agenda MUST distinguir a data corrente da data selecionada para navegação;
somente a coluna cuja data é hoje pode receber a indicação `Hoje` e a tarja
verde de hoje.

#### Scenario: Semana que contém hoje

- **WHEN** a semana exibida contiver a data corrente
- **THEN** somente a coluna dessa data MUST exibir `Hoje` e a tarja verde de
  hoje

#### Scenario: Semana anterior ou posterior

- **WHEN** a pessoa navegar para uma semana que não contenha a data corrente
- **THEN** nenhuma coluna da semana exibida MUST exibir `Hoje` ou receber a
  tarja verde de hoje, mesmo que uma data da semana esteja selecionada

#### Scenario: Seleção de outra data na semana atual

- **WHEN** a pessoa selecionar uma data diferente de hoje dentro da semana
  atual
- **THEN** a seleção da data MUST permanecer distinguível, mas não pode
  transferir a indicação `Hoje` nem a tarja verde para a coluna selecionada

### Requirement: A grade horizontal atravessa também a coluna de hoje

As linhas de grade horária MUST permanecer visíveis em todas as colunas da
matriz, inclusive na coluna correspondente à data corrente e quando ela também
estiver selecionada.

#### Scenario: Hoje na semana exibida

- **WHEN** a matriz renderizar a coluna do dia atual
- **THEN** cada linha horária MUST manter seu divisor horizontal visível nessa
  coluna, com a mesma continuidade visual dos demais dias

#### Scenario: Hoje também está selecionado

- **WHEN** a data selecionada for a data corrente
- **THEN** o destaque de seleção MUST coexistir com a grade horizontal sem
  ocultar ou remover os divisores horários

#### Scenario: Semana sem hoje

- **WHEN** a pessoa visualizar uma semana anterior ou posterior
- **THEN** a grade MUST continuar visível normalmente em todas as colunas da
  semana, sem depender da presença de uma coluna de hoje

### Requirement: Célula elegível apresenta ação visual no hover

Uma célula de dia/hora livre, futura e disponível para agendamento MUST
apresentar uma affordance visual de ação quando receber hover ou foco, sem
remover o botão acessível que abre o fluxo de Agendamento de Pacotes.

#### Scenario: Hover em célula livre

- **WHEN** a pessoa posicionar o mouse sobre uma célula livre e futura
- **THEN** a célula MUST exibir um botão visual de ação, com contraste
  suficiente para ser percebido sobre o fundo da grade

#### Scenario: Foco por teclado

- **WHEN** a pessoa navegar até a célula livre usando o teclado
- **THEN** a mesma affordance visual MUST permanecer visível junto com o foco
  do botão

#### Scenario: Célula indisponível

- **WHEN** a célula estiver ocupada, passada, carregando ou em erro
- **THEN** a affordance de ação MUST não ser apresentada e o comportamento
  existente de cartões e da hora corrente MUST permanecer inalterado

### Requirement: Borda de hover permanece inteira sobre a grade e cartões

O destaque de hover da combinação dia/hora MUST ser desenhado em uma camada
independente da célula, acima dos divisores da grade e dos cartões, para manter
as quatro bordas visíveis sem deslocar conteúdo ou bloquear interações.

#### Scenario: Hover sobre uma célula livre

- **WHEN** a pessoa posicionar o mouse sobre uma célula livre e futura
- **THEN** a borda roxa MUST aparecer nos lados superior, inferior, esquerdo e
  direito da célula

#### Scenario: Hover sobre cartão que ocupa a célula

- **WHEN** a pessoa posicionar o mouse sobre um cartão de agendamento
- **THEN** o destaque da célula correspondente MUST continuar com as quatro
  bordas visíveis, sem ficar parcialmente atrás do cartão

#### Scenario: Saída do hover

- **WHEN** o cursor deixar a célula ou o cartão
- **THEN** a borda roxa MUST ser removida e a grade horizontal MUST voltar a ser
  o divisor visível da matriz
