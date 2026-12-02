# Proposal

## Why

Na viewport mobile, a tela de agendamentos herda controles e a matriz semanal
pensados para telas amplas: pesquisa, ações do topbar, seletor de visualização e
cinco colunas disputam espaço com os cartões e a régua horária. A régua ocupa
mais espaço lateral que o necessário, a ação contextual pode ser cortada ao
abrir o `+` e o controle de status não permanece disponível durante a rolagem.
Uma composição de um único dia, com navegação temporal simples, ações
priorizadas e legenda recolhida, torna a agenda utilizável sem alterar os
contratos de agendamento.

## What Changes

- Na rota `/appointments`, somente em viewport mobile/compacta, reorganizar o
  topo em uma faixa de ações com menu lateral, notificações, perfil e
  `Agendamento de Pacotes`, seguida por uma faixa própria para a navegação de
  data. A composição não deve criar rolagem horizontal; a agenda desktop
  continua com a composição atual.
- Na mesma viewport, ocultar a pesquisa global, o botão `Hoje`, o botão manual
  `Agendar` e o seletor segmentado `Semana`/`Dia`/`Lista`. Retirar também o
  bloco decorativo grande do ícone de calendário do cabeçalho mobile, mantendo
  título e contexto da tela.
- Inicializar a agenda mobile no dia atual e renderizar somente uma coluna de
  dia por vez, com nome do dia, data e selo `Hoje` quando a data selecionada for
  a data atual. A consulta, os cartões, os horários locais, as durações, o
  clique para abrir detalhes e a ação da hora corrente continuam disponíveis.
- Trocar, no mobile, a navegação semanal por navegação diária: os controles
  anterior/próximo devem deslocar exatamente um dia e atualizar a data visível;
  no desktop, os controles continuam deslocando uma semana. A seleção direta
  de data continua acessível pelo controle de calendário.
- Manter a régua de horários afixada na lateral esquerda da matriz mobile
  durante a rolagem horizontal, usando a menor largura estável que preserve a
  leitura dos horários, com fundo opaco, foco/contraste preservados e sem
  cobrir os cartões ou suas áreas de interação.
- Preservar o botão circular `+` da hora corrente e, quando ele for acionado,
  apresentar `Iniciar todos` em uma superfície totalmente visível, próxima ao
  acionador, sem corte por células, cartões, bordas ou rolagem da matriz. Abrir
  a ação não altera dados; a confirmação continua usando o fluxo e o endpoint
  existentes.
- Substituir a legenda sempre expandida do mobile por um botão `Status`,
  recolhido por padrão, com formato totalmente arredondado e mantido visível
  na área da agenda durante a rolagem. Ao acioná-lo, abrir uma lista suspensa
  com cor, rótulo e descrição textual para os cinco grupos visuais existentes:
  amarelo `Aguardando atendimento` (`AGENDADO`/`REAGENDADO`), azul `Em
  atendimento` (`ATENDENDO`), verde `Atendida` (`FINALIZADO`), grafite
  `Cancelado` (`CANCELADO`) e vermelho `Falta` (`FALTA`). A lista é
  informativa, não um filtro de agendamentos.
- Fechar a lista de status por `Escape`, clique fora ou nova ativação do botão,
  devolver o foco ao acionador quando aplicável e manter todos os rótulos
  alcançáveis por teclado e tecnologia assistiva.
- Preservar a agenda semanal, a pesquisa, o botão `Hoje`, o botão manual
  `Agendar`, o seletor `Semana`/`Dia`/`Lista` e a legenda expandida no desktop.
- Não alterar endpoints, payloads, rotas, estados canônicos, regras de status,
  permissões, tenant, unidade ou persistência. Não criar o botão `Agendar
  atendimento` nem o painel de `Sugestão de resolução (mobile)` mostrado na
  referência; a ocultação mobile de `Agendar` não remove o fluxo desktop já
  existente. A imagem anexada `SPEC_REFACTOR_AGENDA_MOBILEpng` é referência de
  composição visual; as remoções e comportamentos deste documento são o
  contrato da change.

## Capabilities

### New Capabilities

<!-- Nenhuma capability nova. -->

### Modified Capabilities

- `weekly-appointments`: adicionar a variante mobile de dia único, navegação por
  dia, régua horária afixada e legenda de status recolhida/expansível, mantendo
  a apresentação semanal existente no desktop.

## Impact

- Front-end: `AppTopbar`/contexto de data, `AppointmentsPage`, composição da
  matriz, ação da hora corrente e legenda da feature `appointments`, além dos
  testes de integração, acessibilidade, responsividade e da documentação do
  módulo.
- HTTP: nenhum endpoint ou formato de payload novo; a consulta existente de
  agendamentos continua sendo a fonte dos cartões e a autoridade permanece na
  API.
- Rotas, dados e permissões: sem alteração de rota, persistência, isolamento de
  tenant, escopo de unidade ou autorização. Ocultar `Agendar` no mobile é
  somente uma decisão de apresentação e não revoga a permissão server-side.
- Coordenação: a legenda desktop deve permanecer compatível com a change ativa
  `refinar-agendamento-pacotes-e-legenda`; a grade e a ação da hora corrente
  devem preservar os contratos visuais das changes ativas relacionadas.
- Fora de escopo: implementar os modos funcionais `Dia` ou `Lista` no desktop,
  criar um filtro por status, alterar a paleta/semântica dos cartões, criar o
  botão `Agendar atendimento`, adicionar o painel de sugestões da imagem,
  remover o fluxo de agendamento por pacote ou criar uma API específica para o
  mobile.
