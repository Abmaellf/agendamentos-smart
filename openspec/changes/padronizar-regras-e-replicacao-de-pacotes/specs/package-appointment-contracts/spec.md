# Spec Delta

## MODIFIED Requirements

### Requirement: Pacotes elegíveis são consultados no escopo autorizado

O sistema MUST disponibilizar somente pacotes ativos da clínica, unidade e
serviço autorizados, com dias úteis válidos e sessões suficientes para a
frequência. Cada resultado MUST apresentar identificação do pacote, serviço,
sessões, dias, frequência, preço e permissão de edição dos dias. Pacotes
incompatíveis com as novas regras MUST ser recusados mesmo quando solicitados
diretamente, sem expor dados fora do escopo.

#### Scenario: Consulta de pacote ativo para uma unidade autorizada

- **WHEN** uma pessoa autorizada consultar pacotes para um serviço e unidade de seu escopo
- **THEN** o sistema MUST retornar somente pacotes ativos compatíveis, com dias de segunda a sexta, sessões maiores ou iguais à frequência e política de edição explícita

#### Scenario: Pacote inativo ou externo à clínica

- **WHEN** uma pessoa solicitar um pacote inativo ou pertencente a outra clínica/unidade
- **THEN** o sistema MUST não o tornar elegível para uma nova contratação nem expor seus dados não autorizados

#### Scenario: Pacote antigo com definição incompatível

- **WHEN** uma solicitação de prévia ou confirmação indicar pacote com sábado, domingo ou sessões abaixo de sua frequência
- **THEN** a API MUST recusar a nova contratação sem alterar o histórico nem aceitar dias efetivos diferentes como forma de contornar a definição inválida

### Requirement: Contratação usa dias efetivos editáveis sem alterar o pacote

Ao selecionar um pacote, o sistema MUST iniciar os dias efetivos com os dias
configurados. A edição MUST depender da permissão persistida: permitida aceita
outro conjunto válido; bloqueada exige o conjunto original. Os dias efetivos
MUST conter de um a cinco dias úteis distintos, com frequência derivada e menor
ou igual ao total de sessões. A seleção MUST NOT alterar a definição ou a
descrição administrativa do pacote.

#### Scenario: Pessoa mantém os dias sugeridos

- **WHEN** uma pessoa selecionar um pacote e não alterar seus dias semanais
- **THEN** a prévia MUST usar exatamente os dias configurados no pacote como dias efetivos da contratação

#### Scenario: Pessoa altera os dias para a contratação

- **WHEN** a política permitir edição e uma pessoa autorizada substituir segunda e quarta por terça e quinta antes da prévia
- **THEN** o sistema MUST calcular a contratação com terça e quinta, derivar a nova frequência e manter o pacote administrativo inalterado

#### Scenario: Tentativa de remover todos os dias

- **WHEN** uma pessoa tentar simular ou confirmar uma contratação sem dias efetivos
- **THEN** o sistema MUST rejeitar a operação sem criar contratação ou agendamento

#### Scenario: Dias fixos no formulário

- **WHEN** a pessoa selecionar um pacote com a permissão desmarcada
- **THEN** os dias MUST aparecer selecionados sem possibilidade de edição, com a orientação `Os dias da semana são fixos neste pacote.`, sem bloquear os outros campos permitidos

#### Scenario: Troca entre pacotes com políticas diferentes

- **WHEN** a pessoa trocar o pacote depois de ajustar os dias ou gerar uma prévia
- **THEN** o formulário MUST carregar os dias e a política do novo pacote e invalidar a prévia anterior, sem reaproveitar dias da seleção anterior

#### Scenario: Tentativa direta de alterar dias fixos

- **WHEN** uma solicitação de prévia ou confirmação enviar dias diferentes dos configurados para um pacote com edição bloqueada
- **THEN** a API MUST rejeitar a solicitação sem criar contratação ou agendamentos, mesmo que os dias enviados sejam úteis e a pessoa seja administradora

#### Scenario: Mesmos dias enviados em outra ordem

- **WHEN** um pacote de segunda e sexta com dias fixos receber sexta e segunda, sem repetições
- **THEN** a API MUST reconhecer o mesmo conjunto de dias, ordenar sua apresentação e não recusar a operação apenas pela ordem do envio

#### Scenario: Fim de semana apesar da edição permitida

- **WHEN** a pessoa tentar incluir sábado ou domingo em um pacote que permita editar os dias
- **THEN** a interface MUST impedir a seleção e a API MUST rejeitar esses dias tanto na prévia quanto na confirmação

#### Scenario: Frequência efetiva superior às sessões

- **WHEN** um pacote de duas sessões permitir edição e a pessoa selecionar três dias úteis
- **THEN** o sistema MUST impedir prévia e confirmação e informar que o total de sessões não pode ser menor que a frequência semanal

#### Scenario: Nova frequência válida

- **WHEN** um pacote de dez sessões permitir edição e a pessoa substituir dois dias úteis por três dias úteis distintos
- **THEN** a contratação MUST usar frequência efetiva três sem modificar a frequência ou a descrição do pacote administrativo

#### Scenario: Alteração após a prévia

- **WHEN** os dias efetivos forem alterados depois de uma prévia válida
- **THEN** a confirmação MUST permanecer indisponível até uma nova prévia com os dias atuais

### Requirement: Confirmação cria contratação e agendamentos como uma operação idempotente

A confirmação MUST revalidar pacote, paciente, dias efetivos, permissão de
edição, sessões suficientes, horário e disponibilidade. Em uma única operação
lógica, MUST criar a contratação, seu snapshot imutável e os agendamentos
vinculados. MUST usar chave de idempotência ou mecanismo equivalente e não
deixar persistência parcial. Mudança das condições do pacote após a prévia MUST
exigir nova simulação antes da criação.

#### Scenario: Confirmação bem-sucedida

- **WHEN** uma prévia válida for confirmada com uma chave de idempotência nova
- **THEN** o sistema MUST criar uma contratação e exatamente a quantidade contratada de agendamentos associados, somente nos dias úteis efetivos

#### Scenario: Falha ao criar uma sessão da contratação

- **WHEN** qualquer sessão falhar na revalidação ou persistência durante a confirmação
- **THEN** o sistema MUST reverter a operação e não deixar contratação ou conjunto parcial de agendamentos confirmados

#### Scenario: Repetição da mesma confirmação

- **WHEN** a mesma confirmação for recebida novamente com a mesma chave de idempotência e o mesmo escopo
- **THEN** o sistema MUST retornar o resultado previamente criado sem duplicar contratação ou agendamentos

#### Scenario: Política ou definição mudou após a prévia

- **WHEN** a política de edição, os dias, o total de sessões ou outras condições relevantes do pacote forem alterados entre prévia e confirmação
- **THEN** a API MUST rejeitar a prévia desatualizada sem persistência parcial e a interface MUST solicitar atualização do pacote e nova prévia

### Requirement: Contratação preserva snapshot e rastreabilidade dos atendimentos

Cada contratação MUST registrar pacote de origem e snapshot de serviço, unidade,
descrição identificadora, quantidade, valor, dias configurados, política de
edição, dias efetivos, frequência e datas confirmadas. Cada agendamento de
pacote MUST referenciar a contratação; agendamentos convencionais MUST continuar
sem vínculo obrigatório. Contratações históricas MUST manter seus dados, mesmo
que antecedam a nova política.

#### Scenario: Alteração administrativa posterior do pacote

- **WHEN** uma contratação já confirmada for consultada após tentativa de alteração administrativa do pacote de origem
- **THEN** o sistema MUST apresentar as condições originalmente contratadas e seus agendamentos vinculados sem recalculá-los pela definição atual

#### Scenario: Agendamento convencional existente

- **WHEN** um agendamento individual existente ou criado manualmente não for originado de pacote
- **THEN** o sistema MUST preservá-lo como agendamento sem vínculo de contratação de pacote e com seu comportamento atual

#### Scenario: Dias efetivos diferentes dos configurados

- **WHEN** uma contratação permitida usar terça e quinta a partir de um pacote de segunda e sexta
- **THEN** a consulta MUST distinguir os dias originais dos dias contratados e conservar a descrição do pacote de origem sem renomeá-lo

#### Scenario: Contratação anterior com fim de semana

- **WHEN** uma contratação anterior à mudança possuir sessões de sábado ou domingo
- **THEN** o sistema MUST preservá-las e apresentá-las no histórico sem cancelamento, remarcação ou mudança de quantidade automática
