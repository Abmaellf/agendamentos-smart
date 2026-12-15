# Design

## Context

Ver `proposal.md` para a motivação e os deltas de `application-shell-baseline` e `weekly-appointments` para o comportamento. O topbar compartilhado e `AppointmentsPage` são irmãos no `AppLayout`. Ambos leem `/auth/me`; a página consulta `/api/appointments` com `session.activeUnitId`, período e dados de `/api/units`. O topbar já contém a navegação de data seguida da ação de agendamento. A sessão atual tem um `tenantId` e uma `activeUnitId`; a troca entre tenants não é um contrato existente.

## Goals / Non-Goals

**Goals:**

- Compartilhar um único contexto de unidade exibida entre o botão do topbar e a agenda, mantendo a data compartilhada existente.
- Separar claramente unidade exibida de unidade persistida na sessão.
- Impedir que respostas atrasadas ou ações abertas antes da troca apareçam no contexto novo.

**Non-Goals:**

- Persistir uma preferência de unidade no servidor, no navegador ou na URL.
- Mudar a unidade inicial dos diálogos de criação manual ou por pacote e de outras rotas.
- Alterar o isolamento de tenant ou criar uma API para alternar clínicas.

## Decisions

### Guardar a unidade de visualização na casca da rota

Manter o identificador da unidade exibida em estado compartilhado pelo topbar e pela página de agenda, com ciclo de vida da sessão atual. Inicializar a partir de `activeUnitId` somente após confirmar sua presença no catálogo autorizado. Reinicializar ao mudar a identidade ou o tenant da sessão; ao recarregar a página, voltar à unidade da sessão. Isso mantém topbar e agenda coerentes sem transformar uma escolha de visualização em alteração de `/auth/me`. Alternativas de persistir no backend ou na URL introduziriam contrato e escopo de navegação que não foram pedidos.

### Reutilizar o catálogo e identificar a unidade efetiva em cada consulta

Usar `/api/units` para as opções de `ADMIN` e o `unitId` selecionado como parte dos parâmetros da consulta de agenda. A consulta administrativa fica suspensa enquanto sessão ou catálogo ainda não confirmarem a unidade; uma unidade inicial ausente não é substituída automaticamente. Para `BASIC`, manter `activeUnitId` como contexto fixo. O servidor continua verificando que o `unitId` pertence ao escopo autenticado, conforme a change `relacionar-usuarios-unidades-clinicas`. Filtrar somente no cliente foi descartado porque os dados de outra unidade já teriam chegado ao navegador.

### Tratar a troca como mudança completa do contexto visível

Ao escolher outra unidade, limpar ou ocultar cartões, detalhes e estados transitórios vinculados à unidade anterior até apresentar dados correspondentes à nova chave `(unitId, período)`. Requisições atrasadas podem preencher o cache da chave antiga, mas não a tela atual. A ação da hora corrente deve usar a unidade exibida e seu fuso; ações abertas para a unidade anterior devem ser fechadas ou invalidadas. A data permanece a mesma. Essa decisão evita que o nome no topbar descreva uma unidade enquanto a grade ou uma ação ainda usa outra.

### Colocar o controle no topbar da agenda

Renderizar o seletor apenas em `/appointments` para `ADMIN`. Em tela ampla, colocá-lo após a navegação de data e antes da primeira ação de agendamento disponível. Em tela compacta, reorganizar os controles sem sobreposição, preservando nome acessível, estado selecionado e operação por teclado. Uma cópia dentro do cabeçalho local foi descartada porque a casca já concentra data e ações e a spec base evita duplicidade.

## Risks / Trade-offs

- [A API ainda não autoriza todas as unidades da clínica ou retorna catálogo incompatível] → validar o contrato com a change `relacionar-usuarios-unidades-clinicas` antes da entrega; manter erro explícito e não escolher outra unidade silenciosamente.
- [O diálogo de pacote ou de criação pode iniciar na `activeUnitId` enquanto a agenda mostra outra unidade] → não sincronizar esses fluxos nesta change; manter a unidade exibida explícita no topo e tratar uma eventual sincronização em change própria.
- [Testes de topbar/agenda contêm expectativas de controles atualmente comentados no código] → atualizar apenas as expectativas afetadas por esta change e registrar falhas preexistentes separadamente.

## Migration Plan

Não há migração de dados. Disponibilizar o frontend depois de confirmar o catálogo e a autorização de consulta por unidade na API. O rollback consiste em retirar o seletor e voltar a consultar `activeUnitId`, sem conversão de dados ou preferência persistida.
