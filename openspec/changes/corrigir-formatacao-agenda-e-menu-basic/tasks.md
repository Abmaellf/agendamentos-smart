# Tasks

## 1. Datas da prévia de contratação

- [x] 1.1 Implementar a formatação pt-BR no resumo da prévia, convertendo
  `firstDate` e `lastDate` para `dd/MM/yyyy` somente na apresentação; verificar
  no teste de integração que `17/12/2026` é exibido e que o payload técnico
  continua usando a data ISO.
- [x] 1.2 Aplicar a mesma formatação às datas de cada sessão listada na prévia,
  preservando o horário `HH:mm` e os valores usados na confirmação; verificar
  lista com múltiplas sessões e ausência de texto `2026-12-17` na superfície
  visível.
- [x] 1.3 Atualizar `src/features/packages/README.md` para documentar que a
  prévia localiza datas para pt-BR sem alterar o contrato; verificar a
  consistência do texto com a delta spec e com os testes do diálogo.

## 2. Hoje, seleção e grade da agenda

- [x] 2.1 Separar a aparência da data selecionada da indicação `Hoje`, mantendo
  a tarja verde e o rótulo exclusivamente na coluna cuja chave coincide com a
  data corrente; verificar semanas atual, anterior/posterior e seleção de uma
  data diferente de hoje no teste de integração da agenda. Evidência: novos
  cenários de `data-today`/`data-selected` passaram; a suíte ainda registra
  cinco falhas preexistentes relacionadas a `Novo agendamento`.
- [x] 2.2 Ajustar a camada visual dos divisores para que as linhas horizontais
  atravessem também a coluna de hoje e coexistam com o fundo de seleção;
  verificar por DOM/classes que todas as colunas possuem os divisores nos
  estados hoje selecionado, hoje não selecionado e semana sem hoje. Evidência:
  teste de grade contínua passou com 13 divisores.
- [x] 2.3 Atualizar `src/features/appointments/README.md` descrevendo a
  distinção entre data selecionada e data corrente e a continuidade da grade;
  verificar revisão textual com `rg` e os cenários da spec. Evidência: README
  atualizado e suíte direcionada executada.

## 3. Visibilidade do menu para BASIC

- [x] 3.1 Aplicar a regra de apresentação ao menu lateral confirmado para
  `BASIC`, ocultando Importar pacientes e agendamentos, Serviços e filhos,
  Configurações, Profissionais e Financeiro nas variantes desktop e compacta;
  verificar ausência de links, botões e itens indisponíveis no teste da
  sidebar. Evidência: teste desktop/compacto para `BASIC` passou.
- [x] 3.2 Preservar as entradas permitidas e a visibilidade vigente para
  `ADMIN`/outros papéis, incluindo navegação por Serviços quando aplicável;
  verificar presença, rota e estado ativo no teste de papel administrativo.
  Evidência: suíte `app-sidebar.test.tsx` passou 9/9.
- [x] 3.3 Manter o comportamento de rota direta e não transformar a ocultação
  visual em autorização; verificar que nenhum endpoint, payload ou rota foi
  alterado e atualizar `src/components/AppSidebar/README.md` com o limite
  explícito. Evidência: nenhuma rota ou endpoint foi alterado; README da
  sidebar atualizado.

## 4. Verificação integrada

- [x] 4.1 Executar os testes direcionados da prévia, agenda e sidebar e
  confirmar os cenários de datas pt-BR, hoje/semana anterior, grade contínua e
  menus por papel; registrar falhas preexistentes separadamente. Evidência:
  `package-appointment-dialog.integration.test.tsx` 19/19 e
  `app-sidebar.test.tsx` 9/9; a suíte da agenda passou nos novos cenários e o
  conjunto direcionado terminou com 55 testes aprovados e 5 falhas antigas que
  ainda procuram `/novo agendamento/i`, enquanto a interface expõe
  `Agendamento de Pacotes`.
- [x] 4.2 Executar `npm run lint` e `npm run build`, registrando qualquer erro
  que já exista no checkout e confirmando que a change não introduziu contrato
  ou erro de TypeScript. Evidência: `npm run build` passou; `npm run lint`
  continua falhando com 18 erros preexistentes em
  `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, fora
  do escopo desta change.
- [x] 4.3 Executar `openspec validate corrigir-formatacao-agenda-e-menu-basic
  --strict` e revisar se proposal, deltas, design, tarefas e READMEs refletem o
  escopo real antes da implementação. Evidência: validação estrita passou com
  `Change 'corrigir-formatacao-agenda-e-menu-basic' is valid`.

## 5. Affordance visual da célula de hora

- [x] 5.1 Exibir um botão visual de ação com `+` somente nas células livres e
  futuras quando houver hover ou foco, mantendo o botão acessível existente,
  o clique e a abertura do modal de pacote. Evidência: affordance circular
  centralizada com `Plus`, acima da camada de grade, com suporte a hover e
  foco.
- [x] 5.2 Cobrir hover, foco e ausência em célula indisponível com teste de
  integração e atualizar o README da agenda para documentar a affordance.
  Evidência: `agenda-cell-entry.integration.test.tsx` passou 8/8, incluindo
  hover/foco e células não elegíveis; README atualizado.
- [x] 5.3 Executar os testes direcionados da agenda, `npm run build` e a
  validação estrita do OpenSpec, registrando falhas preexistentes sem ampliar
  o escopo. Evidência: build e `openspec validate --strict` passaram; as
  falhas antigas da suíte ampla continuam limitadas aos testes que procuram
  `/novo agendamento/i`.

## 6. Borda de hover sobreposta por grade e cartões

- [x] 6.1 Renderizar a borda de hover em uma camada própria da matriz, acima da
  grade e dos cartões, calculando sua posição pela data/hora em hover e pela
  geometria visual das linhas. Evidência: `weekly-appointments-hover-border`
  é filho direto da matriz, usa `z-[5]`, `box-border`, as quatro bordas e
  `pointer-events-none`, com posição derivada de `visualHourRows` e do índice
  visual da coluna.
- [x] 6.2 Cobrir hover em célula livre, hover em cartão e saída do cursor com
  teste de integração, garantindo quatro lados da borda e remoção do overlay.
  Evidência: os cenários de
  `appointments-page.integration.test.tsx` passaram para célula livre e
  cartão, inclusive com remoção após `mouseLeave`.
- [x] 6.3 Executar a suíte direcionada da agenda, o build, o `git diff --check`
  e a validação estrita do OpenSpec, registrando falhas preexistentes.
  Evidência: 35 testes direcionados passaram; 5 falhas antigas continuam
  limitadas à busca por `/novo agendamento/i`; `npm run build`, `git diff
  --check` e `openspec validate corrigir-formatacao-agenda-e-menu-basic
  --strict` passaram.

## 7. Campo de data inicial do agendamento por pacote

- [x] 7.1 Substituir o `input type="date"` do `PackageAppointmentDialog` por
  um campo controlado com máscara `dd/MM/yyyy`, validação de data civil e
  sincronização com `defaultDate`/`initialSlot`, mantendo `startDate` em ISO
  para a lógica e os payloads. Evidência: `startDateInput` controla a exibição,
  `parseDateInput` valida datas reais e `startDate` permanece ISO.
- [x] 7.2 Atualizar os testes de integração do diálogo para verificar a data
  visual `dd/MM/yyyy`, a conversão do payload para `yyyy-MM-dd` e o bloqueio
  de entradas incompletas ou inválidas. Evidência: suíte do diálogo passou
  21/21, incluindo máscara, conversão e rejeição de `31/02/2026`.
- [x] 7.3 Atualizar a documentação de implementação e executar os testes do
  diálogo, `npm run build`, `git diff --check` e a validação estrita do
  OpenSpec, registrando falhas preexistentes separadamente. Evidência:
  `package-appointment-dialog.integration.test.tsx` passou 21/21; o documento
  de implementação foi atualizado; `npm run build`, `git diff --check` e
  `openspec validate corrigir-formatacao-agenda-e-menu-basic --strict`
  passaram.

## Workflow follow-up

- Implementar somente após revisão dos artefatos e coordenação com as changes
  ativas que também tocam a agenda e a experiência de pacotes.
- Atualizar os checkboxes com evidência real durante a aplicação; não concluir
  a change apenas pela validação estrutural.
- Arquivar somente após implementação, documentação, testes e validação estrita
  concluídos.
