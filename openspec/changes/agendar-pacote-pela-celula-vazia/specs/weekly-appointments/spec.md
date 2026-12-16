# Spec Delta

## ADDED Requirements

### Requirement: A célula vazia e futura abre o modal existente de agendamento por pacote

Uma célula de dia/hora da agenda carregada MUST permitir abrir o mesmo modal de Agendamento de Pacotes disponível pelo topbar quando nenhum agendamento retornado para a unidade exibida ocupar qualquer parte daquela hora e o início da hora ainda for futuro no fuso da unidade.

#### Scenario: Célula livre na agenda semanal

- **WHEN** a pessoa selecionar uma célula livre e futura de quarta-feira às `12:00`
- **THEN** a interface MUST abrir o modal de Agendamento de Pacotes existente, sem criar agendamentos apenas pela abertura

#### Scenario: Célula livre na agenda diária compacta

- **WHEN** a pessoa ativar por toque ou teclado uma célula livre e futura na agenda diária compacta
- **THEN** a interface MUST abrir o mesmo modal e MUST identificar a ação por dia e hora para tecnologias assistivas

#### Scenario: Hora parcialmente ocupada

- **WHEN** um agendamento retornado começar em minuto intermediário ou continuar da hora anterior e ocupar parte da célula
- **THEN** a entrada pela célula MUST permanecer indisponível e a ação de abrir detalhes pelo cartão MUST continuar funcionando

#### Scenario: Agenda ainda não confiável

- **WHEN** a consulta da agenda estiver carregando ou em erro, ou a unidade exibida não estiver disponível
- **THEN** a interface MUST não tratar as células como livres nem permitir abrir o modal por elas

#### Scenario: Controle da hora corrente

- **WHEN** a pessoa ativar o controle de ações da hora corrente
- **THEN** a interface MUST executar somente a ação desse controle, sem abrir o modal de pacote

### Requirement: A célula preenche a data inicial e o horário do modal

Ao abrir o modal pela célula, o campo `Data inicial` MUST receber o dia da célula e o campo `Horário` MUST receber a hora inicial da linha. Os valores MUST ser apresentados antes da prévia e continuar editáveis pelas regras usuais do modal.

#### Scenario: Dia e hora da célula

- **WHEN** a pessoa abrir pela célula de `16/12/2026` às `09:00`
- **THEN** o modal MUST apresentar `Data inicial` como `16/12/2026` e `Horário` como `09:00`

#### Scenario: Pessoa altera a data ou o horário

- **WHEN** a pessoa alterar a data inicial ou o horário preenchido pela célula
- **THEN** o modal MUST usar os valores alterados na próxima prévia e MUST invalidar qualquer prévia anterior

#### Scenario: Nova abertura por outra célula

- **WHEN** a pessoa fechar o modal sem confirmar e abrir outra célula livre
- **THEN** `Data inicial` e `Horário` MUST refletir a nova célula, sem reaproveitar os valores da abertura anterior

#### Scenario: Abertura pelo topbar

- **WHEN** a pessoa abrir Agendamento de Pacotes pelo topbar
- **THEN** o modal MUST conservar seu comportamento de inicialização próprio, sem receber dia ou hora de uma célula selecionada anteriormente

### Requirement: A unidade da agenda inicia o campo Unidade do modal

Na abertura pela célula, o campo `Unidade` MUST iniciar com a unidade cuja agenda está exibida. `ADMIN` MUST poder trocar para outra unidade autorizada no modal; `BASIC` MUST permanecer na unidade autorizada da sessão. Os catálogos, a prévia e a confirmação MUST usar a unidade efetiva do formulário.

#### Scenario: ADMIN selecionou outra unidade na agenda

- **WHEN** um `ADMIN` escolher outra unidade autorizada na agenda e abrir uma célula livre
- **THEN** o modal MUST iniciar com essa unidade, mesmo que seja diferente de `activeUnitId` da sessão

#### Scenario: ADMIN troca a unidade dentro do modal

- **WHEN** o `ADMIN` trocar a unidade do modal após sua abertura pela célula
- **THEN** o modal MUST limpar paciente, pacote e prévia incompatíveis e MUST consultar as opções da nova unidade, preservando a seleção administrativa permitida

#### Scenario: BASIC abre uma célula

- **WHEN** uma pessoa `BASIC` abrir uma célula da própria agenda
- **THEN** o modal MUST mostrar a unidade da sessão e MUST impedir sua alteração

#### Scenario: Unidade da agenda muda enquanto o modal está aberto

- **WHEN** a unidade exibida na agenda ou a identidade da sessão mudar antes da confirmação
- **THEN** o contexto inicial anterior MUST ser invalidado e o modal MUST impedir confirmação com uma prévia pertencente à unidade ou identidade anterior

### Requirement: A entrada pela célula preserva o formulário completo de pacote

O modal aberto pela célula MUST manter paciente, pacote, unidade, data inicial, horário, profissional opcional, dias efetivos, prévia e confirmação com as mesmas regras do fluxo iniciado pelo topbar. A data inicial MUST manter sua semântica de data mínima; o dia clicado não obriga que a primeira sessão ocorra nele.

#### Scenario: Pacote com dias diferentes do dia clicado

- **WHEN** a pessoa abrir uma célula de segunda-feira e escolher um pacote com dias efetivos terça e quinta
- **THEN** o pacote MUST continuar elegível e a prévia MUST calcular a primeira sessão futura permitida a partir da data inicial de segunda-feira

#### Scenario: Edição dos dias e do profissional

- **WHEN** a pessoa abrir o modal pela célula e selecionar um pacote
- **THEN** a pessoa MUST poder ajustar os dias efetivos da contratação e escolher um profissional opcional pelas regras existentes

#### Scenario: Prévia e confirmação

- **WHEN** a pessoa completar os campos obrigatórios e confirmar uma prévia ainda atual
- **THEN** o sistema MUST usar os contratos existentes de prévia e confirmação, impedir envio duplicado e atualizar a consulta da agenda após sucesso

#### Scenario: Erro de catálogo, prévia ou confirmação

- **WHEN** uma consulta ou operação do pacote falhar
- **THEN** o modal MUST informar o erro, permanecer recuperável e MUST não apresentar agendamento criado sem confirmação da API

### Requirement: Horários passados não podem ser contratados pela entrada da célula

A entrada pela célula MUST ficar indisponível quando o início da hora selecionada já tiver ocorrido no fuso da unidade. Antes da prévia e da confirmação, o formulário MUST impedir que a data inicial e o horário informados representem um instante já ocorrido; a API MUST rejeitar sessões passadas sem criar contratação parcial.

#### Scenario: Dia passado ou hora já iniciada hoje

- **WHEN** a pessoa tentar ativar uma célula de dia passado ou da hora atual já iniciada no fuso da unidade
- **THEN** a entrada pela célula MUST permanecer indisponível

#### Scenario: Hora futura hoje

- **WHEN** a pessoa ativar uma célula de hoje cujo início ainda não ocorreu no fuso da unidade
- **THEN** o modal MUST abrir com a data inicial e o horário dessa célula

#### Scenario: Data ou horário editado para o passado

- **WHEN** a pessoa alterar os campos do modal para uma combinação de data inicial e horário que já ocorreu no fuso da unidade, mesmo que os dias efetivos levassem a primeira sessão a uma data futura
- **THEN** a interface MUST impedir a prévia ou confirmação inválida e informar que o horário já passou

#### Scenario: Tempo avança durante o preenchimento

- **WHEN** o horário informado deixar de ser futuro enquanto o modal estiver aberto
- **THEN** a interface MUST reavaliar a condição antes da prévia e da confirmação e MUST impedir o envio inválido

#### Scenario: Rejeição definitiva de sessão passada

- **WHEN** a API receber uma prévia ou confirmação que gere ao menos uma sessão passada
- **THEN** a API MUST rejeitar a operação sem criar contratação ou agendamentos, e o modal MUST apresentar a falha sem comunicar sucesso
