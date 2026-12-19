# Tasks

Todas as tarefas permanecem abertas nesta proposta. Os contratos e caminhos
de backend citados no design são propostos; sua implementação exige trabalho
coordenado no repositório da API irmã e autorização para executar migrations.
As changes de origem indicadas em `design.md` precisam ser concluídas e
promovidas antes da validação estrita e do arquivamento desta change.

## 1. Contratos de unidade e política de pacote na API

- [ ] 1.1 Persistir código sequencial único por clínica para unidades existentes e novas, começando em `001`, com preenchimento em ordem estável e alocação concorrente sem renumerar códigos; expor `code` textual em `GET /api/units` e `unitCode` nas leituras de pacote. Verificar migration em banco descartável autorizado, testes de `001`/`002`/`1000`, concorrência, ausência de código e escopo; documentar o campo no contrato da API.
- [ ] 1.2 Persistir `allowWeekDayEdit` por pacote e retornar a política efetiva em listagem, detalhe e elegibilidade, distinguindo legados (`true`) de novos pacotes (`false`) antes de aplicar qualquer default. Verificar testes de leitura/criação/edição, imutabilidade e migration em banco descartável autorizado; registrar a ordem e o resultado no README do módulo da API.
- [ ] 1.3 Implementar no serviço de pacote a descrição canônica, com `name` técnico equivalente para compatibilidade, e recalculá-la apenas em criação ou edição permitida. Verificar testes dos formatos `SEG E SEX`, `SEG A SEX`, 1/3/4 dias, ordenação, código textual, serviço com acento e texto de identificação manipulado; documentar o mapeamento `name`/`description`.
- [ ] 1.4 Rejeitar no servidor sábado, domingo, dias repetidos/vazios, sessões inferiores à frequência e código ausente na criação e edição, preservando pacotes usados. Verificar testes de igualdade permitida, `3` sessões com `2` dias, `2` com `5` dias, imutabilidade e ausência de alteração parcial; atualizar a documentação de erros de pacote.

## 2. Replicação administrativa na API

- [ ] 2.1 Aceitar destinos distintos e autorizados na criação de pacote, validar origem, clínica, código e pertencimento do serviço à clínica, e criar cópias independentes com descrição própria. Verificar testes de seleção `001` para `002`/`003`, destino não marcado, destino duplicado, origem entre destinos, serviço de outra clínica e isolamento entre clínicas; documentar o payload e a resposta com `replicatedPackages`.
- [ ] 2.2 Gravar origem e cópias numa única transação, sem sobrescrever pacotes existentes. Verificar teste que força falha em uma cópia e confirma rollback integral, mais teste de edição posterior da origem sem propagação às cópias antigas; documentar a ausência de sincronização posterior.
- [ ] 2.3 Proteger o salvamento com replicação por `Idempotency-Key`, associando identidade, escopo e payload canônico. Verificar testes de resposta perdida/reenvio, chave repetida com payload diferente e requisições concorrentes sem duplicação; registrar a semântica de retry no contrato da API.

## 3. Elegibilidade e contratação por pacote na API

- [ ] 3.1 Excluir da elegibilidade novas contratações por pacotes inativos ou legados com fim de semana/sessões insuficientes, mantendo consulta administrativa. Verificar testes de lista elegível, acesso direto por ID, autorização e histórico preservado; documentar a razão de inelegibilidade exposta ao cliente autorizado.
- [ ] 3.2 Validar na prévia e confirmação dias úteis distintos, frequência efetiva menor ou igual às sessões e igualdade de conjuntos quando `allowWeekDayEdit` for falso. Verificar testes de política marcada/desmarcada, ordem diferente do mesmo conjunto, tentativa direta de adulteração e fim de semana, sem gravação na recusa; documentar os erros do contrato de contratação.
- [ ] 3.3 Incluir política e condições relevantes no controle de prévia desatualizada e persistir no snapshot descrição, dias configurados, política e dias efetivos. Verificar testes de mudança de política entre prévia/confirmação, confirmação idempotente, rollback, consulta histórica e preservação de sessões anteriores de fim de semana; atualizar a documentação de snapshot da API.

## 4. Cadastro e consulta de pacotes no frontend

- [x] 4.1 Atualizar contratos tipados de unidade/pacote e criar a composição local da descrição com validação de dias úteis e `sessões >= frequência`. Verificar testes unitários para os exemplos `10-FISIOTERAPIA-2-SEG E SEX-001` e `10-FISIOTERAPIA-5-SEG A SEX-001`, além de limites, serviço acentuado e código ausente; atualizar `src/features/packages/README.md` com os campos consumidos.
- [x] 4.2 Trocar os campos livres Nome/Descrição do modal por Descrição automática somente leitura, adicionar checkbox positivo de permissão e mostrar sábado/domingo indisponíveis. Verificar teste de criação/edição acessível, erro de `2` sessões para `5` dias, igualdade aceita, prévia recalculada e legado inválido sem limpeza silenciosa; documentar o fluxo no README da feature.
- [x] 4.3 Adicionar `Replicar para outras unidades` somente na criação, com checkboxes de destinos, excluindo a origem e validando ao menos um destino quando a opção estiver marcada. Verificar testes de troca da origem, catálogo sem destinos/erro, ausência da opção na edição, cancelamento, envio do conjunto, resposta de cópias e preservação dos valores após falha; documentar a diferença entre origem e cópias no README.
- [x] 4.4 Identificar pacotes pela Descrição na tabela, filtro, detalhe e seletor, mostrando política e código da unidade sem perder a pesquisa de nomes legados. Verificar testes de paginação/filtros, detalhe de pacote novo e legado, descrição longa em viewport estreita e estados de erro; atualizar `src/features/packages/README.md`.

## 5. Agendamento por pacote no frontend

- [x] 5.1 Condicionar checkboxes de dias efetivos à política do pacote no diálogo compartilhado pelo topbar e pela célula, mantendo data mínima, horário, unidade e profissional segundo as regras atuais. Verificar testes de pacote fixo/editável, dias úteis, troca de pacote/unidade e entrada pela célula; atualizar `src/features/appointments/README.md` e a seção de contratação em `src/features/packages/README.md`.
- [x] 5.2 Impedir prévia ou confirmação com frequência efetiva acima das sessões, prévia vencida ou resposta de política ausente, e apresentar erros da API sem comunicar sucesso. Verificar testes de prévia/confirm sem envio inválido, invalidação após alteração, resposta stale, rejeição definitiva e reenvio dos mesmos dados com a mesma chave de idempotência; documentar os estados recuperáveis no README da feature.

## 6. Integração e validação da change

- [ ] 6.1 Executar teste integrado frontend/API em ambiente descartável autorizado cobrindo criação `001`, replicação `002`, descrição e política no agendamento, rollback/reenvio, isolamento entre clínicas e preservação histórica; registrar comandos, ambiente e resultados sem dados sensíveis no relatório da change.
- [x] 6.2 Executar testes direcionados de pacotes/agenda, `npm run lint` e `npm run build`; registrar falhas preexistentes ou bloqueios reais e corrigir regressões atribuíveis a esta change. Conferir que `src/features/packages/README.md` e `src/features/appointments/README.md` descrevem o comportamento entregue.
- [ ] 6.3 Depois de concluídas e promovidas as changes de origem, executar `openspec validate padronizar-regras-e-replicacao-de-pacotes --strict`, conferir cada requisito contra implementação e atualizar estas caixas apenas com evidência ou bloqueio registrado. Não arquivar com validação falha.

## Workflow follow-up

- Arquivar esta change somente após conclusão real de suas tarefas, validação estrita e promoção das changes de origem, seguindo o protocolo do repositório.
