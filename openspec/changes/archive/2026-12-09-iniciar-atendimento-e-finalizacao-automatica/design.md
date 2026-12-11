# Design

## Contexto

O contrato consumido pelo frontend já possui `ATENDENDO` e `FINALIZADO`, e o
modal de detalhes já usa a mutation de atualização de status. A mudança deve
alinhar a linguagem da interface ao ciclo de vida sem duplicar estado local ou
criar uma segunda convenção de enum.

## Decisões

### Manter `ATENDENDO` como valor do contrato

O frontend manterá `ATENDENDO` nos tipos, no payload e no `data-status`. O
rótulo exibido será `Em atendimento`. Não será criado `EM_ATENDIMENTO`, porque
isso divergiria do enum persistido e do endpoint já utilizado.

### Usar uma definição visual única

O mapa de status da agenda, a tarja do cartão e a legenda derivarão de uma
definição comum. `Em atendimento` receberá o token visual azul
`appointment-blue`, enquanto `Atendida` continuará verde. A legenda terá cinco
grupos, cada um com texto e descrição para não depender somente de cor.

### Renomear apenas a ação de início

O botão continuará habilitado somente para `AGENDADO` e continuará chamando
`changeStatus('ATENDENDO')`. Apenas o nome visível e acessível será alterado
para `Iniciar atendimento`; a resposta confirmada da API atualizará o status.

### Não simular a conclusão no navegador

O frontend não calculará os 55 minutos nem enviará `FINALIZADO`. Quando uma
consulta retornar esse estado, o mapa de apresentação mostrará `Atendida` e as
ações de início/cancelamento permanecerão desabilitadas. A transição temporal é
responsabilidade do monitor do backend.

## Riscos e mitigação

- [O backend pode concluir o atendimento enquanto o modal estiver aberto] →
  manter a resposta da API como fonte de verdade e refletir `FINALIZADO` nas
  consultas subsequentes, sem sobrescrever o estado com um timer local.
- [Cores próximas podem confundir estados em andamento e concluído] → usar
  token azul para `ATENDENDO`, contraste textual e grupo próprio na legenda.
- [Testes antigos podem procurar o rótulo anterior] → atualizar testes para o
  texto observável `Iniciar atendimento` e `Em atendimento`.

## Plano de verificação

1. Cobrir a ação de início e o retorno `ATENDENDO` no teste do modal.
2. Cobrir rótulo, classe visual e grupo da legenda para `ATENDENDO` e
   `FINALIZADO` na agenda.
3. Executar testes direcionados, lint, build e validação estrita da change.
