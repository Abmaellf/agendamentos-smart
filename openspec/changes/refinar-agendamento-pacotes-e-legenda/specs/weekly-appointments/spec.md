# Spec Delta

## MODIFIED Requirements

### Requirement: A legenda explica as cores dos estados da agenda

A agenda MUST apresentar uma tarja inferior compacta e fixa no rodapé visível da
área de conteúdo, com quatro grupos de cor, rótulo e descrição: amarelo
“Aguardando atendimento” / “Paciente agendado”; verde “Atendida” / “Atendimento
realizado”; grafite “Cancelado” / “Agendamento cancelado”; vermelho “Falta” /
“Paciente não compareceu”. A informação textual MUST permanecer disponível sem
depender somente da cor.

#### Scenario: Legenda da referência visual

- **WHEN** a agenda renderizar a matriz horária
- **THEN** MUST exibir os quatro grupos na tarja inferior, com rótulos,
  descrições e cores correspondentes aos cartões, usando uma proporção menor
  que a legenda atual e sem perder legibilidade

#### Scenario: Tarja fixa durante a rolagem até 20:00

- **WHEN** a matriz da agenda exigir rolagem vertical ou horizontal
- **THEN** a tarja MUST permanecer fixa no rodapé visível da área de conteúdo,
  inclusive enquanto a pessoa rolar até o horário `20:00`, com fundo opaco e
  prioridade visual suficiente para continuar identificável, sem cobrir
  cartões, régua ou controles interativos

#### Scenario: Acessibilidade da legenda

- **WHEN** uma pessoa navegar pela tarja usando tecnologia assistiva
- **THEN** cada grupo MUST ser anunciado com seu estado e sua descrição,
  independentemente da percepção da cor, e o conteúdo MUST permanecer
  alcançável por teclado quando houver rolagem

### Requirement: A matriz permanece utilizável em telas estreitas

Em uma viewport estreita, a agenda MUST preservar a régua de horários, a
identificação dos dias e a leitura dos cards, podendo permitir rolagem
horizontal controlada para as cinco colunas sem sobreposição indevida do
cabeçalho ou da tarja de estados afixada.

#### Scenario: Grade em viewport estreita

- **WHEN** a agenda for exibida em uma tela estreita
- **THEN** a régua, os cabeçalhos de dia/data, os cards e a tarja MUST
  continuar acessíveis e identificáveis, mesmo que a matriz exija rolagem
  horizontal

#### Scenario: Tarja compacta em viewport estreita

- **WHEN** a largura disponível não comportar os quatro grupos em uma única
  linha
- **THEN** os grupos MUST se reorganizar ou permitir rolagem controlada dentro
  da área da tarja, sem cortar rótulos, descrições ou alvos de interação

#### Scenario: Conteúdo não é coberto pela tarja

- **WHEN** a tarja estiver afixada enquanto a pessoa consultar o fim da matriz
- **THEN** a área útil da agenda MUST reservar espaço suficiente para que o
  último cartão, incluindo o horário `20:00`, e a régua permaneçam totalmente
  visíveis e interagíveis acima da tarja

#### Scenario: Borda da hora permanece visível ao redor dos cartões

- **WHEN** um cartão começar na borda de uma hora ou em um minuto intermediário,
  como `07:10`, `07:30` ou `08:45`
- **THEN** a interface MUST manter um recuo interno vertical e horizontal entre
  o cartão e a célula da hora, preservando a linha da régua/célula visível sem
  arredondar, mover ou alterar o horário real do agendamento
