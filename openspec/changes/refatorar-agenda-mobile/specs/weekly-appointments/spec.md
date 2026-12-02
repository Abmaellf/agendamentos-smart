# Spec Delta

## MODIFIED Requirements

### Requirement: A agenda consulta e apresenta uma semana útil

A agenda MUST manter a grade de cinco dias úteis em viewport ampla e, em viewport móvel/compacta, MUST consultar e apresentar somente o dia selecionado, com a régua horária da agenda e os estados de carregamento, erro, vazio e dados.

#### Scenario: Semana sem agendamentos

- **WHEN** a consulta do intervalo aplicável retornar uma lista vazia
- **THEN** a agenda MUST informar que não existem agendamentos no intervalo exibido, identificando a semana no desktop ou o dia selecionado no mobile

#### Scenario: Mudança de semana

- **WHEN** a pessoa selecionar outra data ou usar a navegação temporal disponível na viewport
- **THEN** a agenda MUST consultar ou reutilizar os dados do intervalo correspondente, atualizar a data selecionada e destacar o período exibido

#### Scenario: Grade horária semanal

- **WHEN** a agenda for renderizada em viewport ampla
- **THEN** MUST exibir colunas de segunda a sexta-feira e uma régua lateral com `07:00`, cada hora subsequente e o limite `20:00`, fazendo as linhas atravessarem as cinco colunas

#### Scenario: Grade horária em viewport mobile

- **WHEN** a agenda for renderizada em viewport móvel/compacta
- **THEN** MUST exibir uma única coluna correspondente à data selecionada, sem as demais colunas da semana, preservando os cartões e a régua de horários dessa data

### Requirement: O cabeçalho da agenda comunica a identidade e o contexto da tela

A página de agendamentos MUST comunicar o título e o contexto da agenda; em viewport ampla, MUST manter o bloco verde com ícone de calendário, e em viewport mobile MUST priorizar o título e o contexto sem o bloco decorativo grande.

#### Scenario: Exibição do cabeçalho conforme a referência

- **WHEN** a pessoa acessar a rota de agendamentos em viewport ampla
- **THEN** a interface MUST exibir o ícone de calendário em bloco verde arredondado, o título `Agendamentos` e o subtítulo semanal

#### Scenario: Exibição do cabeçalho em viewport mobile

- **WHEN** a pessoa acessar a rota de agendamentos em viewport móvel/compacta
- **THEN** a interface MUST exibir `Agendamentos` e um contexto textual coerente com a agenda de um único dia, sem reservar espaço para o bloco decorativo grande do calendário

### Requirement: O menu central identifica a visualização semanal ativa

O cabeçalho MUST apresentar o seletor `Semana`/`Dia`/`Lista` somente em viewport ampla, mantendo `Semana` ativa; em viewport mobile, esse seletor MUST ser omitido porque a agenda já apresenta um único dia.

#### Scenario: Semana é a opção ativa

- **WHEN** a agenda semanal for renderizada em viewport ampla
- **THEN** `Semana` MUST ter indicação visual e programática de opção ativa, enquanto `Dia` e `Lista` MUST permanecer visíveis como opções ainda não implementadas

#### Scenario: Opções futuras não alteram a agenda entregue

- **WHEN** a pessoa interagir com `Dia` ou `Lista` em viewport ampla enquanto os modos correspondentes não estiverem implementados
- **THEN** a interface MUST manter a agenda semanal, a rota atual e os dados consultados, sem iniciar chamada HTTP ou operação de domínio nova

#### Scenario: Seletor omitido em viewport mobile

- **WHEN** a agenda for renderizada em viewport móvel/compacta
- **THEN** `Semana`, `Dia` e `Lista` MUST não ser apresentados nem permanecer no fluxo de foco, e a agenda MUST continuar mostrando o dia selecionado

### Requirement: O cabeçalho da agenda permanece utilizável em telas estreitas

O cabeçalho MUST preservar leitura e interação em viewport estreita, sem rolagem horizontal causada por controles ocultos ou por sua composição responsiva.

#### Scenario: Cabeçalho em viewport estreita

- **WHEN** a página de agendamentos for exibida em uma tela estreita
- **THEN** o título, o contexto, a data selecionada e os controles de navegação diária MUST permanecer acessíveis, sem sobreposição ou espaço reservado para a pesquisa, `Hoje`, `Agendar` ou o seletor de visualização removidos

#### Scenario: Cabeçalho não altera o desktop

- **WHEN** a página for exibida em viewport ampla
- **THEN** os controles de pesquisa, data, ações de agendamento e visualização MUST conservar sua composição desktop definida pela agenda

### Requirement: O cabeçalho das colunas comunica o dia e a data

Em viewport ampla, cada coluna da semana MUST exibir o dia, a data e o indicador visual de calendário; em viewport mobile, a única coluna MUST exibir a data selecionada e seu estado de dia atual.

#### Scenario: Colunas de segunda a sexta

- **WHEN** a agenda semanal for renderizada em viewport ampla
- **THEN** MUST exibir as colunas na ordem `Segunda`, `Terça`, `Quarta`, `Quinta` e `Sexta`, cada uma com seu dia e data correspondentes

#### Scenario: Dia único em viewport mobile

- **WHEN** a agenda for renderizada em viewport móvel/compacta
- **THEN** MUST exibir somente o nome do dia e a data selecionada, sem cabeçalhos das demais datas da semana

#### Scenario: Dia atual destacado

- **WHEN** a data exibida corresponder à data atual
- **THEN** a coluna ou o cabeçalho do dia MUST apresentar destaque visual e o indicador textual `Hoje`, sem transformar o indicador em um botão de retorno

### Requirement: A legenda explica as cores dos estados da agenda

A agenda MUST disponibilizar explicação textual das cores dos estados sem depender somente da cor; em viewport mobile, essa explicação MUST ser acionada por um botão `Status` recolhido por padrão e, quando aberta, MUST apresentar os cinco grupos visuais dos cartões.

#### Scenario: Legenda da referência visual

- **WHEN** a agenda for renderizada em viewport ampla
- **THEN** a legenda desktop MUST permanecer visível e expandida conforme o layout vigente, com rótulos e descrições textuais associados às cores dos cartões

#### Scenario: Status recolhido em viewport mobile

- **WHEN** a agenda for renderizada em viewport móvel/compacta
- **THEN** MUST exibir um botão nomeado `Status`, MUST manter a lista de cores fechada inicialmente e MUST não ocupar o rodapé com a legenda expandida

#### Scenario: Lista de status aberta

- **WHEN** a pessoa acionar o botão `Status` no mobile
- **THEN** MUST abrir uma lista suspensa contendo cor, rótulo e descrição para `Aguardando atendimento` em amarelo (`AGENDADO` e `REAGENDADO`), `Em atendimento` em azul (`ATENDENDO`), `Atendida` em verde (`FINALIZADO`), `Cancelado` em grafite (`CANCELADO`) e `Falta` em vermelho (`FALTA`)

#### Scenario: Acessibilidade da legenda

- **WHEN** a pessoa pressionar `Escape`, clicar fora ou acionar novamente o botão `Status`
- **THEN** a lista MUST fechar, o foco MUST retornar ao acionador quando aplicável, os itens MUST ser alcançáveis por teclado e a interação MUST não alterar agendamentos nem iniciar chamadas HTTP

### Requirement: A matriz permanece utilizável em telas estreitas

Em viewport mobile, a agenda MUST preservar a régua horária, a identificação do único dia e a leitura dos cartões, sem permitir que a legenda ou a rolagem horizontal esconda o conteúdo interativo.

#### Scenario: Grade em viewport estreita

- **WHEN** a agenda for exibida em viewport móvel/compacta
- **THEN** a régua, o cabeçalho da data selecionada e os cartões dessa data MUST continuar acessíveis e identificáveis, sem renderizar as outras colunas da semana

#### Scenario: Régua de horários afixada

- **WHEN** a pessoa rolar horizontalmente a matriz mobile ou consultar cartões em uma faixa que exija rolagem
- **THEN** a régua de horários MUST permanecer afixada na lateral da área da agenda, com fundo opaco e largura estável, sem cobrir o conteúdo dos cartões nem perder seus rótulos

#### Scenario: Lista de status não cobre a agenda

- **WHEN** a lista de status estiver aberta em uma viewport estreita
- **THEN** o conteúdo MUST permanecer dentro da área visível ou permitir rolagem controlada, sem cortar rótulos, foco, cartões ou a régua de horários

## ADDED Requirements

### Requirement: O topbar da agenda mobile omite ações de baixa prioridade

Na rota de agendamentos e em viewport móvel/compacta, a interface MUST ocultar somente as ações explicitamente removidas para esse contexto, preservando as demais ações globais autorizadas.

#### Scenario: Ações removidas no mobile

- **WHEN** uma pessoa autenticada abrir a agenda em viewport móvel/compacta
- **THEN** a pesquisa global, o botão `Hoje`, o botão manual `Agendar` e o seletor `Semana`/`Dia`/`Lista` MUST não ser exibidos nem participar do fluxo de foco, enquanto `Agendamento de Pacotes`, notificações, perfil e menu lateral MUST permanecer acessíveis conforme a sessão

#### Scenario: Ações preservadas fora do mobile

- **WHEN** a mesma agenda for aberta em viewport ampla
- **THEN** a pesquisa global, `Hoje`, `Agendar` e o seletor de visualização MUST permanecer disponíveis com o comportamento atual

### Requirement: A navegação mobile desloca um dia por vez

Na agenda mobile, a data inicial e os controles de navegação MUST operar sobre dias corridos, sem alterar a navegação semanal usada em viewport ampla.

#### Scenario: Abertura no dia atual

- **WHEN** a pessoa abrir a agenda mobile sem uma data previamente selecionada
- **THEN** a interface MUST selecionar a data atual, exibir somente esse dia e, quando houver dados, apresentar os agendamentos correspondentes ao intervalo do dia

#### Scenario: Avançar ou voltar um dia

- **WHEN** a pessoa acionar o controle de dia anterior ou próximo dia
- **THEN** a data selecionada MUST avançar ou retroceder exatamente um dia, o cabeçalho MUST atualizar o nome/data e a coluna MUST mostrar os cartões da nova data sem exibir outra coluna simultaneamente

#### Scenario: Seleção direta de data

- **WHEN** a pessoa escolher uma data pelo controle de calendário mobile
- **THEN** a agenda MUST atualizar a data selecionada e apresentar somente a coluna daquela data, mantendo os controles de navegação diária disponíveis

### Requirement: O topo mobile da agenda organiza as ações prioritárias

Na rota de agendamentos e em viewport móvel/compacta, o topo MUST separar as ações prioritárias da navegação de data, preservando a leitura sem rolagem horizontal.

#### Scenario: Faixas do topo mobile

- **WHEN** uma pessoa autenticada abrir a agenda em viewport móvel/compacta
- **THEN** a interface MUST manter o menu lateral, notificações, perfil e `Agendamento de Pacotes` acessíveis na faixa de ações, e MUST apresentar a navegação de data em uma faixa própria, sem sobreposição ou rolagem horizontal

#### Scenario: Elementos da referência que não pertencem ao escopo

- **WHEN** a agenda mobile for renderizada conforme a referência visual
- **THEN** a interface MUST não adicionar o botão `Agendar atendimento`, o painel `Sugestão de resolução (mobile)`, o bloco decorativo grande do calendário, a pesquisa global, `Hoje`, o botão manual `Agendar` ou o seletor `Semana`/`Dia`/`Lista`

#### Scenario: Composição desktop preservada

- **WHEN** a agenda for exibida em viewport ampla
- **THEN** a interface MUST manter a composição desktop vigente das ações, do cabeçalho e da navegação de data

### Requirement: A régua mobile usa uma faixa lateral compacta

Em viewport móvel/compacta, a régua de horários MUST permanecer afixada na lateral esquerda e ocupar somente a largura estável necessária para ler seus horários.

#### Scenario: Largura reduzida sem perda de leitura

- **WHEN** a agenda mobile exibir a matriz horária
- **THEN** a régua MUST usar uma faixa lateral compacta, manter `07:00`, as horas intermediárias e `20:00` legíveis, e reservar o restante da largura para os cartões

#### Scenario: Rolagem da matriz

- **WHEN** a pessoa rolar a matriz horizontal ou verticalmente
- **THEN** a régua MUST permanecer alinhada à lateral esquerda da área visível, com fundo opaco e prioridade visual suficiente para não ser coberta, sem esconder a área interativa dos cartões

### Requirement: A ação Iniciar todos permanece visível ao abrir a hora corrente

Ao abrir o acionador `+` da hora corrente, a agenda MUST apresentar a ação `Iniciar todos` integralmente visível e acionável, sem alterar dados até a confirmação.

#### Scenario: Ação aberta a partir do botão mais

- **WHEN** a pessoa acionar o botão circular `+` na hora corrente
- **THEN** `Iniciar todos` MUST aparecer próximo ao acionador, com o rótulo completo, foco acessível e sem ser cortado por cartões, células, bordas ou pela rolagem da matriz

#### Scenario: Ação próxima a uma borda da agenda

- **WHEN** o acionador `+` estiver próximo da primeira faixa, da última faixa ou da lateral visível da agenda
- **THEN** a superfície de `Iniciar todos` MUST ajustar sua posição dentro da área visível, permanecer totalmente legível e não cobrir a régua de horários nem impedir a interação com os cartões

#### Scenario: Abertura sem envio

- **WHEN** a pessoa apenas abrir ou fechar a ação pelo botão `+`
- **THEN** a interface MUST não iniciar chamada HTTP nem modificar o status de qualquer agendamento

### Requirement: O controle Status permanece arredondado e visível na agenda mobile

Em viewport móvel/compacta, o acionador `Status` MUST usar formato totalmente arredondado e permanecer visível na área da agenda durante a rolagem, sem transformar sua lista informativa em filtro.

#### Scenario: Controle persistente e recolhido

- **WHEN** a agenda mobile for exibida ou rolada
- **THEN** o botão `Status` MUST continuar acessível em uma posição fixa ou afixada da área visível da agenda, MUST permanecer recolhido inicialmente e MUST não cobrir a régua nem os cartões

#### Scenario: Lista informativa aberta

- **WHEN** a pessoa acionar o botão `Status`
- **THEN** a lista MUST abrir próxima ao controle, permanecer dentro da área visível ou permitir rolagem controlada, exibir os cinco grupos de status já definidos e não iniciar chamada HTTP nem alterar agendamentos
