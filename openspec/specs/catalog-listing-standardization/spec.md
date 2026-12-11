# catalog-listing-standardization Specification

## Purpose
Padroniza as listagens administrativas de pacientes e pacotes para que filtros,
colunas, rótulos, estados e ações tenham a mesma experiência sem misturar os
contratos ou as regras específicas de cada domínio.

## Requirements

### Requirement: As listagens administrativas usam uma estrutura tabular comum
Pacientes e pacotes MUST apresentar cabeçalho, filtros, tabela e paginação com a mesma hierarquia visual e o primeiro cabeçalho de dados MUST ser `Nome`.

#### Scenario: Cabeçalho padronizado de pacotes
- **WHEN** a listagem de pacotes possuir resultados
- **THEN** o primeiro cabeçalho MUST ser `Nome`, mesmo que o título da página continue sendo `Pacotes de serviços`

#### Scenario: Cabeçalho padronizado de pacientes
- **WHEN** a listagem de pacientes possuir resultados
- **THEN** o primeiro cabeçalho MUST ser `Nome`, sem usar `Paciente` ou `Código` como primeiro cabeçalho da grade

### Requirement: Cada listagem exibe somente campos compatíveis com seu domínio
A tabela MUST receber uma configuração de campos visíveis e MUST omitir campos que não pertençam ao domínio ou não tenham contrato de dados confiável.

#### Scenario: Colunas de pacotes
- **WHEN** a pessoa consultar pacotes
- **THEN** a grade MUST apresentar `Nome`, `Serviço`, `Unidade`, `Sessões`, `Frequência`, `Valor`, `Situação` e `Ações`

#### Scenario: Colunas de pacientes
- **WHEN** a pessoa consultar pacientes
- **THEN** a grade MUST apresentar `Nome`, `Unidade`, `Situação` e `Ações`, e MUST não apresentar `Serviço`, `Frequência`, `Sessões` ou `Valor`

#### Scenario: Campo opcional sem contrato
- **WHEN** um campo configurado para uma grade não estiver presente na resposta autorizada
- **THEN** a interface MUST omitir o campo ou usar o marcador de ausência definido pelo contrato, sem inventar valores

### Requirement: Os filtros disponíveis correspondem ao contrato da listagem
Cada listagem MUST renderizar somente os filtros declarados para seu domínio e MUST aplicar os critérios em conjunto, retornando à primeira página.

#### Scenario: Filtros de pacotes
- **WHEN** a pessoa abrir os filtros de pacotes
- **THEN** a interface MUST oferecer `Nome`, `Unidade`, `Serviço`, `Situação` e `Sessões`

#### Scenario: Filtros de pacientes
- **WHEN** a pessoa abrir os filtros de pacientes
- **THEN** a interface MUST oferecer `Nome`, `Unidade` e `Situação`, e MUST não oferecer `Serviço` nem `Sessões`

#### Scenario: Aplicação e limpeza
- **WHEN** a pessoa aplicar ou limpar filtros válidos
- **THEN** a consulta MUST refletir os critérios suportados, voltar à primeira página e preservar o escopo autorizado

### Requirement: As ações da grade continuam específicas de cada domínio
A listagem MUST aceitar ações por registro sem obrigar todas as features a expor o mesmo conjunto de operações.

#### Scenario: Ações de pacote
- **WHEN** um pacote for exibido
- **THEN** a interface MUST manter as ações de detalhe, edição e ativação/desativação já autorizadas pelo contrato de pacotes

#### Scenario: Ações de paciente
- **WHEN** um paciente for exibido após a API de manutenção estar disponível
- **THEN** a interface MUST permitir seleção/detalhe, edição e ativação/inativação por operações reais e MUST não oferecer exclusão física

### Requirement: Estados e paginação são comunicados de forma consistente
As duas listagens MUST comunicar carregamento inicial, atualização, erro recuperável, ausência de resultados e metadados de paginação com controles acessíveis.

#### Scenario: Carregamento e atualização
- **WHEN** uma consulta inicial ou filtrada estiver em andamento
- **THEN** a interface MUST comunicar o estado e MUST evitar que a pessoa interprete a tabela parcial como vazia

#### Scenario: Erro ou lista vazia
- **WHEN** a API falhar ou retornar zero registros
- **THEN** a interface MUST informar o estado correspondente e, para erro recuperável, MUST oferecer tentativa novamente sem apagar os filtros

#### Scenario: Navegação paginada
- **WHEN** a pessoa solicitar primeira, anterior, próxima ou última página
- **THEN** a interface MUST consultar a página correta, informar total e página atual e desabilitar controles sem destino válido

### Requirement: A API permanece a autoridade de dados e escopo
Os filtros e campos exibidos MUST ser derivados de contratos autorizados e a interface MUST não usar validação local para ampliar clínica, unidade ou permissões.

#### Scenario: Filtro de unidade de paciente
- **WHEN** a pessoa filtrar pacientes por unidade
- **THEN** a API MUST validar a unidade dentro da clínica e do papel autenticados antes de retornar os resultados

#### Scenario: Situação de paciente
- **WHEN** a resposta de pacientes possuir `status=ATIVO` ou `status=INATIVO`
- **THEN** a interface MUST exibir o rótulo correspondente, filtrar pela situação e manter a API como autoridade da mudança
