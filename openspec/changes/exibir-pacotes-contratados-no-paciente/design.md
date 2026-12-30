# Design

## Context

Ver [proposal.md](./proposal.md) para a motivação e [spec.md](./specs/legacy-patient-management/spec.md) para os cenários. A rota `/paciente` já tem modais de detalhe e edição e uma paginação independente para a lista principal. A feature de pacotes hoje expõe apenas prévia e confirmação no frontend. A change ativa `agendamento-automatico-por-pacotes` prevê uma contratação com snapshot e um detalhamento de seus atendimentos, mas a consulta individual ainda consta como tarefa pendente. Não há consulta de contratações por paciente neste checkout.

## Goals / Non-Goals

**Goals:**

- Paginar o histórico no servidor, sem buscar todas as contratações do paciente para ordenar no navegador.
- Reusar uma única consulta de histórico para os contextos de detalhe e edição.
- Preservar a associação entre contratação, snapshot e atendimentos após mudanças no pacote administrativo.

**Non-Goals:**

- Criar nova forma de contratação, alterar atendimentos ou agregar consumo e saldo financeiro.
- Alterar a paginação ou as colunas da grade principal de pacientes.
- Definir migration adicional à relação de contratação e atendimentos já prevista na change de agendamento por pacote.

## Decisions

### Expor uma coleção de contratações por paciente

Propor `GET /api/package-contracts?patientId={id}&page={page}&size={size}`. A API filtra pelo paciente e pelo escopo derivado da sessão, ordena por `createdAt DESC, id DESC` e devolve `content`, `page`, `size`, `totalElements`, `totalPages` e `last`. Cada item contém `id`, `patientId`, `createdAt`, identificador do pacote de origem e os dados de apresentação do snapshot contratado (descrição/nome, serviço, unidade e quantidade de sessões). O campo de desempate garante páginas previsíveis para contratações com a mesma data. Para inclusão concorrente entre páginas, a consulta pode refletir o estado mais recente; não promete uma fotografia imutável da paginação.

O endpoint de detalhe `GET /api/package-contracts/{id}`, previsto na change ativa de agendamento por pacote, retorna o snapshot e todos os atendimentos vinculados, cada um com `id`, `sequence`, data/hora no fuso da unidade e `status` atual. A API verifica novamente o escopo na leitura por ID. A implementação deve alinhar nomes finais dos campos ao contrato entregue pela API irmã antes de integrar o frontend, sem alterar as garantias da spec.

Alternativas consideradas: acrescentar as contratações a `GET /patient/{id}` carregaria potencialmente um histórico grande e dificultaria a paginação; consultar agendamentos gerais filtrados por paciente perderia o snapshot e exigiria agrupar vínculos no cliente.

### Separar definição administrativa de contratação histórica

A listagem usa o snapshot persistido na contratação. Não faz uma consulta ao pacote administrativo para compor a descrição histórica. O detalhe usa os atendimentos vinculados à contratação, com status retornado pela API, e não transforma datas em status localmente. Assim um pacote desativado ou atualizado continua reconhecível no histórico.

Alternativa considerada: consultar a definição atual por `packageId`; ela pode divergir das condições aceitas pelo paciente.

### Compartilhar o estado do histórico entre os dois contextos do paciente

Na feature `patients`, a seleção de `patientId` e a página do histórico pertencem ao contexto de visualização do paciente, separado da página da grade principal. Trocar de paciente reinicia a página do histórico e descarta resultados anteriores. Abrir o detalhe ou a edição do mesmo paciente reutiliza a consulta, enquanto o modal de atendimentos consulta por `contractId` apenas quando aberto. A apresentação do histórico deve ser reutilizada nos dois modais para manter as mesmas regras de paginação e estados remotos. O payload de edição permanece apenas `name` e `unitIds`.

Alternativa considerada: manter listas separadas em cada modal; isso duplicaria consultas e permitiria divergência de página ou estado ao alternar detalhe e edição.

### Manter o contexto ao abrir atendimentos

O modal de atendimentos fica acima do detalhe ou da edição, mantém o diálogo anterior montado e restaura o foco ao acionador ao fechar. Somente o modal superior recebe interação. O fechamento do detalhe ou da edição continua seguindo o fluxo de foco existente. A lista de atendimentos é somente de leitura e ordenada por `sequence`.

Alternativa considerada: navegar para uma rota de contratação; isso perderia o contexto e exigiria outra superfície de navegação para uma consulta pontual.

## Risks / Trade-offs

- [O endpoint de listagem ainda não existe no contrato frontend e a leitura individual está pendente na change de agendamento por pacote] → entregar e validar primeiro os contratos na API irmã; não apresentar uma lista parcial como se fosse paginada.
- [Um atendimento pode mudar de status enquanto o modal está aberto] → buscar o detalhe ao abrir e oferecer atualização/recarga; a API continua fonte do estado atual.
- [Modais empilhados podem comprometer foco ou rolagem em tela estreita] → testar navegação por teclado, Escape, retorno de foco e viewport móvel nos dois contextos.
- [Resultados antigos podem aparecer após selecionar outro paciente] → isolar as consultas por `patientId`/`contractId` e limpar a seleção ao trocar de paciente.

## Migration Plan

1. Disponibilizar e testar na API irmã a listagem paginada e o detalhamento autorizado de contratações; a leitura por ID depende da change `agendamento-automatico-por-pacotes`.
2. Integrar as consultas e os modais no frontend, com testes de contrato e interface.
3. Atualizar o README de `patients` e a documentação dos contratos afetados. A reversão da interface pode ocultar a seção de histórico sem mudar os dados persistidos; não há migration nova nesta change.
