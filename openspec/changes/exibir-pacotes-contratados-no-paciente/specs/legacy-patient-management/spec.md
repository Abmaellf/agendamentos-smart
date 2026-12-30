# Spec Delta

## ADDED Requirements

### Requirement: Detalhe e edição mostram as contratações do paciente

O detalhe e a edição do paciente MUST apresentar uma lista somente de leitura das contratações autorizadas desse paciente, paginada na API e ordenada pela criação da contratação da mais recente para a mais antiga. A ordenação MUST ser estável quando houver datas de criação iguais.

#### Scenario: Consulta no detalhe

- **WHEN** uma pessoa autorizada abrir o detalhe de um paciente com contratações
- **THEN** a interface MUST mostrar somente as contratações desse paciente, identificadas pelas condições originalmente contratadas, com data de contratação e unidade, sem substituir o snapshot pelos dados atuais do pacote de origem

#### Scenario: Consulta na edição

- **WHEN** um `ADMIN` abrir a edição de um paciente com contratações
- **THEN** a interface MUST mostrar a mesma lista histórica no contexto da edição, sem incluir seus dados no envio das alterações cadastrais

#### Scenario: Ordem por criação da contratação

- **WHEN** o paciente possuir contratações criadas em datas distintas ou com a mesma data de criação
- **THEN** a API MUST ordenar por data de criação da contratação em ordem decrescente e MUST usar o identificador da contratação como desempate estável, independentemente da data de criação do pacote administrativo

#### Scenario: Navegação entre páginas

- **WHEN** a pessoa avançar ou retornar uma página disponível das contratações
- **THEN** a interface MUST solicitar a página correspondente à API, mostrar itens e totais conforme os metadados retornados e MUST preservar o paciente e o contexto de detalhe ou edição

#### Scenario: Paciente sem contratações

- **WHEN** a API retornar uma página válida com zero contratações para o paciente
- **THEN** a interface MUST informar que não há pacotes contratados e MUST não mostrar linhas fictícias

### Requirement: Cada contratação permite consultar os atendimentos vinculados

Cada contratação exibida MUST oferecer uma ação identificável que abre um modal somente de leitura com todos os atendimentos vinculados, sua identificação temporal e o status atual retornado pela API.

#### Scenario: Abertura da lista de atendimentos

- **WHEN** a pessoa acionar os atendimentos de uma contratação exibida
- **THEN** o modal MUST identificar a contratação e apresentar cada atendimento vinculado com sua sequência, data, horário e status textual, em ordem de sequência

#### Scenario: Status alterado após a contratação

- **WHEN** um atendimento vinculado tiver sido reagendado, iniciado, finalizado, cancelado ou marcado como falta
- **THEN** o modal MUST apresentar o status atual confirmado pela API, sem recalcular o status a partir da data, sem perder o vínculo com a contratação e sem alterar a quantidade contratada

#### Scenario: Fechamento do modal de atendimentos

- **WHEN** a pessoa fechar o modal de atendimentos ou pressionar Escape
- **THEN** o foco MUST retornar ao acionador da contratação, quando disponível, e a página de contratações e os campos da edição MUST permanecer como estavam

### Requirement: Histórico de contratações respeita estados remotos e autorização

A consulta de contratações e atendimentos MUST aplicar no servidor o escopo de clínica, unidade, paciente e papel da sessão. A interface MUST distinguir carregamento, falha e vazio e MUST não tratar a validação visual como autorização.

#### Scenario: Acesso fora do escopo

- **WHEN** uma pessoa solicitar contratações ou atendimentos de paciente, clínica ou unidade fora de seu escopo
- **THEN** a API MUST recusar a consulta sem expor dados do recurso e a interface MUST comunicar indisponibilidade sem mostrar histórico anterior de outro paciente

#### Scenario: Falha recuperável da lista

- **WHEN** a consulta de uma página de contratações falhar
- **THEN** a interface MUST mostrar o erro e oferecer nova tentativa, sem apresentar a falha como lista vazia nem trocar o paciente selecionado

#### Scenario: Falha recuperável do modal

- **WHEN** a consulta dos atendimentos de uma contratação falhar
- **THEN** o modal MUST mostrar o erro e oferecer nova tentativa, sem exibir atendimentos de outra contratação

#### Scenario: Consulta por papel BASIC

- **WHEN** uma pessoa com papel `BASIC` abrir o detalhe de um paciente de sua unidade autorizada
- **THEN** a interface MUST permitir consultar as contratações e seus atendimentos autorizados, sem oferecer edição do paciente nem mutação do histórico
