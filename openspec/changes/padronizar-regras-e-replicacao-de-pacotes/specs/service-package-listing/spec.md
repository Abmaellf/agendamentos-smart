# Spec Delta

## MODIFIED Requirements

### Requirement: A listagem mestre usa tabela paginada

O sistema MUST exibir os pacotes em uma tabela com cabeçalhos semânticos e
paginação controlada. A coluna identificadora MUST ser `Descrição`, usando a
descrição automática para definições novas ou atualizadas e o nome histórico
para registros legados ainda não convertidos, sem duplicar Nome e Descrição.

#### Scenario: Tabela com resultados

- **WHEN** a consulta retornar pacotes
- **THEN** a tabela MUST apresentar no mínimo descrição identificadora, serviço, unidade, total de sessões, frequência semanal, preço, situação e ações disponíveis

#### Scenario: Navegação para outra página

- **WHEN** a pessoa solicitar a próxima, anterior, primeira ou última página disponível
- **THEN** o sistema MUST consultar e exibir somente os registros daquela página, informar a página atual e o total de registros, e desabilitar os controles que não se aplicam

#### Scenario: Nenhum resultado

- **WHEN** a consulta não encontrar pacotes para os filtros aplicados
- **THEN** o sistema MUST exibir um estado vazio associado à listagem e orientar a ajustar os filtros ou cadastrar um pacote, sem renderizar cards como alternativa

### Requirement: Filtros controlam a consulta da listagem

O sistema MUST oferecer filtros para descrição identificadora, unidade,
serviço, situação e total de sessões, com ações explícitas de aplicar e limpar.
O filtro `Descrição` MUST localizar trechos da descrição automática e continuar
localizando nomes históricos de pacotes legados.

#### Scenario: Aplicação de filtros

- **WHEN** a pessoa preencher um ou mais filtros e solicitar a filtragem
- **THEN** o sistema MUST consultar a listagem com todos os critérios preenchidos e retornar à primeira página

#### Scenario: Limpeza de filtros

- **WHEN** a pessoa solicitar a limpeza dos filtros
- **THEN** o sistema MUST remover os critérios aplicados, retornar à primeira página e recarregar a listagem sem esses parâmetros

#### Scenario: Busca pelo código da unidade na descrição

- **WHEN** a pessoa filtrar por `SEG E SEX-001`
- **THEN** o sistema MUST retornar somente pacotes cuja identificação corresponda ao trecho e aos demais filtros

### Requirement: Criação e edição são iniciadas por modal

O sistema MUST oferecer novo pacote acima da listagem e criação/edição em modal.
O formulário MUST conter uma única Descrição automática somente leitura,
unidade, serviço, sessões, preço, dias úteis, permissão de edição dos dias no
agendamento e, apenas na criação, opção de replicação por unidade. A edição MUST
carregar os dados atuais e respeitar a imutabilidade.

#### Scenario: Abrir criação

- **WHEN** a pessoa autorizada acionar novo pacote
- **THEN** o sistema MUST abrir um modal identificável com foco interno, campos iniciais, descrição aguardando os dados necessários, permissão e replicação desmarcadas, sem alterar o estado da listagem

#### Scenario: Abrir edição

- **WHEN** a pessoa acionar editar em um pacote mutável
- **THEN** o modal MUST carregar seus dados e a política persistida, gerar a descrição dos campos válidos, identificar a operação como edição e não oferecer replicação nessa operação

#### Scenario: Cancelar modal

- **WHEN** a pessoa fechar ou cancelar o modal sem salvar
- **THEN** o sistema MUST fechar sem criar, replicar ou alterar pacotes e preservar a página, os filtros e a seleção atual

#### Scenario: Salvar com sucesso

- **WHEN** a pessoa concluir uma criação válida com ou sem replicação, ou uma edição válida
- **THEN** o sistema MUST fechar o modal somente após confirmação da API, informar as unidades e a quantidade de pacotes gravados e atualizar a consulta respeitando os filtros, a autorização e a imutabilidade

#### Scenario: Controles de dias e unidades acessíveis

- **WHEN** a pessoa preencher o formulário por teclado ou tecnologia assistiva
- **THEN** os checkboxes MUST expor seus rótulos e estados; sábado e domingo MUST permanecer indisponíveis para novas seleções com a explicação `Pacotes disponíveis apenas de segunda a sexta.`, e os destinos MUST ser identificados por nome e código

#### Scenario: Corrigir dia proibido de pacote legado

- **WHEN** um pacote antigo ainda mutável tiver sábado ou domingo selecionado
- **THEN** o modal MUST mostrar o dia histórico e oferecer uma ação acessível para removê-lo explicitamente, sem permitir selecioná-lo novamente

#### Scenario: Descrição longa em tela estreita

- **WHEN** o nome do serviço produzir uma descrição longa em uma tela compacta
- **THEN** a descrição completa MUST permanecer acessível para leitura sem sobrepor campos ou exigir rolagem horizontal da página inteira

### Requirement: A consulta paginada preserva filtros e metadados

O contrato de consulta MUST aceitar filtros de identificação textual, unidade,
serviço, situação e sessões junto de página e tamanho e retornar conteúdo e
metadados de paginação. O filtro textual existente MUST abranger a descrição
canônica das novas definições e os nomes históricos dos registros legados.

#### Scenario: Consulta de página filtrada

- **WHEN** o cliente solicitar uma página com filtros de identificação, unidade, serviço, situação ou sessões
- **THEN** a API MUST aplicar os critérios em conjunto e retornar a página solicitada com índice, tamanho, total de registros, total de páginas e indicação de última página

#### Scenario: Compatibilidade da consulta sem filtros

- **WHEN** o cliente solicitar a primeira página sem filtros opcionais
- **THEN** a API MUST retornar uma resposta paginada válida, mesmo que a implementação anterior aceitasse uma consulta sem parâmetros de página, sem alterar os dados dos pacotes

### Requirement: O modal preserva o conteúdo e as ações do detalhe

O modal MUST apresentar a descrição identificadora, serviço, unidade e código,
sessões, frequência semanal, valor total, situação, dias e permissão de edição
no agendamento. MUST manter as ações autorizadas e, para registros legados,
preservar nome e descrição históricos sem recalculá-los durante a consulta.

#### Scenario: Detalhe carregado

- **WHEN** os dados do pacote selecionado estiverem disponíveis
- **THEN** o modal MUST exibir os campos do detalhe e as ações de editar e ativar ou desativar conforme a situação, a autorização e a imutabilidade do pacote

#### Scenario: Carregamento do detalhe

- **WHEN** o detalhe ainda estiver sendo consultado
- **THEN** o modal MUST comunicar o carregamento sem apresentar o estado como ausência de dados

#### Scenario: Erro recuperável no detalhe

- **WHEN** a consulta do detalhe falhar
- **THEN** o modal MUST informar que o detalhe não pôde ser carregado sem apagar a listagem ou os filtros atuais

#### Scenario: Informação da política

- **WHEN** o detalhe de um pacote for apresentado
- **THEN** o modal MUST informar `Edição dos dias no agendamento: permitida` ou `Edição dos dias no agendamento: bloqueada`, conforme a política retornada
