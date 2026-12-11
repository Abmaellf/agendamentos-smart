# patient-appointment-import Specification

## Purpose
Permite que uma pessoa administradora traga pacientes e histórico de
agendamentos de uma planilha XLSX para a clínica autenticada, com defaults
explícitos, validação no servidor, idempotência e retorno revisável por linha.

## Requirements

### Requirement: A API aceita uma planilha XLSX compatível

O sistema MUST expor `POST /api/imports/patients-appointments` como uma
operação `multipart/form-data` com o arquivo `file` obrigatório. O arquivo MUST
conter uma aba com `Status`, `Data`, `Hora Início` e `Paciente`, após normalizar
acentos, espaços e capitalização dos cabeçalhos.

#### Scenario: Arquivo válido

- **WHEN** uma pessoa autorizada enviar um `.xlsx` com os cabeçalhos mínimos e linhas de dados
- **THEN** a API MUST processar o arquivo e responder `200` com o resumo da importação

#### Scenario: Arquivo ou cabeçalho incompatível

- **WHEN** o arquivo não for XLSX, estiver corrompido ou não contiver os cabeçalhos mínimos
- **THEN** a API MUST responder `400` com código `IMPORT_FILE_INVALID` e MUST não persistir dados

### Requirement: A importação usa a clínica e a permissão da sessão

A operação MUST exigir autenticação e papel `ADMIN`. A clínica do usuário
autenticado MUST ser a única fronteira de leitura e gravação; `clinicId` e
`tenantId` enviados pelo cliente ou encontrados na planilha MUST não autorizar
acesso a outra clínica.

#### Scenario: ADMIN importa para a própria clínica

- **WHEN** um `ADMIN` autenticado enviar um arquivo e uma unidade da própria clínica
- **THEN** pacientes, serviço padrão e agendamentos MUST ser resolvidos somente dentro dessa clínica e unidade

#### Scenario: BASIC tenta importar

- **WHEN** um usuário `BASIC` ou uma pessoa não autenticada chamar a operação
- **THEN** a API MUST responder `403` e MUST não criar nem alterar pacientes ou agendamentos

#### Scenario: Unidade de outra clínica

- **WHEN** o pedido informar uma unidade que não pertence à clínica da sessão
- **THEN** a API MUST responder `404` com `TENANT_RESOURCE_NOT_FOUND` e MUST não importar nenhuma linha

### Requirement: A normalização aplica defaults sem inventar dados obrigatórios

Cada linha válida MUST usar a unidade informada no pedido ou a unidade ativa
disponível para a sessão. O serviço informado MUST ser usado quando pertencer à
clínica; sem serviço compatível, o sistema MUST usar ou criar `Atendimento
importado` com duração de 55 minutos, preço `0.00` e capacidade `10`.

#### Scenario: Serviço e duração compatíveis

- **WHEN** a linha possuir `Hora Início` e `Hora Fim` válidas e o serviço informado for compatível
- **THEN** o agendamento MUST preservar a duração calculada e os valores padrão do serviço escolhido

#### Scenario: Informação opcional ausente

- **WHEN** a linha não possuir profissional compatível ou possuir `Hora Fim` ausente ou inválida
- **THEN** o agendamento MUST usar profissional ausente e duração padrão de 55 minutos, registrando aviso no resumo

#### Scenario: Informação essencial ausente

- **WHEN** a linha não possuir paciente identificável, data ou hora inicial válida
- **THEN** a linha MUST ser rejeitada com erro próprio e MUST não criar agendamento para ela

### Requirement: Pacientes são reutilizados por identificador de origem

O sistema MUST associar `ID paciente` ao paciente dentro da clínica e da fonte
de importação. O mesmo identificador da mesma fonte MUST reutilizar o paciente;
na ausência do identificador, o sistema MUST tentar nome normalizado dentro da
unidade. Nomes ambíguos ou identificadores já associados a outro nome MUST
gerar aviso ou erro explícito, sem mesclar pacientes silenciosamente.

#### Scenario: Paciente novo

- **WHEN** uma linha válida trouxer identificador de origem ainda não associado e nome não ambíguo
- **THEN** a API MUST criar um paciente ativo vinculado à unidade e registrar a associação de origem

#### Scenario: Repetição do paciente

- **WHEN** outra linha do mesmo arquivo ou uma nova importação trouxer o mesmo identificador de origem
- **THEN** a API MUST reutilizar o paciente existente e MUST não criar duplicata

#### Scenario: Nome ambíguo

- **WHEN** uma linha sem identificador ou com identificador incompatível puder corresponder a mais de um paciente
- **THEN** a linha MUST ser reportada como erro `PATIENT_AMBIGUOUS` e MUST não criar agendamento

### Requirement: Status e horário do agendamento preservam o relatório

O sistema MUST mapear `Agendado` para `AGENDADO`, `Atendido` para `FINALIZADO`,
`Cancelado` para `CANCELADO` e `Faltou` ou `Não atendido` para `FALTA`. Status
desconhecido MUST usar `AGENDADO` e aparecer como aviso. Data e hora MUST ser
interpretadas no fuso da unidade; a importação MUST aceitar datas passadas para
preservar histórico.

#### Scenario: Status conhecido

- **WHEN** uma linha possuir status reconhecido e data/hora válidas
- **THEN** o agendamento MUST ser persistido com o status mapeado, início absoluto, duração e preço definidos

#### Scenario: Status desconhecido

- **WHEN** uma linha possuir status que não esteja no mapa de importação
- **THEN** o agendamento MUST ser criado como `AGENDADO` e o resumo MUST identificar a linha e o aviso

#### Scenario: Conflito de agendamento ativo

- **WHEN** uma linha importada como `AGENDADO` ou `ATENDENDO` conflitar com paciente, profissional ou capacidade já ocupada
- **THEN** a linha MUST ser rejeitada com o código de conflito vigente e nenhum agendamento parcial dessa linha MUST ser persistido

### Requirement: A operação é parcialmente concluída e idempotente

O processamento MUST confirmar cada linha válida independentemente das linhas
inválidas e MUST retornar contadores separados de pacientes criados/reutilizados,
agendamentos criados/reutilizados, linhas ignoradas, avisos e erros. Uma nova
execução com a mesma origem e mesma linha lógica MUST reutilizar o resultado
existente, sem criar duplicatas ou excluir registros.

#### Scenario: Arquivo com linhas válidas e inválidas

- **WHEN** o arquivo contiver pelo menos uma linha importável e outra com erro
- **THEN** as linhas válidas MUST permanecer persistidas e o resumo MUST listar o número da linha, código e mensagem de cada erro

#### Scenario: Reprocessamento seguro

- **WHEN** a pessoa enviar novamente a mesma linha lógica da mesma origem
- **THEN** a API MUST contabilizá-la como reutilizada ou já existente e MUST manter a quantidade de pacientes e agendamentos sem duplicação

### Requirement: O resumo não expõe dados pessoais desnecessários

O resultado MUST informar arquivo, contadores, defaults aplicados, códigos de
aviso e erros por número de linha. A resposta MUST não devolver CPF, contatos,
credenciais, tokens ou o conteúdo integral das células pessoais da planilha.

#### Scenario: Consulta do resultado

- **WHEN** a importação terminar com sucesso total ou parcial
- **THEN** a resposta MUST permitir revisar o resultado operacional sem retornar dados pessoais que não sejam necessários para a correção

### Requirement: A tela administrativa orienta e acompanha a importação

A aplicação MUST oferecer uma rota interna para `ADMIN` com seleção de arquivo,
unidade, serviço opcional e ação de importar. A tela MUST mostrar os defaults
antes do envio, estados de carregamento/erro/sucesso e o resumo retornado,
incluindo avisos e erros por linha.

#### Scenario: Preparação do arquivo

- **WHEN** um `ADMIN` acessar a tela e escolher um XLSX
- **THEN** a interface MUST validar extensão/tamanho no cliente, selecionar a unidade ativa por padrão e informar o serviço/duração/preço fallback

#### Scenario: Importação concluída

- **WHEN** a API responder com resumo total ou parcial
- **THEN** a tela MUST apresentar os contadores, defaults aplicados, avisos e erros sem perder a possibilidade de iniciar uma nova importação

#### Scenario: Acesso de BASIC

- **WHEN** um usuário `BASIC` acessar a rota diretamente
- **THEN** a tela MUST informar que a operação é administrativa e MUST não exibir o controle de envio
