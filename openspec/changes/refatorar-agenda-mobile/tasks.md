# Tasks

## 1. Contexto responsivo e navegação de data

- [x] 1.1 Consolidar o sinal de viewport mobile/compacta usado pelo topbar e pela agenda, escopando a variante ao contexto `/appointments`; verificar nos testes de `AppTopbar` que pesquisa, `Hoje`, `Agendar` e `Semana`/`Dia`/`Lista` desaparecem somente no mobile, que `Agendamento de Pacotes` permanece acessível e que a composição desktop não muda. Evidência: `npm run test -- src/components/__tests__/app-topbar.test.tsx --run` (11 testes aprovados).
- [x] 1.2 Adicionar o deslocamento diário ao estado compartilhado de data e selecionar o passo diário no mobile, preservando o passo semanal no desktop e a seleção direta pelo calendário; verificar com testes de navegação que anterior/próximo alteram exatamente um dia no mobile e uma semana no desktop. Evidência: `npm run test -- src/components/__tests__/app-topbar.test.tsx --run` (navegação diária e semanal aprovadas).
- [x] 1.3 Atualizar a documentação da feature de agendamentos para registrar a distinção entre navegação diária mobile, navegação semanal desktop e ações preservadas; verificar a revisão do README contra a spec e com `rg` para não prometer autorização ou contrato novo. Evidência: seção `Apresentação mobile` em `src/features/appointments/README.md`, revisada com `rg`.

## 2. Agenda mobile de um dia e régua afixada

- [x] 2.1 Adaptar a composição da agenda para renderizar somente a data selecionada em viewport mobile, mantendo a grade de cinco dias em viewport ampla, os estados de carregamento/erro/vazio, os cartões, o fuso, a duração e a ação da hora corrente; verificar com a integração de `appointments-page` que somente uma coluna mobile é exibida e que a consulta é atualizada ao atravessar o intervalo semanal. Evidência: `npm run test -- src/features/appointments/__tests__/appointments-page.integration.test.tsx --run` (30 testes aprovados, incluindo travessia de semana).
- [x] 2.2 Ajustar o cabeçalho mobile para manter título/contexto, remover o bloco decorativo grande do calendário e apresentar o dia/data selecionados com o selo `Hoje` sem transformá-lo em botão; verificar por testes de DOM/acessibilidade que os cabeçalhos das outras datas e o espaço dos controles removidos não permanecem. Evidência: mesma suíte de integração, com verificações de cabeçalho, controles ausentes e coluna única.
- [ ] 2.3 Afixar a régua de horários na lateral do scroller mobile com fundo opaco, largura estável, z-index local e sem bloquear cartões; verificar classes/estilos observáveis, foco e leitura de `07:00` a `20:00` nos testes da agenda e realizar inspeção visual com rolagem horizontal e cartões simultâneos. Bloqueio visual registrado em 2026-11-30: CUA não disponibilizou navegador (`browsers: []`); classes e comportamento DOM foram verificados nos testes da agenda.
- [x] 2.4 Atualizar a documentação da feature para explicar a coluna única mobile, a régua afixada e a preservação da grade semanal desktop; verificar consistência com a delta spec e registrar qualquer limitação visual encontrada. Evidência: seção `Apresentação mobile` em `src/features/appointments/README.md`, revisada contra a delta spec.

## 3. Legenda de status recolhida e acessível

- [x] 3.1 Reutilizar a definição de apresentação dos status para criar o botão `Status` recolhido por padrão e a lista suspensa informativa com os cinco grupos: amarelo, azul, verde, grafite e vermelho, incluindo rótulo, descrição e estados canônicos; verificar no teste de integração que a lista abre sem chamada HTTP, não filtra cartões e exibe todas as correspondências. Evidência: `npm run test -- src/features/appointments/__tests__/appointments-page.integration.test.tsx --run` (30 testes aprovados).
- [x] 3.2 Implementar fechamento por `Escape`, clique fora e nova ativação, `aria-expanded`/relação com a lista e retorno de foco ao acionador; verificar navegação por teclado, ausência de corte em viewport estreita e que nenhum status ou agendamento é alterado. Evidência: mesma suíte, com Escape, toggle, clique fora, foco e contagem de requests cobertos.
- [x] 3.3 Preservar a legenda expandida desktop e reconciliar sua apresentação com a change ativa `refinar-agendamento-pacotes-e-legenda`; verificar testes separados para desktop/mobile e atualizar o README da feature com a regra de divulgação mobile e o mapeamento de `REAGENDADO`. Evidência: testes existentes de legenda desktop + cenário mobile e seção `Apresentação mobile` atualizada no README.

## 4. Verificação integrada da change

- [x] 4.1 Executar os testes direcionados de topbar, contexto de data, agenda, grade e ação da hora corrente (`npm run test -- src/components/__tests__/app-topbar.test.tsx src/features/appointments/__tests__/appointments-page.integration.test.tsx src/features/appointments/__tests__/current-hour-action.integration.test.tsx src/features/appointments/__tests__/weekly-grid.test.ts --run`) e registrar falhas introduzidas versus bloqueios preexistentes. Evidência: execução integrada aprovada em 2026-11-30, com 4 arquivos e 53 testes aprovados.
- [x] 4.2 Executar `npm run lint` e `npm run build`; confirmar que a variante mobile não introduziu erro de TypeScript, acessibilidade, layout ou contrato HTTP e registrar separadamente qualquer falha preexistente. Evidência: `npm run lint` aprovado; `npm run build` aprovado com TypeScript/Vite, apenas o aviso existente de chunk principal acima de 500 kB.
- [ ] 4.3 Fazer inspeção visual local em viewport compacta e ampla, cobrindo controles removidos, navegação diária, uma coluna, régua afixada, lista de status aberta/fechada, foco, rolagem e ação da hora corrente; registrar o resultado no encerramento da change ou o bloqueio real de ambiente. Bloqueio registrado em 2026-11-30: não há navegador CUA disponível nesta sessão.
- [x] 4.4 Executar `openspec validate refatorar-agenda-mobile --strict` e revisar se proposal, delta spec, design, tarefas e README refletem o estado real; só então solicitar a aplicação ou arquivamento da change. Evidência: validação estrita aprovada em 2026-11-30; as tarefas visuais 2.3 e 4.3 permanecem abertas por falta de navegador CUA.

## Workflow follow-up

- Implementar somente após revisão dos artefatos e confirmação de que as changes ativas de legenda e hora corrente foram reconciliadas.
- Marcar tarefas com evidência real durante a implementação; não concluir a change apenas porque a validação estrutural passou.
- Arquivar somente após implementação, testes, documentação, inspeção visual e validação estrita concluídos.
