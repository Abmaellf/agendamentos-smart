# Design

## Context

Consulte `proposal.md` para a motivação e `specs/weekly-appointments/spec.md`
para o contrato observável. Hoje o `AppTopbar` concentra pesquisa, data,
navegação semanal e as ações de agendamento; a data selecionada é compartilhada
por `AppShellDateProvider`. `AppointmentsPage` calcula a semana e renderiza a
matriz com todas as colunas, a régua lateral, a ação da hora corrente e a
legenda expandida. O `AppLayout` já distingue uma viewport compacta pela mídia
da casca.

A solução precisa conviver com as changes ativas de tarja/legenda e de ação da
hora corrente. A consulta existente de agendamentos e os status retornados pela
API são preservados; o frontend continua sem autoridade sobre tenant,
permissão, conflito ou transição de estado.

## Goals / Non-Goals

**Goals:**

- Reutilizar uma única data selecionada para topbar, cabeçalho do dia, query e
  matriz, diferenciando apenas o passo de navegação em mobile e desktop.
- Fazer o mobile renderizar uma coluna sem duplicar a geometria de cartões,
  duração, sobreposição, fuso e ação da hora corrente já existentes.
- Remover controles mobile do DOM/fluxo de foco quando o requisito pedir
  ocultação, mantendo o acesso às ações que a referência preserva.
- Tornar a régua horizontalmente afixada e a legenda de status uma divulgação
  informativa, com foco e fechamento previsíveis.
- Manter a composição semanal desktop e a compatibilidade com as changes de
  legenda e de hora corrente em andamento.

**Non-Goals:**

- Criar os modos funcionais `Dia` ou `Lista` no desktop.
- Criar filtro ou alteração de agendamentos por status; o botão `Status` apenas
  explica cores e rótulos.
- Alterar endpoint, payload, cache, persistência, autenticação, autorização,
  regras de unidade/tenant ou transições de status.
- Reestruturar o diálogo de agendamento manual ou por pacote.

## Decisions

### 1. Variante mobile escopada à rota e à viewport compacta

O estado de viewport compacta usado pela casca será a única referência para
decidir a composição mobile. O topbar receberá ou derivará o contexto da rota de
agendamentos para remover pesquisa, `Hoje` e `Agendar` somente ali; as outras
telas continuam com o topbar global. A página usará o mesmo sinal para trocar a
matriz e a legenda, evitando esconder elementos apenas por CSS enquanto eles
continuam no fluxo de foco.

Alternativa rejeitada: aplicar seletores CSS genéricos em toda a aplicação.
Isso esconderia ações em telas que não pertencem ao escopo e poderia manter
atalhos de teclado apontando para controles invisíveis.

### 2. Data compartilhada com passo configurável

`selectedDate` continua sendo a fonte única. O contexto de data ganhará uma
operação de deslocamento diário para o mobile, enquanto o deslocamento semanal
existente continuará sendo usado no desktop. O seletor direto de data usará o
mesmo estado. A consulta continuará usando o endpoint e o formato atuais; a
grade semanal carregada será filtrada para a data selecionada no mobile e será
reconsultada quando a mudança atravessar o intervalo semanal atualmente
carregado.

Alternativa rejeitada: manter uma segunda data local na página. Isso faria o
texto do topbar, o cabeçalho e os cartões divergirem após navegação ou seleção
direta.

### 3. Reutilizar a grade e selecionar uma única coluna

O cálculo de posição, duração, sobreposições, fuso, cartões e ação da hora
corrente permanecerá compartilhado. A composição escolherá todas as colunas em
viewport ampla e somente a coluna cuja chave coincide com `selectedDate` em
viewport mobile. Se o dia selecionado ainda não estiver no intervalo carregado,
a consulta do novo intervalo deverá completar antes de declarar o estado vazio.

Alternativa rejeitada: criar um componente de agenda diária independente. Isso
duplicaria a lógica temporal e aumentaria o risco de cores, acessibilidade e
status divergirem entre desktop e mobile.

### 4. Afixar a régua dentro do scroller da matriz

A régua será uma coluna sticky no eixo horizontal da matriz mobile, com largura
estável, fundo opaco e prioridade visual suficiente para ficar acima das células
sem cobrir cartões. Ela continuará pertencendo ao fluxo vertical da matriz, em
vez de ser um elemento global `fixed`, para acompanhar a rolagem vertical e a
altura variável de grupos simultâneos.

Alternativa rejeitada: fixar a régua na janela inteira. Isso a separaria do
conteúdo quando a pessoa rolasse a página, poderia cobrir o topbar e quebraria a
composição em viewport ampla.

### 5. Disclosure de status com a fonte de apresentação existente

Os rótulos, descrições e classes de cor continuarão derivados de uma única
definição de apresentação. No desktop, o bloco expandido continua sendo
renderizado conforme a mudança de legenda vigente. No mobile, essa mesma
definição será apresentada dentro de um acionador `Status` fechado inicialmente
e de uma superfície informativa aberta sob demanda. A lista não será um menu de
comandos: não selecionará, filtrará nem alterará cartões.

Será reutilizado o primitivo acessível de divulgação já disponível no projeto,
sem dependência nova. O acionador terá `aria-expanded` e relação com a lista;
Escape, clique fora e nova ativação fecham a superfície, e o foco retorna ao
acionador quando a interação tiver começado por ele. A paleta mobile terá cinco
grupos: amarelo para `AGENDADO`/`REAGENDADO`, azul para `ATENDENDO`, verde para
`FINALIZADO`, grafite para `CANCELADO` e vermelho para `FALTA`.

Alternativa rejeitada: manter uma tarja fixa sempre aberta no mobile. Ela ocupa
o espaço útil da grade e contradiz a intenção de mostrar a legenda somente
quando solicitada.

### 6. Preservar ações e contratos existentes

O botão `Agendamento de Pacotes`, notificações, perfil, menu lateral, abertura
de detalhes, seleção de cartões e ação da hora corrente continuam acessíveis no
mobile. A ocultação de `Agendar` é apenas de entrada visual; não muda a
permissão nem remove o fluxo ou o endpoint. As mudanças de data não devem criar
requests por tecla ou endpoint novo, e as mudanças de status continuam
dependendo da resposta confirmada da API.

## Risks / Trade-offs

- [O breakpoint do topbar e o breakpoint da matriz podem divergir] → reutilizar
  o sinal de viewport compacta da casca ou um hook compartilhado e cobrir a
  transição de viewport nos testes.
- [A navegação diária pode exibir dados da semana anterior enquanto uma nova
  faixa carrega] → manter os estados de carregamento/erro da query e só
  apresentar vazio depois que a consulta do intervalo correspondente terminar.
- [A régua sticky pode sobrepor um cartão estreito] → reservar sua coluna,
  usar fundo opaco e z-index local, preservar recuo dos cartões e verificar a
  interação com rolagem horizontal e horários intermediários.
- [A lista de status pode cobrir a última linha ou perder foco em telas baixas]
  → limitar a superfície à área disponível, permitir rolagem interna controlada
  e testar Escape, clique fora e foco por teclado.
- [A remoção de `Agendar` pode reduzir a descoberta da criação manual no
  mobile] → preservar `Agendamento de Pacotes` conforme a referência e registrar
  a decisão como escopo visual, sem alterar o contrato de criação.
- [A change ativa de legenda pode ser arquivada antes desta change] → durante a
  implementação, reconciliar a apresentação desktop com a spec vigente e
  manter a variante mobile recolhida explicitamente separada.

## Migration Plan

1. Consolidar o sinal de viewport compacta e adicionar o passo diário ao estado
   compartilhado de data, preservando o passo semanal desktop.
2. Adaptar o topbar somente na rota de agendamentos e adaptar a composição da
   página para escolher uma ou cinco colunas sem duplicar a grade.
3. Aplicar a posição sticky à régua mobile e trocar a legenda mobile pela
   divulgação `Status`, mantendo a definição de cores e descrições.
4. Atualizar testes de topbar, data, grade, rolagem, foco e status; atualizar o
   README da feature; executar lint, build, testes direcionados e validação
   estrita da change.
5. Em rollback, remover as condições mobile e restaurar a composição anterior;
   nenhum dado, migração ou contrato HTTP exige reversão.

## Open Questions

Não há questão aberta que altere o contrato. A remoção do bloco decorativo do
calendário e a preservação de `Agendamento de Pacotes` são decisões de escopo
extraídas da referência visual e registradas na proposta.
