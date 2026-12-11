# Spec Delta

## MODIFIED Requirements

### Requirement: Cartões preservam o horário local e o estado retornado

Cada agendamento retornado MUST ser apresentado no dia calculado para seu fuso, na posição correspondente ao seu horário local e duração, com paciente, serviço e estado visual correspondente. Cards com intervalos simultâneos MUST compartilhar a mesma faixa temporal e ser distribuídos em linhas ou colunas visíveis, mantendo um card separado por paciente.

#### Scenario: Agendamento retornado no fuso da unidade

- **WHEN** a API retornar um instante e fuso associados ao agendamento
- **THEN** o cartão MUST aparecer na coluna do dia e no horário local calculado para aquele fuso

#### Scenario: Duração ocupa a matriz horária

- **WHEN** a API retornar um agendamento com horário inicial e duração em minutos
- **THEN** o cartão MUST iniciar no horário local correspondente, ocupar visualmente a faixa da duração e permanecer identificável mesmo quando ultrapassar uma linha horária

#### Scenario: Agendamentos simultâneos

- **WHEN** dois ou mais agendamentos do mesmo dia tiverem intervalos de horário sobrepostos
- **THEN** a agenda MUST renderizar um card separado por paciente, preservando a ordem estável dos registros e distribuindo-os sem sobreposição indevida na faixa temporal; quando a largura horizontal da coluna for atingida, os cards excedentes MUST continuar na linha inferior alinhados à esquerda

#### Scenario: Paleta visual definida por estado

- **WHEN** a agenda renderizar um cartão em qualquer um dos seis estados canônicos
- **THEN** `AGENDADO` e `REAGENDADO` MUST usar amarelo com texto preto, `EMATENDIMENTO` e `FINALIZADO` MUST usar verde com texto branco, `CANCELADO` MUST usar grafite com texto branco e `FALTA` MUST usar vermelho com texto branco

#### Scenario: Cartão completo de agendamento

- **WHEN** a agenda renderizar um agendamento retornado pela API
- **THEN** o cartão MUST apresentar de forma legível o primeiro nome do paciente e o nome do serviço dentro da faixa temporal, e MUST manter o horário local, a duração e o estado identificáveis para pessoas que usam tecnologia assistiva

#### Scenario: Contraste e leitura do cartão

- **WHEN** um cartão for exibido em uma coluna diária, em uma faixa estreita de sobreposição ou em uma viewport estreita
- **THEN** suas informações visíveis MUST permanecer legíveis sem barra de rolagem interna; o primeiro nome e o serviço podem ser quebrados ou truncados visualmente para caber no cartão, desde que a identificação completa do paciente, o serviço, o horário e o estado permaneçam disponíveis por nome acessível ou dica contextual

#### Scenario: Pacientes simultâneos em atendimento de grupo

- **WHEN** a API retornar dois ou mais agendamentos aceitos de pacientes distintos com intervalos sobrepostos no mesmo dia
- **THEN** a agenda MUST renderizar um cartão separado por paciente na mesma faixa temporal, mantendo todos identificáveis e distribuindo os excedentes em linhas inferiores quando necessário

### Requirement: Criação envia contrato mínimo e atualiza a agenda

A criação MUST enviar paciente, unidade, serviço, profissional opcional, instante ISO, duração e preço, sem `tenantId`, estado, autoria ou data de criação. Após sucesso, MUST fechar o diálogo e invalidar a agenda. A criação MUST rejeitar sobreposição para o mesmo profissional quando o serviço solicitado for `Atendimento individual`. Para qualquer outro serviço, a criação MUST permitir que o mesmo profissional atenda pacientes diferentes no mesmo intervalo, desde que o paciente não tenha conflito, o serviço tenha capacidade disponível, o profissional ofereça o serviço e esteja disponível no dia.

#### Scenario: Criação bem-sucedida

- **WHEN** a API aceitar um agendamento válido
- **THEN** a interface MUST confirmar o sucesso, limpar/fechar o diálogo e refazer a consulta da agenda

#### Scenario: Conflito ou falha de criação

- **WHEN** a API recusar a criação ou ocorrer falha de rede
- **THEN** o diálogo MUST permanecer aberto e apresentar orientação associada ao erro quando disponível

#### Scenario: Profissional atende dois pacientes em serviço coletivo

- **WHEN** dois pacientes distintos forem agendados no mesmo intervalo, para o mesmo serviço coletivo e com o mesmo profissional
- **THEN** a API MUST aceitar o segundo agendamento enquanto a capacidade do serviço não estiver esgotada

#### Scenario: Profissional exclusivo em atendimento individual

- **WHEN** um segundo paciente for agendado no mesmo intervalo para `Atendimento individual` e o mesmo profissional
- **THEN** a API MUST rejeitar a criação com `PROFESSIONAL_APPOINTMENT_CONFLICT`

#### Scenario: Capacidade coletiva esgotada

- **WHEN** um novo paciente for agendado em serviço coletivo e a quantidade de agendamentos sobrepostos atingir a capacidade configurada
- **THEN** a API MUST rejeitar a criação com `SERVICE_CAPACITY_EXCEEDED`, mesmo que o profissional seja o mesmo

#### Scenario: Conflito do próprio paciente permanece bloqueante

- **WHEN** o paciente já possuir outro agendamento sobreposto
- **THEN** a API MUST rejeitar a criação com `PATIENT_APPOINTMENT_CONFLICT`, independentemente do tipo de serviço

#### Scenario: Criação bem-sucedida em horário já ocupado

- **WHEN** a pessoa criar para um paciente distinto um agendamento com intervalo sobreposto e a API confirmar capacidade disponível
- **THEN** a interface MUST confirmar o sucesso, limpar/fechar o diálogo, refazer a consulta da agenda e apresentar o novo paciente como cartão separado no mesmo intervalo

#### Scenario: Conflito ou capacidade esgotada

- **WHEN** a API recusar a criação por conflito de paciente, conflito de profissional, capacidade esgotada ou falha de rede
- **THEN** o diálogo MUST permanecer aberto e apresentar orientação associada ao erro quando disponível, sem informar que o agendamento foi criado

#### Scenario: Cada paciente ocupa uma vaga própria

- **WHEN** a pessoa registrar pacientes diferentes para o mesmo serviço e intervalo
- **THEN** a interface MUST enviar uma criação independente para cada paciente e MUST manter a decisão de aceitação ou rejeição da vaga com a API
