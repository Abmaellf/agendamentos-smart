# Spec Delta

## MODIFIED Requirements

### Requirement: A tela carrega e lista pacientes legados

A rota `/paciente` MUST solicitar a lista paginada autorizada em `GET /patient/list` ao iniciar e MUST renderizar os itens retornados em uma grade padronizada, sem valores fictícios.

#### Scenario: Listagem inicial

- **WHEN** a tela de pacientes for montada e a API responder com conteúdo
- **THEN** a tabela MUST apresentar uma linha por item retornado e MUST usar `Nome` como primeiro cabeçalho de dados

#### Scenario: Colunas compatíveis

- **WHEN** a lista de pacientes possuir resultados
- **THEN** a grade MUST apresentar nome, unidades autorizadas, situação `ATIVO`/`INATIVO` e ações disponíveis, e MUST manter código e data de cadastro no detalhe quando fornecidos

#### Scenario: Campo não disponível no contrato

- **WHEN** a resposta não fornecer um campo opcional usado pelo detalhe visual
- **THEN** a interface MUST comunicar a ausência ou usar o marcador definido pelo contrato, sem inventar serviço, status, código ou data

#### Scenario: Campos de pacote não aplicáveis

- **WHEN** a grade de pacientes for renderizada
- **THEN** ela MUST não apresentar serviço, frequência, sessões ou valor

#### Scenario: Página sem pacientes

- **WHEN** a API responder com uma página vazia
- **THEN** a interface MUST mostrar um estado vazio compreensível e MUST informar zero itens, sem exibir linhas fictícias

#### Scenario: Paginação da listagem

- **WHEN** a pessoa avançar ou retornar uma página disponível
- **THEN** a interface MUST solicitar a página correspondente e MUST atualizar linhas, total e indicador de página com os metadados retornados pela API

### Requirement: O filtro atual recarrega a fonte de pacientes

O formulário de filtro de pacientes MUST aceitar nome, unidade e situação, MUST não oferecer serviço ou sessões e MUST aplicar somente critérios que preservem o escopo autorizado.

#### Scenario: Filtro submetido

- **WHEN** a pessoa submeter o filtro por nome
- **THEN** a interface MUST solicitar novamente a lista de pacientes na primeira página

#### Scenario: Filtro por unidade

- **WHEN** a pessoa autenticada selecionar uma unidade autorizada
- **THEN** a interface MUST enviar o critério de unidade suportado pela API e MUST receber somente pacientes dentro da clínica e do papel autenticados

#### Scenario: Filtros de pacote não aplicáveis

- **WHEN** a pessoa abrir os filtros de pacientes
- **THEN** a interface MUST oferecer `Situação` com `Ativo`/`Inativo`, MUST não exibir `Serviço` nem `Sessões` e MUST enviar somente os valores aceitos pela API

#### Scenario: Filtro não suportado pelo backend

- **WHEN** um critério visual ainda não tiver contrato de consulta correspondente
- **THEN** a interface MUST ocultar o critério ou registrá-lo como indisponível e MUST não simular resultados incorretos

#### Scenario: Limpeza dos filtros

- **WHEN** a pessoa acionar `Limpar filtros`
- **THEN** os campos MUST voltar ao estado inicial e a listagem MUST retornar à primeira página da coleção autorizada

### Requirement: Ações de gestão não são declaradas como entregues

Os controles de detalhe, edição e desativação MUST usar os contratos autorizados da API; exclusão física MUST permanecer fora do fluxo.

#### Scenario: Avaliação da tela de pacientes

- **WHEN** a capacidade de pacientes for inventariada
- **THEN** detalhe, edição e situação MUST estar ligados a operações reais e qualquer ação sem endpoint MUST ser registrada como não implementada

#### Scenario: Detalhe disponível

- **WHEN** a pessoa selecionar um paciente retornado pela API
- **THEN** a interface MUST permitir abrir o detalhe sem alterar filtros, paginação ou dados persistidos

#### Scenario: Detalhe disponível na listagem

- **WHEN** a pessoa selecionar um paciente retornado pela API
- **THEN** a interface MUST permitir consultar seus dados disponíveis em um modal sem alterar filtros, paginação ou cadastro

#### Scenario: Edição e situação autorizadas

- **WHEN** a pessoa editar um paciente ou alternar sua situação
- **THEN** a interface MUST enviar a operação correspondente, tratar sucesso/erro e atualizar a listagem sem perder o escopo, filtros ou página

#### Scenario: Ação de edição ou desativação sem contrato

- **WHEN** não existir contrato implementado para editar ou desativar o paciente
- **THEN** a interface MUST impedir a requisição fictícia e MUST comunicar a indisponibilidade ou manter a ação fora do fluxo

#### Scenario: Ação de gestão implementada

- **WHEN** existir contrato HTTP e autorização aprovados para uma ação de edição ou desativação
- **THEN** a interface MUST usar a operação real, tratar sucesso e erro e MUST atualizar a listagem sem ampliar o escopo autorizado

#### Scenario: Exclusão física

- **WHEN** a pessoa procurar uma ação de exclusão para um paciente
- **THEN** a interface MUST não oferecer exclusão física e MUST preservar o registro por meio da inativação
