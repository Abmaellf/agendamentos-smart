# patient-csv-import Specification

## Purpose
Permitir a importação de pacientes da listagem CSV do ZENFISIO na clínica autenticada, em um fluxo próprio e adicional à importação XLSX de agendamentos, com identidade de origem, validação no servidor e resumo por linha.

## Requirements

### Requirement: A API aceita a listagem CSV de pacientes

O sistema MUST aceitar `POST /api/imports/patients` em `multipart/form-data` com `file` `.csv` e `unitId` obrigatórios. O arquivo MUST ter até 10 MB, ser UTF-8 com BOM opcional e usar `;` como delimitador. O sistema MUST aceitar campos entre aspas e quebras de linha CRLF ou LF.

#### Scenario: Arquivo anexo de 31 colunas

- **WHEN** um `ADMIN` enviar a listagem ZENFISIO de 31 colunas e 138 linhas, com cabeçalho e valores válidos, para uma unidade autorizada
- **THEN** a API MUST aceitar o formato, analisar as 138 linhas e retornar um resumo com `rowsSeen` igual a 138

#### Scenario: Arquivo incompatível

- **WHEN** o arquivo estiver vazio, exceder 10 MB, não for um CSV UTF-8 válido, tiver cabeçalho obrigatório ausente ou registro com quantidade incorreta de colunas
- **THEN** a API MUST responder `400` com `IMPORT_FILE_INVALID` e MUST não persistir pacientes desse arquivo

### Requirement: As colunas da lista têm mapeamento explícito

O CSV MUST conter os cabeçalhos `Código`, `Nome` e `Data de cadastro`. O sistema MUST usar `Código` como referência externa, `Nome` como nome do paciente e validar `Data de cadastro` no formato `dd/MM/yyyy HH:mm:ss`. As outras 28 colunas da lista MUST ser aceitas sem serem exigidas ou persistidas. A data externa MUST não substituir a data de criação auditável do sistema.

#### Scenario: Colunas adicionais vazias

- **WHEN** a lista contiver os três campos obrigatórios preenchidos e as outras 28 colunas vazias
- **THEN** cada linha válida MUST ser processada sem exigir valores nas colunas adicionais

#### Scenario: Colunas adicionais preenchidas

- **WHEN** uma coluna adicional contiver dados de contato, documento, convênio, endereço ou saúde
- **THEN** a importação MUST ignorar esse valor e MUST não incluí-lo no cadastro ou no resumo

#### Scenario: Linha com dado obrigatório inválido

- **WHEN** uma linha não tiver código ou nome válido, ou sua data não corresponder a `dd/MM/yyyy HH:mm:ss`
- **THEN** apenas essa linha MUST ser ignorada e o resumo MUST informar seu número e código de erro

### Requirement: A importação CSV respeita clínica, unidade e permissão

Somente `ADMIN` autenticado MUST importar pacientes. A clínica da sessão MUST delimitar todas as leituras e gravações, e `unitId` MUST identificar uma unidade dessa clínica. A origem da referência externa MUST ser `ZENFISIO`, definida pelo servidor. O CSV MUST criar ou reutilizar somente pacientes, sem criar agendamentos ou serviços.

#### Scenario: ADMIN importa para a própria unidade

- **WHEN** um `ADMIN` enviar um CSV válido para uma unidade da própria clínica
- **THEN** os pacientes MUST ser vinculados apenas à clínica da sessão e à unidade selecionada

#### Scenario: Permissão ou unidade inválida

- **WHEN** um usuário sem permissão ou um `ADMIN` com unidade de outra clínica tentar importar
- **THEN** a API MUST rejeitar a operação sem criar ou alterar pacientes

#### Scenario: Lista de pacientes sem dados de agenda

- **WHEN** a importação CSV concluir com linhas válidas
- **THEN** o sistema MUST não criar agendamentos nem exigir status, serviço, data ou horário de atendimento

### Requirement: Código de origem identifica cada paciente

A identidade de importação MUST ser `(clínica, ZENFISIO, Código)`. O código externo MUST não substituir o código interno do paciente. Códigos distintos MUST identificar pacientes distintos, mesmo com nomes iguais. O reenvio do mesmo código e nome MUST reutilizar o paciente sem duplicá-lo; código já associado a outro nome MUST produzir erro por linha sem mesclar ou sobrescrever cadastros.

#### Scenario: Homônimos com códigos distintos

- **WHEN** duas linhas tiverem o mesmo nome e códigos externos diferentes
- **THEN** a API MUST preservar dois pacientes distintos

#### Scenario: Reenvio idempotente

- **WHEN** a mesma linha for enviada novamente para a mesma clínica
- **THEN** a API MUST contabilizar o paciente como reutilizado e MUST não criar duplicata

#### Scenario: Reenvio para outra unidade da clínica

- **WHEN** um código já importado for enviado para outra unidade autorizada da mesma clínica
- **THEN** a API MUST reutilizar o paciente e vinculá-lo à unidade selecionada, sem criar duplicata

#### Scenario: Paciente preexistente sem referência de origem

- **WHEN** uma linha tiver o mesmo nome de um paciente sem referência `(clínica, ZENFISIO, Código)` correspondente
- **THEN** a API MUST não mesclar os pacientes apenas pelo nome

#### Scenario: Código existente com nome divergente

- **WHEN** um código externo já associado a um paciente aparecer com outro nome
- **THEN** a linha MUST falhar com erro identificável e MUST não atualizar o paciente existente

### Requirement: A API e a tela apresentam resultado seguro

As linhas válidas MUST permanecer importadas mesmo quando outras linhas falharem. A API MUST retornar nome seguro do arquivo, linhas analisadas, pacientes criados e reutilizados, linhas ignoradas e erros por número de linha. A resposta MUST não conter nomes, códigos externos, documentos, contatos ou conteúdo bruto das células. A tela administrativa MUST permitir selecionar CSV e unidade, enviar o arquivo e apresentar o resumo; `BASIC` MUST não ter controle de envio.

#### Scenario: Resultado parcial

- **WHEN** o CSV tiver linhas válidas e inválidas
- **THEN** os pacientes das linhas válidas MUST permanecer cadastrados, a tela MUST mostrar contadores e erros por linha e a listagem MUST ser atualizada

#### Scenario: Acesso de BASIC

- **WHEN** um usuário `BASIC` abrir a rota de importação de pacientes
- **THEN** a tela MUST informar a restrição administrativa e MUST não apresentar o controle de envio
