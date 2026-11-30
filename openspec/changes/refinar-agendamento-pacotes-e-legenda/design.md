# Design

## Context

O diálogo atual de pacote está em
`src/features/packages/components/package-appointment-dialog.tsx`. Ele já
coordena catálogos dependentes, prévia e confirmação por meio dos adaptadores
existentes, mas apresenta os controles nativos em uma grade vertical. O
`AppTopbar` monta esse diálogo ao lado do agendamento manual.

A agenda semanal já renderiza os quatro grupos de status em um `aside` após a
matriz rolável. A estrutura atual usa uma área relativamente alta e não a
mantém visível durante o crescimento/rolagem da página. A tarja deve ficar
fixa no rodapé visível da área de conteúdo, inclusive na consulta do horário
`20:00`, com espaço reservado para que o conteúdo final não fique oculto. As
mudanças de contrato e escopo de unidade das changes ativas
`agendamento-automatico-por-pacotes` e
`selecionar-unidade-agendamento-por-pacote` são dependências; esta change não as
substitui.

## Goals / Non-Goals

**Goals:**

- Melhorar a hierarquia visual e a acessibilidade do fluxo de pacote sem
  duplicar estado, validação de domínio ou chamadas HTTP.
- Fazer a ação de prévia, o seletor de horário e os campos dependentes
  comunicarem claramente seus estados.
- Tornar a legenda um elemento compacto, responsivo e visível na área de
  trabalho da agenda.
- Permitir testes determinísticos de abertura, seleção, invalidação da prévia,
  rolagem e foco.

**Non-Goals:**

- Alterar o contrato de prévia/confirmação, a chave de idempotência, a unidade
  efetiva, os papéis `ADMIN`/`BASIC` ou a autorização do servidor.
- Criar calendário operacional, horários de funcionamento, novos status ou
  novas transições de agendamento.
- Transformar `Dia` ou `Lista` em modos funcionais.

## Decisions

### Reutilizar o estado do fluxo e separar apresentação de domínio

O diálogo continuará usando os mesmos estados de seleção, consultas
dependentes, mutations de prévia/confirmação e invalidação da agenda. A
reorganização visual deve adaptar opções de catálogo para controles acessíveis,
sem mover filtragem de unidade ou regras de permissão para componentes visuais.

Alternativa rejeitada: criar um segundo formulário específico para a referência.
Isso duplicaria o contrato de pacote e poderia deixar o botão visual e o fluxo
real divergentes.

### Usar composição responsiva com um único fluxo de foco

O conteúdo do diálogo terá cabeçalho orientativo, campos agrupados por
dependência, seção de dias efetivos e área de ação. Em largura ampla, unidade
fica em uma linha própria, campos relacionados compartilham linha e a ação de
prévia ocupa a largura disponível; em largura compacta, os mesmos elementos
refluem para uma coluna. O foco permanece dentro do diálogo e os nomes dos
campos continuam associados aos seus controles.

Alternativa rejeitada: fixar dimensões da imagem de referência. Isso faria o
diálogo perder conteúdo em telas menores e não atende ao comportamento
responsivo já exigido pela casca.

### Tratar o horário como escolha controlada e não como novo catálogo remoto

O valor do horário continuará sendo a string usada pelo input de pacote e pelo
payload atual. A interface apresentará somente horas inteiras de `07:00` a
`20:00` em uma superfície compacta, destacará a escolha atual e, ao trocar o
valor, invalidará a prévia. As opções não criarão endpoint novo nem substituirão
a validação definitiva da API.

Alternativa rejeitada: carregar horários por chamada a cada abertura ou tecla.
Não há contrato aprovado para esse catálogo e isso aumentaria a superfície da
change sem necessidade para a melhoria visual.

### Fixar a legenda no rodapé visível da área de conteúdo

A legenda permanecerá semanticamente como parte da agenda e usará uma camada
`position: fixed` no rodapé da área de conteúdo, com fundo opaco, z-index local,
sombra leve e espaço reservado no final da matriz. O `AppLayout` fornecerá a
largura atual da sidebar para que a tarja não cubra a navegação em viewport
ampla; em viewport compacta, a barra ocupará a largura disponível. A composição
poderá refluir em telas estreitas sem cobrir o cartão do horário `20:00`.

Alternativa rejeitada: footer global fixo no layout da aplicação. A referência
mostra a legenda dos estados da agenda, não um rodapé institucional; um footer
global consumiria espaço em todas as telas e não resolveria a leitura dos
status. A camada fixa continua limitada à agenda renderizada.

### Preservar uma única fonte para rótulos, descrições e cores

Os quatro grupos atuais continuarão derivados da mesma definição de
apresentação: amarelo para aguardando, verde para atendida, grafite para
cancelado e vermelho para falta. O novo tamanho, espaçamento e posicionamento
serão testados separadamente da semântica, evitando que uma mudança visual
altere o status retornado.

### Recuar cartões sem normalizar horários

Os cartões da matriz receberão um recuo visual interno nas quatro direções,
mantendo a borda da célula de hora identificável quando o cartão começar
exatamente na hora rotulada ou em minuto intermediário. O cálculo temporal
continuará usando os minutos reais do agendamento, incluindo `07:10`; nenhum
valor será arredondado na apresentação ou no payload.

Alternativa rejeitada: ajustar o horário para a hora cheia mais próxima. Isso
perderia informação do agendamento e faria a grade divergir da API.

## Risks / Trade-offs

- [O seletor de horário pode perder foco ao fechar ou selecionar uma opção] →
  manter um controle nomeado, devolver foco ao acionador e cobrir teclado,
  Escape e seleção nos testes de interação.
- [A tarja fixa pode esconder o fim da matriz em uma viewport baixa] → reservar
  espaço responsivo equivalente à altura da tarja e verificar o último cartão
  no horário `20:00` com rolagem, além de testar a composição em telas
  estreitas.
- [O recuo pode reduzir demais cartões muito curtos] → aplicar um mínimo visual
  seguro, preservar o cálculo temporal e cobrir horários intermediários no teste
  da grade.
- [A conversão de selects nativos para controles pesquisáveis pode alterar
  consultas de teste] → preservar rótulos acessíveis e contratos de valor, e
  atualizar os testes para comportamento em vez de detalhes de implementação.
- [A change de contrato de pacote ainda está incompleta] → bloquear a entrega
  integrada desta experiência até os endpoints existentes estarem disponíveis;
  não alterar o adaptador para mascarar ausência de contrato.
- [A inspeção em jsdom não calcula layout real] → validar classes/atributos
  observáveis nos testes e complementar com inspeção visual local em viewport
  ampla, compacta e com matriz rolável.

## Migration Plan

1. Confirmar que as changes de contrato e unidade do agendamento por pacote
   estão disponíveis no ambiente integrado, sem modificar seus payloads.
2. Reestruturar o diálogo e o acionador, mantendo os estados/mutations atuais;
   adicionar cobertura de interação, teclado, erro e prévia obsoleta.
3. Reestruturar a legenda da agenda como tarja compacta e afixada; adicionar
   cobertura de quatro status, rolagem e viewport estreita.
4. Atualizar os READMEs dos módulos afetados com a nova apresentação e suas
   limitações, executar testes direcionados, lint e build.
5. Se for necessário reverter, remover a composição visual nova e restaurar o
   layout anterior; nenhum dado, migration, endpoint ou cache persistido exige
   rollback.
