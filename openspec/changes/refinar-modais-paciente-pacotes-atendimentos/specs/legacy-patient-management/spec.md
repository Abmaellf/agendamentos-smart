# Spec Delta

## ADDED Requirements

### Requirement: O detalhe do paciente apresenta hierarquia visual conforme a referência

O modal de detalhe MUST destacar o nome e a situação do paciente, organizar seus dados cadastrais em grupos legíveis e separar visualmente o histórico de pacotes e as ações finais, usando a identidade verde da aplicação.

#### Scenario: Detalhe com dados disponíveis

- **WHEN** uma pessoa abrir o detalhe de um paciente autorizado com dados cadastrais disponíveis
- **THEN** o modal MUST mostrar um cabeçalho verde com identificação visual, título “Detalhes do paciente”, nome em destaque e controle de fechamento; MUST apresentar código, situação textual, data de cadastro e unidades vinculadas em uma área de leitura separada da seção “Pacotes contratados”

#### Scenario: Ações conforme papel e situação

- **WHEN** uma pessoa `ADMIN` visualizar um paciente ativo
- **THEN** o rodapé MUST destacar “Editar paciente”, distinguir visualmente “Inativar paciente” como ação de cuidado e oferecer “Fechar”, sem alterar o efeito das ações existentes
- **WHEN** uma pessoa `ADMIN` visualizar um paciente inativo
- **THEN** o rodapé MUST oferecer “Ativar paciente” com rótulo e tratamento visual coerentes com a situação atual
- **WHEN** uma pessoa `BASIC` visualizar o detalhe
- **THEN** o modal MUST manter o fechamento disponível e MUST não apresentar ações de edição ou alteração de situação

#### Scenario: Campo cadastral ausente

- **WHEN** algum campo opcional do detalhe não estiver disponível na resposta autorizada
- **THEN** o modal MUST indicar a ausência de forma textual e MUST não preencher o campo com valores ilustrativos da referência

### Requirement: Contratações do paciente são apresentadas em cards legíveis

Cada contratação visível MUST ter um card individual destacado com identificação, dados históricos e uma ação “Ver atendimentos”. A mesma apresentação MUST ser usada no detalhe e na edição do paciente.

#### Scenario: Card de contratação

- **WHEN** a consulta de pacotes retornar uma contratação autorizada
- **THEN** o card MUST mostrar identificação visual de pacote, descrição histórica, data de contratação, unidade, quantidade de atendimentos contratados e a ação “Ver atendimentos” associada àquela contratação

#### Scenario: Várias contratações e paginação

- **WHEN** a página de histórico contiver mais de uma contratação
- **THEN** cada card MUST manter sua própria ação e o rodapé da seção MUST mostrar total de contratações, página atual e controles “Anterior” e “Próxima” com disponibilidade coerente com os metadados da API

#### Scenario: Descrição longa ou dado histórico indisponível

- **WHEN** a descrição de um pacote ocupar várias linhas ou algum dado de apresentação estiver ausente
- **THEN** o card MUST preservar a leitura e o acesso à sua ação, quebrar o texto sem sobreposição e indicar o dado ausente sem inventá-lo

### Requirement: O modal de atendimentos distingue visualmente os estados de cada atendimento

Ao acionar “Ver atendimentos” em um card, o modal somente de leitura MUST identificar a contratação e apresentar todos os atendimentos vinculados, com sequência, data, horário e status atual em texto e em tratamento visual distinto.

#### Scenario: Abertura a partir de um card

- **WHEN** a pessoa acionar “Ver atendimentos” de uma contratação
- **THEN** o modal MUST abrir com cabeçalho verde “Atendimentos do pacote”, descrição histórica da contratação e quantidade contratada informada pela API, sem substituir o contexto do paciente ou da página do histórico

#### Scenario: Lista com estados diferentes

- **WHEN** o detalhamento retornar atendimentos com `CANCELADO`, `AGENDADO`, `ATENDENDO`, `FINALIZADO` ou `FALTA`
- **THEN** cada atendimento MUST aparecer em uma linha própria, em ordem de sequência, com data e horário, rótulo textual “Cancelado”, “Aguardando atendimento”, “Em atendimento”, “Atendida” ou “Falta”, respectivamente, e indicador visual distinto para cada estado

#### Scenario: Atendimento reagendado

- **WHEN** o detalhamento retornar `REAGENDADO`
- **THEN** a linha MUST apresentar “Reagendado” e tratamento visual identificável, sem classificá-lo como atendimento concluído, cancelado ou falta

#### Scenario: Quantidade contratada e lista de atendimentos

- **WHEN** a quantidade contratada for diferente da quantidade de atendimentos atualmente retornados
- **THEN** o cabeçalho MUST mostrar a quantidade contratada da API e a lista MUST representar somente os atendimentos efetivamente retornados, sem criar ou ocultar linhas para igualar os números da imagem

#### Scenario: Nenhum atendimento vinculado

- **WHEN** o detalhamento da contratação não retornar atendimentos
- **THEN** o modal MUST informar textualmente que não há atendimentos vinculados, mantendo visível a identificação da contratação

### Requirement: Os modais de paciente e atendimentos permanecem utilizáveis em telas estreitas

Os modais e seus controles MUST caber na viewport sem rolagem horizontal da página, permitir rolagem vertical do conteúdo extenso e manter informação e ações identificáveis por texto, teclado e foco visível.

#### Scenario: Viewport estreita e conteúdo longo

- **WHEN** o detalhe, os cards ou a lista de atendimentos forem exibidos em uma viewport estreita ou com textos longos
- **THEN** os grupos de dados, botões e indicadores MUST se reorganizar sem corte ou sobreposição, e a pessoa MUST conseguir alcançar todos os itens e o fechamento por rolagem vertical

#### Scenario: Navegação por teclado e fechamento

- **WHEN** a pessoa navegar pelos modais com teclado e fechar o modal de atendimentos pelo controle visível ou por Escape
- **THEN** os controles MUST ter nome acessível e foco visível, o status MUST continuar compreensível sem depender somente de cor e o foco MUST retornar à ação “Ver atendimentos” que abriu o modal, quando ela ainda existir

#### Scenario: Estados remotos no novo layout

- **WHEN** o detalhe, o histórico ou os atendimentos estiverem carregando, vazios ou em falha recuperável
- **THEN** o respectivo modal MUST comunicar o estado em texto, manter os controles de fechamento acessíveis e oferecer nova tentativa quando já prevista para a consulta, sem apresentar dados de outro paciente ou pacote
