# Tasks

## 1. Levantamento e delimitação

- [x] 1.1 Revisar o documento externo, o README, a documentação oficial, as specs existentes e as changes relacionadas; verificar que as fontes usadas no mapa estão identificadas e que comportamento implementado não foi confundido com hipótese. Evidência: leitura dos documentos oficiais, `openspec list --specs --json`, specs relacionadas e CodeGraph.
- [x] 1.2 Conferir as capabilities existentes de sessão, autenticação pública, perfil, unidades, pacientes e agenda; verificar que o documento recomenda reuso ou modificação quando já existe uma fronteira OpenSpec. Evidência: seção 8 do documento e leitura das specs/change de sessão e de vínculo usuário-unidade.

## 2. Documento de mapeamento

- [x] 2.1 Criar `docs/Mapeamento-Specs-SaaS-Multi-Tenant.md` com controle do documento, contexto, vocabulário, fluxo de onboarding, autorização, domínios, capabilities candidatas, regras de pagamento, modelo conceitual, perguntas e ordem futura; verificar a presença das seções e dos 28 candidates documentados. Evidência: arquivo criado com headings até a seção 19 e 28 candidates nas seções P0, P1 e P2.
- [x] 2.2 Registrar no documento as divergências entre a solicitação atual, o documento arquitetural externo e o MVP existente; verificar que limites de plano, pagamento e “acesso completo” estão marcados como decisão ou hipótese quando não confirmados. Evidência: seções 2, 3, 10 e 15.
- [x] 2.3 Registrar no documento que o webhook confirmado é a autoridade de ativação do pagamento e que o frontend não é autoridade de tenant, autorização, limite ou integridade; verificar a seção de segurança e o fluxo de pagamento. Evidência: seções 5, 11 e 14.

## 3. Rastreabilidade OpenSpec

- [x] 3.1 Manter a change `documentar-mapeamento-saas-multitenant` com `skip_specs: true`, proposal e design explicando o caráter exclusivamente documental; verificar `openspec status --change documentar-mapeamento-saas-multitenant --json`. Evidência: status final indica proposal/design/tasks `done` e specs `skipped`.
- [x] 3.2 Não criar arquivos em `openspec/specs/` nem delta specs nesta change; verificar a ausência de `specs/**/*.md` dentro da change e a marca `skip_specs: true` no `.openspec.yaml`. Evidência: inventário da change contém somente README, proposal, design e tasks; `.openspec.yaml` declara `skip_specs: true`.

## 4. Verificação final

- [x] 4.1 Executar `openspec validate documentar-mapeamento-saas-multitenant --strict` e registrar o resultado no encerramento da change. Evidência: validação concluída com `Change 'documentar-mapeamento-saas-multitenant' is valid`.
- [x] 4.2 Revisar links, headings, blocos de código, nomes de capabilities e coerência das dependências; verificar com `git diff --check` e leitura final dos arquivos criados. Evidência: `git diff --check` sem saída e inventário/headings revisados.

## Workflow follow-up

- Arquivar a change somente depois de o documento ser revisado e as tarefas refletirem as verificações realmente executadas.
- Criar as primeiras changes de comportamento SaaS somente após as perguntas bloqueadoras de produto serem respondidas.
