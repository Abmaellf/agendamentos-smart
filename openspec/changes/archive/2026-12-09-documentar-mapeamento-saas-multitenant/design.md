# Design

## Context

Consulte `proposal.md` para a motivação e o escopo desta change. O checkout
atual contém uma SPA React/TypeScript; a API de autenticação, tenant, agenda e
persistência é externa. O projeto já possui specs de sessão, shell público,
perfil, agenda e vínculo entre usuários e unidades, além de changes em curso
para algumas áreas operacionais.

O documento anexado sobre a arquitetura SaaS é tratado como proposta de
arquitetura. A documentação oficial do repositório e o código são usados para
separar comportamento confirmado, intenção aprovada e lacunas de evidência.

## Goals / Non-Goals

**Goals:**

- Produzir uma referência única para a futura decomposição de capabilities.
- Registrar dependências entre aquisição, identidade, tenant, planos,
  entitlements, pagamento, administração e segurança.
- Distinguir decisões já indicadas pelo produto de recomendações ainda sujeitas
  a aprovação.
- Permitir que futuras changes sejam criadas por fronteiras coesas e sem
  duplicar specs existentes.
- Manter a documentação útil tanto para o frontend quanto para o repositório
  da API irmã.

**Non-Goals:**

- Definir contratos HTTP definitivos.
- Escolher provedor de pagamento ou serviço de e-mail.
- Criar modelo de banco, migrations, roles reais ou políticas RLS.
- Alterar rotas, guards, componentes, testes ou dependências.
- Transformar as perguntas de produto em requisitos implícitos.

## Decisions

### Separar mapa de planejamento de capability specs

O mapa será mantido como documentação de planejamento. Uma capability só será
criada em uma change posterior, depois de suas decisões de produto estarem
confirmadas e de a fronteira comportamental estar clara.

Essa abordagem evita uma spec ampla demais para todo o SaaS e também evita
inventar requisitos para preencher o fluxo OpenSpec.

### Usar a hierarquia de fontes do repositório

O documento explicará a seguinte ordem de interpretação:

1. solicitação explícita atual;
2. change OpenSpec ativa;
3. spec base promovida;
4. documentação oficial;
5. código e convenções observadas;
6. inferência identificada como tal.

O documento anexado será referenciado como recomendação externa, não como
prova de comportamento implementado.

### Manter o escopo atual separado do plano SaaS

As capabilities existentes serão classificadas como `reutilizar`, `modificar`,
`coordenar com a API` ou `futura`. O mapa não criará outra capability para
pacientes, agenda, serviços ou unidades quando já houver uma fronteira
existente.

### Organizar a evolução por dependências

O documento apresentará fases, começando por identidade, tenant, isolamento,
provisionamento e entitlements. Checkout, webhook e ciclo de assinatura só
serão implementados depois que o modelo de acesso estiver definido.

### Tratar o webhook como autoridade de pagamento

O mapa registrará como regra arquitetural recomendada que a página de retorno
do checkout não libera acesso por conta própria. O backend deve confirmar o
evento do provedor ou consultar um estado verificado antes de alterar os
entitlements.

### Separar plataforma e operação do cliente

O mapa recomendará papéis distintos para a plataforma e para o tenant. A
administração global poderá compartilhar API e identidade com o produto, mas
deverá possuir autorização, layout e superfície de navegação próprios.

## Risks / Trade-offs

- [Decisões de plano ainda abertas] → destacar limites, contagem de pacientes,
  downgrade e cobrança como perguntas bloqueadoras para as futuras specs.
- [Documento extenso ficar desatualizado] → registrar data, fontes, estado das
  decisões e revisar o mapa antes de cada nova change SaaS.
- [Frontend ser confundido com autoridade de segurança] → repetir no mapa que
  tenant, papel, assinatura, limite e integridade devem ser validados pela API.
- [Arquitetura externa divergir do checkout] → exigir changes coordenadas no
  frontend e no repositório da API para qualquer contrato, migration ou regra
  de autorização.
- [Criação de muitas capabilities pequenas] → agrupar requisitos por fronteira
  de comportamento e reutilizar paths existentes antes de criar novos.

## Migration Plan

1. Criar e revisar o documento de mapeamento.
2. Responder as perguntas de produto que alteram o fluxo básico, o checkout ou
   o ciclo de assinatura.
3. Criar changes futuras por capability, começando pelas dependências de
   identidade, tenant e entitlements.
4. Coordenar contratos e migrations com a API irmã antes de aplicar mudanças no
   frontend.
5. Remover ou arquivar este mapa somente quando existir uma referência de
   planejamento mais completa e aprovada.

Não há rollback de runtime nesta change, pois nenhuma aplicação ou contrato é
alterado.
