# service-offering-management Specification

## Purpose
Permite que administradores mantenham, consultem e protejam o catálogo de
serviços oferecidos da clínica, sem romper os vínculos usados por agenda,
profissionais e pacotes.

## Requirements

### Requirement: A gestão de serviços é exclusiva e escopada à clínica

O sistema MUST permitir que somente `ADMIN` crie, edite e exclua serviços da
própria clínica. A API MUST validar o papel e a clínica em toda operação.

#### Scenario: ADMIN gerencia serviço da própria clínica

- **WHEN** uma pessoa `ADMIN` consultar ou modificar um serviço da própria clínica
- **THEN** o sistema MUST executar a operação dentro do escopo da sessão

#### Scenario: BASIC tenta modificar serviço

- **WHEN** uma pessoa `BASIC` tentar criar, editar ou excluir um serviço
- **THEN** a API MUST recusar a operação e a tela MUST não oferecer controles de mutação

#### Scenario: Serviço de outra clínica

- **WHEN** uma pessoa autenticada informar o identificador de um serviço de outra clínica
- **THEN** o sistema MUST recusar a operação sem revelar os dados do serviço

### Requirement: O serviço possui dados válidos e nome único por clínica

Cada serviço MUST possuir identificador, nome não vazio, duração inteira de 1 a
480 minutos, preço não negativo com duas casas decimais e capacidade inteira de
1 a 10. O nome MUST ser único dentro da clínica.

#### Scenario: Cadastro válido

- **WHEN** um `ADMIN` enviar nome, duração, preço e capacidade válidos
- **THEN** o sistema MUST persistir o serviço e retornar seus dados normalizados

#### Scenario: Campo fora do domínio

- **WHEN** a criação ou edição receber nome vazio, duração fora do intervalo, preço negativo, preço com precisão inválida ou capacidade fora de 1 a 10
- **THEN** o sistema MUST rejeitar a operação sem persistir alteração parcial

#### Scenario: Nome duplicado na clínica

- **WHEN** um `ADMIN` tentar criar ou renomear um serviço para um nome já usado na mesma clínica
- **THEN** o sistema MUST rejeitar a operação e informar conflito de unicidade

### Requirement: O CRUD administrativo retorna o contrato do serviço

O sistema MUST oferecer consulta paginada com filtros de nome, duração e
capacidade, consulta por identificador, criação, edição e exclusão do serviço.
As respostas MUST identificar o serviço e retornar nome, duração, preço e
capacidade.

#### Scenario: Listagem filtrada

- **WHEN** um `ADMIN` aplicar um ou mais filtros válidos
- **THEN** o sistema MUST retornar somente os serviços da clínica que atendam conjuntamente aos critérios, com conteúdo e metadados de paginação

#### Scenario: Consulta de detalhe

- **WHEN** um `ADMIN` solicitar um serviço da própria clínica
- **THEN** o sistema MUST retornar o registro completo sem alterar relações existentes

#### Scenario: Criação e edição

- **WHEN** um `ADMIN` concluir uma criação ou editar um serviço existente com dados válidos
- **THEN** o sistema MUST retornar o registro persistido com o mesmo identificador na edição

### Requirement: A listagem usa filtros explícitos e uma grade administrativa

A tela MUST apresentar filtros aplicáveis e uma grade paginada de serviços,
mantendo a seleção, a página e os critérios enquanto a pessoa consulta o
detalhe ou uma operação recuperável.

#### Scenario: Grade com resultados

- **WHEN** a consulta retornar serviços
- **THEN** a grade MUST exibir `Nome`, `Duração`, `Preço`, `Capacidade` e `Ações`

#### Scenario: Aplicar ou limpar filtros

- **WHEN** a pessoa aplicar ou limpar filtros
- **THEN** a tela MUST consultar a primeira página com os critérios correspondentes e manter somente filtros suportados pelo contrato

#### Scenario: Navegação de páginas

- **WHEN** a pessoa solicitar primeira, anterior, próxima ou última página
- **THEN** a tela MUST consultar a página correta, informar total e página atual e desabilitar controles sem destino válido

#### Scenario: Nenhum resultado

- **WHEN** a consulta não encontrar serviços
- **THEN** a tela MUST exibir um estado vazio orientando ajustar filtros ou cadastrar um serviço

### Requirement: Detalhe e formulário preservam o contexto da listagem

A tela MUST permitir abrir o detalhe e iniciar criação ou edição em formulário
identificável, sem descartar filtros, página ou seleção quando a operação for
cancelada.

#### Scenario: Abrir detalhe

- **WHEN** a pessoa selecionar uma linha ou a ação de detalhes
- **THEN** a tela MUST apresentar nome, duração, preço, capacidade e ações permitidas do serviço selecionado

#### Scenario: Abrir criação ou edição

- **WHEN** a pessoa autorizada iniciar criação ou edição
- **THEN** a tela MUST abrir um formulário com campos válidos e, na edição, valores atuais pré-preenchidos

#### Scenario: Cancelar formulário

- **WHEN** a pessoa fechar ou cancelar o formulário sem salvar
- **THEN** o sistema MUST não criar nem alterar serviço e MUST preservar o contexto da listagem

#### Scenario: Salvar com sucesso

- **WHEN** a pessoa concluir validamente a criação ou edição
- **THEN** a tela MUST comunicar sucesso, fechar o formulário e atualizar a listagem sem apagar os filtros aplicados

### Requirement: Exclusão respeita as relações existentes

O sistema MUST permitir exclusão física somente quando o serviço não possuir
referências em profissionais, agendamentos, pacotes ou contratos relacionados.
Não MUST existir exclusão em cascata para viabilizar a operação.

#### Scenario: Exclusão de serviço sem referências

- **WHEN** um `ADMIN` excluir um serviço sem registros relacionados
- **THEN** o sistema MUST remover o serviço e retirar o registro da listagem após confirmação

#### Scenario: Exclusão de serviço referenciado

- **WHEN** um `ADMIN` excluir um serviço usado por qualquer relação existente
- **THEN** o sistema MUST rejeitar a operação com conflito compreensível, sem remover o serviço, desassociar registros ou alterar históricos

#### Scenario: Cancelamento da confirmação

- **WHEN** o `ADMIN` cancelar a confirmação de exclusão
- **THEN** o sistema MUST manter o serviço e todas as relações inalterados

### Requirement: O catálogo operacional permanece compatível

A gestão administrativa MUST preservar a consulta de serviços usada por
agenda, profissionais e pacotes. Alterações futuras no cadastro MUST não
reescrever duração ou preço já gravados em agendamentos existentes.

#### Scenario: Seleção de serviço na agenda

- **WHEN** uma pessoa autorizada carregar o catálogo para criar agendamento
- **THEN** a API MUST continuar retornando serviços da clínica no contrato de catálogo existente

#### Scenario: Atualização do catálogo

- **WHEN** um `ADMIN` alterar duração, preço ou capacidade de um serviço
- **THEN** os agendamentos já persistidos MUST conservar os valores históricos usados na criação

### Requirement: Estados remotos e falhas são comunicados sem simular sucesso

A tela MUST comunicar carregamento, atualização, erro recuperável, validação e
ausência de dados com controles acessíveis. Falhas MUST preservar o contexto e
os dados anteriores quando possível.

#### Scenario: Falha ao carregar

- **WHEN** a consulta da listagem falhar
- **THEN** a tela MUST informar o erro e oferecer nova tentativa sem limpar filtros ou página

#### Scenario: Falha ao salvar ou excluir

- **WHEN** a API rejeitar uma mutation
- **THEN** a tela MUST informar a falha, manter o registro coerente e não apresentar sucesso fictício
