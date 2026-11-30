# Proposal

## Why

O Agendamento Smart possui uma base de autenticação, clínica, unidades,
pacientes e agenda, mas ainda não tem um mapa consolidado para evoluir de uma
aplicação operacional para um SaaS multi-tenant com aquisição pública,
ativação por e-mail, planos, limites, checkout e administração da plataforma.

O documento de arquitetura externo apresenta recomendações importantes, porém
mistura decisões confirmadas, exemplos conceituais e possibilidades futuras.
Esta change registra a distinção entre essas fontes e organiza as capabilities
que deverão ser especificadas em mudanças futuras.

## What Changes

- Criar `docs/Mapeamento-Specs-SaaS-Multi-Tenant.md` com o mapeamento detalhado
  das capabilities candidatas, dependências, fases, regras de acesso,
  arquitetura de domínios, fluxo de pagamento e dúvidas de produto.
- Registrar quais capabilities existentes devem ser reutilizadas ou modificadas,
  evitando specs sobrepostas para autenticação, sessão, unidades, pacientes e
  agenda.
- Separar explicitamente papel de usuário, plano comercial, entitlement,
  estado da assinatura e contexto de tenant.
- Documentar a recomendação de separar administração global da operação das
  clínicas, sem impor ainda uma nova rota, domínio, endpoint ou modelo de dados.
- Registrar as perguntas que precisam de decisão antes da criação das specs de
  comportamento.
- Não alterar código, testes, contratos HTTP, banco, dependências ou rotas.
- Não criar capability specs nesta change; o arquivo `.openspec.yaml` usa
  `skip_specs: true` porque esta é uma mudança documental e de planejamento.

## Capabilities

### New Capabilities

Nenhuma. O conteúdo produzido é um mapa para mudanças futuras, não uma
especificação de comportamento implementável.

### Modified Capabilities

Nenhuma. As capabilities existentes são apenas referenciadas para indicar
reuso, possível extensão futura ou dependência.

## Impact

- Documentação: novo documento transversal em `docs/` e artefatos de
  rastreabilidade desta change.
- OpenSpec: change documental com `skip_specs: true`; nenhuma capability será
  promovida para `openspec/specs/`.
- Runtime: nenhum impacto esperado.
- API e banco: somente mapeados como áreas futuras; nenhum contrato será
  alterado nesta etapa.
- Repositório backend: deverá receber changes coordenadas quando as decisões
  forem aprovadas, pois este checkout contém principalmente o frontend e a API
  é externa.
