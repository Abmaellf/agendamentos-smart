# Tasks

## 1. Dependências e contratos preservados

- [x] 1.1 Confirmar a disponibilidade integrada das changes
  `agendamento-automatico-por-pacotes` e `selecionar-unidade-agendamento-por-pacote`
  antes da implementação visual; verificar os endpoints de prévia/confirmação,
  `unitId`, fingerprint e `Idempotency-Key` sem alteração de payload.
- [x] 1.2 Registrar no README da feature de pacotes a separação entre a
  experiência visual desta change e a autoridade do contrato/API; verificar que
  o texto não promete autorização no frontend nem reserva durante a prévia.

## 2. Experiência de agendamento por pacote

- [x] 2.1 Reorganizar a entrada do topbar e o diálogo de pacote com cabeçalho
  orientativo, hierarquia visual da referência, campos dependentes, marcadores
  de obrigatoriedade e composição em duas colunas/uma coluna; verificar no
  teste de integração que `Agendar` e `Agendamento de Pacotes` permanecem
  distintos e que todos os campos têm nomes acessíveis.
- [x] 2.2 Substituir a apresentação pouco orientada dos catálogos por controles
  pesquisáveis/selecionáveis compatíveis com unidade, paciente, pacote e
  profissional, preservando as consultas condicionais e a restrição visual de
  `BASIC`; verificar carregamento, vazio, erro e troca de unidade nos testes
  existentes de `package-appointment-dialog`.
- [x] 2.3 Implementar o seletor visual de horário, com opções claras, valor
  selecionado, foco, teclado e fechamento por `Escape`; verificar que a troca
  de horário atualiza o campo, invalida a prévia anterior e não cria uma
  chamada de catálogo HTTP nova.
- [x] 2.4 Dar destaque à ação `Gerar prévia` como ação primária de largura
  integral e preservar os estados de desabilitado/carregamento, prévia,
  confirmação, erro e ausência de reserva; verificar formulário incompleto,
  prévia válida, prévia obsoleta e confirmação idempotente na suíte de pacote.
- [x] 2.5 Atualizar `src/features/packages/README.md` e os testes de topbar com
  a composição responsiva e o fluxo visual entregue; verificar consistência de
  rótulos, dependências, ações e limites com a spec da capability.

## 2.6 Horários inteiros no agendamento por pacote

- [x] 2.6 Restringir o seletor de horário a `07:00`, `08:00` e demais horas
  inteiras até `20:00`, removendo opções de meia hora sem alterar o payload ou
  a validação definitiva da API; cobrir a ausência de `07:30`/`08:30` no teste
  de integração do diálogo.

## 3. Tarja de estados da agenda

- [x] 3.1 Reestruturar a legenda inferior da agenda como tarja compacta com os
  quatro estados, descrições e cores existentes, reduzindo espaçamento e
  proporção sem alterar o mapeamento semântico; verificar os quatro grupos e
  suas descrições no teste de integração da agenda.
- [x] 3.2 Afixar a tarja no limite inferior da área da agenda com comportamento
  local, fundo opaco, prioridade visual e espaço reservado para o fim da
  matriz; verificar por atributos/classes e inspeção visual que ela não cobre
  cartões, régua ou controles durante rolagem.
- [x] 3.3 Garantir a composição em viewport estreita, permitindo refluimento ou
  rolagem controlada dos grupos sem cortar texto ou foco; verificar o cenário de
  largura reduzida e atualizar `src/features/appointments/README.md` com a
  regra de tarja afixada.
- [x] 3.4 Fixar a tarja no rodapé visível da área de conteúdo durante a rolagem
  vertical até o horário `20:00`, compensando a largura da sidebar em viewport
  ampla e reservando espaço responsivo para o último cartão não ficar coberto.
- [x] 3.5 Aplicar recuo visual interno aos cartões da matriz, mantendo as
  bordas das células de hora visíveis para inícios exatos e intermediários como
  `07:10`, sem alterar os minutos reais do agendamento; cobrir o cenário na
  suíte de agenda/grade.

## 4. Verificação integrada

- [x] 4.1 Executar os testes direcionados do diálogo/topbar de pacote e da
  agenda (`npm run test -- src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx src/components/__tests__/app-topbar.test.tsx src/features/appointments/__tests__/appointments-page.integration.test.tsx`)
  e registrar falhas introduzidas versus bloqueios preexistentes.
- [x] 4.2 Executar `npm run lint` e `npm run build`; confirmar que a mudança não
  introduziu erro de TypeScript, acessibilidade ou contrato HTTP e registrar
  separadamente qualquer falha já conhecida do repositório.
- [x] 4.3 Executar `openspec validate refinar-agendamento-pacotes-e-legenda
  --strict` e revisar se proposal, specs, design, tarefas e READMEs refletem o
  escopo real antes de solicitar implementação/arquivamento.
- [ ] 4.4 Fazer inspeção visual local da referência em viewport ampla, estreita,
  matriz rolável e diálogo com seletor de horário aberto; verificar proporções,
  contraste, foco, ausência de sobreposição e registrar o resultado no
  encerramento da change.
  - Bloqueio registrado em 2026-11-29: o servidor local iniciou, mas a sessão
    CUA não disponibilizou navegador para abrir a aplicação (`No browser is
    available`). Os contratos visuais foram cobertos por testes de DOM/classes,
    lint e build; a inspeção visual presencial permanece pendente.
- [x] 4.5 Reexecutar a suíte direcionada, lint, build e validação estrita após
  os ajustes de horários inteiros e tarja fixa, registrando o resultado e
  qualquer bloqueio visual remanescente.
- [x] 4.6 Reexecutar as verificações afetadas após o recuo dos cartões e
  registrar que horários intermediários continuam posicionados pelo minuto
  real, sem arredondamento.

## Workflow follow-up

- Implementar somente após revisão dos artefatos e confirmação das dependências
  de contrato de pacote.
- Marcar as tarefas com evidência real durante a execução; não concluir a
  change apenas por a validação estrutural passar.
- Arquivar somente após implementação, testes, documentação e validação estrita
  concluídos.
