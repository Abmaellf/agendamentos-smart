# Spec Delta

## MODIFIED Requirements

### Requirement: A entrada pela célula preserva o formulário completo de pacote

O modal aberto pela célula MUST manter paciente, pacote, unidade, data inicial,
horário, profissional opcional, dias efetivos, prévia e confirmação com as
mesmas regras do topbar, incluindo a permissão de editar dias, somente dias
úteis e sessões suficientes. A data inicial MUST manter a semântica de data
mínima; o dia clicado não obriga que a primeira sessão ocorra nele.

#### Scenario: Pacote com dias diferentes do dia clicado

- **WHEN** a pessoa abrir uma célula de segunda-feira e escolher um pacote com dias efetivos terça e quinta
- **THEN** o pacote MUST continuar elegível e a prévia MUST calcular a primeira sessão futura permitida a partir da data inicial de segunda-feira, mesmo que a edição dos dias esteja bloqueada

#### Scenario: Edição dos dias e do profissional

- **WHEN** a pessoa abrir o modal pela célula e selecionar um pacote
- **THEN** MUST poder ajustar os dias efetivos somente quando o pacote permitir edição e escolher um profissional opcional pelas regras existentes, sem selecionar sábado ou domingo

#### Scenario: Prévia e confirmação

- **WHEN** a pessoa completar os campos obrigatórios e confirmar uma prévia ainda atual
- **THEN** o sistema MUST usar os contratos existentes de prévia e confirmação, revalidar política e dias na API, impedir envio duplicado e atualizar a consulta da agenda após sucesso

#### Scenario: Erro de catálogo, prévia ou confirmação

- **WHEN** uma consulta ou operação do pacote falhar
- **THEN** o modal MUST informar o erro, permanecer recuperável e MUST não apresentar agendamento criado sem confirmação da API

#### Scenario: Bloqueio de dias preserva os demais campos

- **WHEN** o pacote selecionado tiver dias fixos
- **THEN** os dias MUST permanecer sem edição e a pessoa MUST poder alterar data mínima, horário, unidade e profissional somente conforme as permissões já existentes para cada campo
