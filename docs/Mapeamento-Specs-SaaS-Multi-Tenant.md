# Mapeamento de Specs para Evolução do Agendamento Smart em SaaS Multi-Tenant

## Controle do documento

| Campo | Valor |
| --- | --- |
| Status | Planejamento e descoberta |
| Data do mapeamento | 30 de novembro de 2026 |
| Produto analisado | Agendamento Smart |
| Objetivo | Organizar as futuras capabilities necessárias para transformar o sistema em um SaaS automatizado |
| Escopo desta documentação | Aquisição pública, onboarding, identidade, tenants, planos, limites, pagamento, administração, segurança e operação |
| Impacto de runtime nesta etapa | Nenhum |
| Cria capabilities OpenSpec? | Não |
| Implementa código? | Não |

Este documento é um mapa de planejamento. Ele não substitui uma `spec.md`, não
autoriza implementação e não deve ser interpretado como confirmação de que os
fluxos descritos já estão funcionando em produção.

Atualização de escopo posterior: a change
`gerenciar-usuarios-basicos-por-clinica` define limite operacional padrão de
**dois `USER` ativos por clínica**, sem contar `ADMIN`, independentemente de um
plano comercial. A referência a um usuário abaixo registra a solicitação que
originou este mapa e não rege essa change. A configuração global continua
mockada até existir identidade própria do SUPER ADMIN GLOBAL.

---

## 1. Objetivo e contexto

O Agendamento Smart já possui uma base de gestão de clínicas, usuários,
unidades, pacientes, serviços, pacotes e agenda. A evolução proposta é tornar
essa base um SaaS capaz de receber clientes de forma automática:

1. uma pessoa chega por uma publicação ou campanha, como Instagram;
2. acessa uma página pública de aquisição;
3. cadastra seus dados básicos e os dados da clínica;
4. confirma o endereço de e-mail;
5. recebe uma clínica, uma unidade padrão e um usuário administrador;
6. utiliza um plano básico com limites comerciais definidos;
7. pode contratar acesso completo por checkout;
8. tem os recursos pagos liberados depois da confirmação segura do pagamento.

O objetivo deste documento é decompor esse fluxo em capabilities coesas para
que, posteriormente, cada capability possa receber uma change OpenSpec própria,
com proposta, requisitos, design, tarefas, contratos e testes.

---

## 2. Como as fontes foram interpretadas

As fontes têm naturezas diferentes e não devem ser misturadas.

### 2.1. Solicitação atual do produto

A solicitação atual é a fonte principal para o comportamento desejado nesta
etapa. Ela introduz, entre outros pontos:

- entrada pública por campanhas;
- cadastro automático de cliente;
- confirmação de e-mail;
- criação de clínica e usuário;
- acesso básico;
- limite inicial então proposto de um usuário e vinte pacientes;
- agendamentos no plano básico;
- checkout para acesso completo;
- ativação posterior ao pagamento.

Esses itens ainda precisam ser detalhados em requisitos testáveis.

### 2.2. Documento externo de arquitetura SaaS

O arquivo [arquitetura-saas-multitenant-etiming.md](../../../arquitetura%20multitenant/arquitetura-saas-multitenant-etiming.md)
é uma recomendação arquitetural. Ele propõe, mas não comprova que já exista:

- uma administração global `Super Admin`;
- uma administração por cliente `Tenant Admin`;
- catálogo de produtos e planos;
- assinaturas e entitlements;
- configurações globais, por plano, por tenant e operacionais;
- banco compartilhado com `tenant_id`;
- possível Row Level Security;
- domínio administrativo separado;
- futura plataforma com múltiplos produtos.

Os exemplos de nomes de tabelas, endpoints, roles e classes do documento são
referências para discussão. Não devem ser copiados automaticamente para uma
spec sem confirmação do contrato real do backend.

### 2.3. Documentação oficial do repositório

O [Requisitos do MVP](Requisitos%20do%20MVP.md) confirma que:

- `tenantId` é a fronteira de isolamento da clínica;
- `unitId` deve existir para o escopo operacional;
- o primeiro cadastro cria clínica, unidade inicial e usuário administrador;
- a conta permanece bloqueada até a validação do e-mail;
- existem papéis operacionais `ADMIN` e `BASIC`;
- a API é a autoridade de autorização, isolamento e integridade;
- pagamentos estavam fora do primeiro MVP original.

A solicitação atual amplia o escopo original ao introduzir aquisição automática,
checkout e acesso pago. Isso deverá ser formalizado em changes futuras.

### 2.4. Código e specs existentes

O checkout atual contém principalmente o frontend React/TypeScript. A API é
externa e será necessária uma coordenação com o repositório backend para:

- migrations;
- entidades;
- autorização;
- contratos HTTP;
- pagamentos;
- webhooks;
- isolamento de tenant;
- limites transacionais.

As specs existentes descrevem principalmente a base de sessão, o shell da
aplicação, perfil, autenticação visual, pacientes e agenda. Não foi encontrada
uma capability durável consolidando onboarding SaaS, billing, checkout,
assinatura ou administração global.

### 2.5. Hierarquia de decisão

Para as futuras changes, usar esta ordem:

1. instrução explícita atual;
2. change OpenSpec ativa;
3. spec base em `openspec/specs/`;
4. documentação oficial em `docs/`;
5. código, testes e convenções observadas;
6. inferências, sempre identificadas como hipóteses.

---

## 3. Estado atual relevante

### 3.1. Autenticação e cadastro

As rotas atuais incluem `/sign-in` e `/sign-up`. O login possui integração com
a API, mas o cadastro ainda não representa um onboarding SaaS completo:

- o formulário de cadastro atual é predominantemente visual;
- os campos não completam a criação de tenant e usuário;
- o cadastro não possui confirmação de e-mail implementada neste frontend;
- a rota interna deve continuar protegida por sessão válida;
- logout e refresh possuem uma change própria de sessão, mas isso não resolve
  ativação, assinatura ou entitlements.

### 3.2. Tenant e unidade

Existe uma change em andamento para relacionar usuários, clínicas e unidades:

- usuários não administradores ficam associados a uma unidade;
- administradores possuem escopo em todas as unidades da própria clínica;
- a sessão informa `tenantId` e `activeUnitId`;
- a API deve impedir acesso a outra clínica ou unidade;
- a unidade `MATRIZ` é usada como referência de migração inicial.

Essa change deve ser reutilizada, não substituída por uma nova spec SaaS.

Referência: [relacionar-usuarios-unidades-clinicas](../openspec/changes/relacionar-usuarios-unidades-clinicas/proposal.md).

### 3.3. Operação da clínica

Já existem capabilities e changes para agenda, pacientes, serviços, pacotes,
importação e transições de atendimento. A evolução SaaS deve adicionar a elas
uma camada de elegibilidade comercial, sem duplicar suas regras clínicas:

- a agenda continua responsável por agendamentos e conflitos;
- pacientes continuam pertencendo ao tenant e, quando aplicável, às unidades;
- serviços e pacotes continuam sendo domínios operacionais;
- entitlements devem decidir se uma operação está habilitada;
- a API continua responsável pela decisão definitiva.

### 3.4. Limitações atuais importantes

- o frontend não pode ser usado como autoridade de segurança;
- a API externa precisa participar de todas as mudanças de tenant, plano e
  pagamento;
- o repositório atual não prova que o backend em produção possui todos os
  contratos descritos nos documentos;
- o número de usuários do documento externo não é mais a fonte para a cota
  operacional: a change posterior fixa dois `USER` ativos por clínica;
- o limite de pacientes e a futura vinculação de cotas a planos ainda precisam
  de decisão antes da spec de planos.

---

## 4. Vocabulário do domínio

Manter os conceitos separados evita que uma role seja usada para representar um
plano comercial.

| Conceito | Significado |
| --- | --- |
| Plataforma | Control plane da e-timing, responsável por clientes, produtos, planos, assinaturas e regras globais |
| Tenant | Organização/conta cliente. No produto atual, representa a clínica ou negócio contratado |
| Clínica | Identidade operacional exibida para o cliente; deve estar vinculada a um tenant |
| Unidade | Local ou contexto operacional da clínica |
| Produto | Sistema contratado, inicialmente Agendamento Smart |
| Plano | Oferta comercial, por exemplo `BASIC_FREE` ou `FULL_PAID` |
| Assinatura | Relação do tenant com um produto e um plano, incluindo seu estado de cobrança |
| Entitlement | Recurso ou limite efetivo liberado pela assinatura |
| Limite | Regra quantitativa, como máximo de usuários ou pacientes |
| Feature | Regra booleana, como relatórios avançados ou integração com WhatsApp |
| Role | Papel de autorização do usuário, como `ADMIN`, `BASIC` ou `PLATFORM_ADMIN` |
| Membership | Vínculo de uma identidade de usuário com um tenant e seus papéis |
| Uso | Quantidade atual de recursos consumidos pelo tenant |
| Override | Exceção comercial autorizada para um tenant específico |

### Regra fundamental

O plano básico não deve ser representado como uma role.

```text
Usuário proprietário:
  role = ADMIN
  plano = BASIC_FREE

Usuário operacional:
  role = BASIC
  plano = BASIC_FREE ou FULL_PAID

Administrador da plataforma:
  role = PLATFORM_ADMIN
  não depende da assinatura operacional de uma clínica
```

O pagamento muda a assinatura e os entitlements. Ele não deve promover um
usuário operacional para administrador da clínica.

---

## 5. Fluxo de negócio desejado

```text
Publicação ou campanha
        |
        v
Landing page pública
        |
        v
Cadastro inicial
        |
        v
E-mail de confirmação
        |
        v
Tenant pendente ou provisionado bloqueado
        |
        v
Confirmação do e-mail
        |
        v
Clínica + unidade padrão + ADMIN
Plano BASIC_FREE
1 usuário / 20 pacientes
        |
        v
Agenda e cadastros permitidos
        |
        v
Limite ou solicitação de acesso completo
        |
        v
Criação de checkout
        |
        v
Pagamento no provedor
        |
        +------------------------------+
        |                              |
        v                              v
Retorno do navegador              Webhook do provedor
mostra processamento               valida pagamento
        |                              |
        +--------------+---------------+
                       v
               Assinatura confirmada
                       |
                       v
               Entitlements FULL_PAID
```

### 5.1. Sequência recomendada

1. A campanha direciona a pessoa para uma URL pública rastreável.
2. A pessoa informa os dados mínimos de cadastro e aceita os termos.
3. O backend cria uma intenção de cadastro idempotente.
4. O sistema envia uma mensagem de confirmação para o e-mail informado.
5. A pessoa confirma o token dentro do prazo de validade.
6. O sistema ativa a conta e provisiona o tenant, a clínica, a unidade padrão,
   o usuário proprietário e a assinatura básica.
7. A pessoa acessa o produto respeitando os entitlements do plano básico.
8. Ao contratar o plano completo, o backend cria uma sessão de checkout.
9. O provedor redireciona a pessoa para o pagamento.
10. O navegador retorna para uma página de processamento, mas não libera acesso
    por conta própria.
11. O webhook validado atualiza a assinatura e os entitlements.
12. A página de retorno consulta o estado real e atualiza a interface.

### 5.2. Momento de criação do tenant

Há duas alternativas:

| Alternativa | Comportamento | Risco |
| --- | --- | --- |
| Criar tudo após confirmação | Mantém cadastros pendentes separados do tenant operacional | Exige uma entidade de pré-cadastro e um processo de provisionamento |
| Criar antes, mas bloqueado | Cria tenant, unidade e usuário em estado `PENDING_EMAIL` | Exige limpeza, expiração ou retenção dos cadastros abandonados |

Recomendação inicial: criar uma intenção de cadastro e um tenant bloqueado ou
provisionável, sem acesso operacional, e somente mudar para `ACTIVE_BASIC` após
a confirmação do e-mail. A decisão final deve ser registrada na spec de
onboarding.

---

## 6. Modelo de autorização

### 6.1. Papéis sugeridos

| Papel | Escopo | Pode fazer | Não deve fazer |
| --- | --- | --- | --- |
| `PLATFORM_ADMIN` | Toda a plataforma | Gerenciar tenants, planos, assinaturas e configurações globais | Acessar dados clínicos sem necessidade e auditoria |
| `PLATFORM_SUPPORT` | Plataforma e suporte autorizado | Consultar metadados e executar suporte temporário | Alterar plano ou consultar prontuários por padrão |
| `PLATFORM_BILLING` | Plataforma financeira | Consultar cobranças, planos e pagamentos | Alterar dados operacionais de pacientes |
| `PLATFORM_AUDITOR` | Leitura auditável | Consultar histórico e indicadores | Executar mutações |
| `ADMIN` ou `TENANT_ADMIN` | Uma clínica | Gerenciar usuários, configurações e operação autorizada | Alterar regras globais da plataforma |
| `BASIC` | Tenant/unidade permitida | Operar agenda e cadastros autorizados | Cancelar ou alterar recursos administrativos restritos |

O contrato atual usa `ADMIN` e `BASIC` para a operação da clínica. A opção
menos disruptiva é preservar esses papéis e adicionar papéis de plataforma
separados. Uma eventual renomeação para `TENANT_ADMIN` deve ser tratada como
mudança contratual explícita.

### 6.2. Uso de `@PreAuthorize`

Para endpoints globais:

```java
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
```

Para operações específicas da clínica:

```java
@PreAuthorize("hasRole('ADMIN')")
```

Para permissões mais granulares, preferir authorities de negócio:

```java
@PreAuthorize("hasAuthority('platform:settings:write')")
```

`@PreAuthorize` é apenas uma camada. O serviço também deve resolver o
principal autenticado, validar o tenant, verificar a unidade, conferir a
assinatura e aplicar as restrições no banco. Uma role correta não substitui o
isolamento de dados.

---

## 7. Topologia de domínios e páginas

### 7.1. Recomendação inicial

```text
www.etiming.com.br       -> site institucional e landing pages
app.etiming.com.br       -> produto usado pelas clínicas
admin.etiming.com.br     -> painel da plataforma
api.etiming.com.br       -> API compartilhada
```

Não é necessário criar um subdomínio para cada tenant no primeiro lançamento.
O tenant pode ser resolvido pela sessão autenticada. O endereço da clínica não
deve ser tratado como prova de autorização.

### 7.2. Alternativas

| Estratégia | Vantagem | Custo ou risco |
| --- | --- | --- |
| Mesmo frontend e rota `/platform` | Mais simples para iniciar | Maior risco de mistura visual e navegação |
| Mesmo domínio com `/app` e `/admin` | Simplifica cookies e CORS | Menor separação de superfície |
| `app.` e `admin.` separados | Melhor separação de produto e deploy | Exige CORS, cookies e sessão bem definidos |
| Subdomínio por tenant | Branding e roteamento comercial | DNS, certificados, resolução e suporte maiores |
| Domínio personalizado | Diferencial premium | Complexidade operacional elevada |

Recomendação prática: começar com `app.` e `admin.` separados, mesmo que ambos
sejam construídos no mesmo repositório. Subdomínios individuais por clínica
ficam para uma capability posterior.

### 7.3. Páginas candidatas

#### Área pública

- landing institucional;
- landing específica de campanha;
- cadastro da clínica;
- confirmação de e-mail;
- reenvio de confirmação;
- confirmação de cadastro concluída;
- login;
- recuperação de senha;
- termos e privacidade.

#### Área do cliente

- agenda;
- pacientes;
- profissionais;
- serviços;
- pacotes;
- configurações da clínica;
- usuários da clínica;
- plano, consumo e upgrade;
- checkout ou redirecionamento para checkout;
- retorno do pagamento;
- assinatura e cobrança.

#### Área da plataforma

- dashboard global;
- tenants;
- detalhes do tenant;
- produtos;
- planos;
- entitlements;
- assinaturas;
- pagamentos;
- solicitações e overrides;
- configurações globais;
- feature flags;
- auditoria;
- administradores e equipe de suporte.

---

## 8. Mapeamento de capabilities existentes

Estas capabilities devem ser reutilizadas ou modificadas, não duplicadas.

| Capability existente | Ação futura | Motivo |
| --- | --- | --- |
| `public-authentication-experience` | Modificar | O cadastro visual deve evoluir para o onboarding público real |
| `access-session-baseline` | Modificar | A sessão deverá considerar e-mail confirmado, tenant ativo e assinatura |
| `application-shell-baseline` | Modificar se o painel ficar no mesmo frontend | Será necessário separar casca do cliente e casca da plataforma |
| `profile-details` | Modificar opcionalmente | Pode apresentar clínica, unidade, plano e consumo |
| `user-clinic-unit-assignment` | Reutilizar a change existente | Já define o vínculo entre usuário, clínica e unidade |
| `weekly-appointments` | Estender | Deve respeitar tenant, unidade, permissões e entitlements |
| `legacy-patient-management` | Substituir ou consolidar conforme a feature atual | O limite de pacientes deve ser aplicado no fluxo canônico |
| `service-offering-management` | Reutilizar e proteger por entitlement | Serviços fazem parte da operação da clínica |
| `package-appointment-contracts` | Reutilizar e proteger por entitlement | Pacotes podem ser recurso pago ou futuro |
| `implementar-logout-e-refresh-token` | Reutilizar | Sessão segura é pré-requisito, mas não substitui onboarding ou billing |

---

## 9. Lista de novas specs candidatas

Os nomes abaixo são sugestões de paths OpenSpec. Cada item deve ser avaliado
como uma change independente ou agrupado com outro item somente quando possuir
o mesmo limite de comportamento.

### 9.1. Fundação do SaaS — prioridade P0

| Candidate spec | Escopo principal | Dependências |
| --- | --- | --- |
| `public-acquisition-and-registration` | Landing, campanhas, UTM, formulário, aceite legal, idempotência, duplicidade e abuso | Identidade e comunicação |
| `email-verification-and-account-activation` | Token, expiração, reenvio, uso único e bloqueio até confirmação | Cadastro e e-mail |
| `tenant-provisioning-and-default-unit` | Tenant, clínica, unidade padrão, produto, assinatura básica e usuário proprietário | Verificação de e-mail |
| `tenant-lifecycle-and-access-states` | Estados `PENDING_EMAIL`, `ACTIVE_BASIC`, `ACTIVE_FULL`, `PAST_DUE`, `SUSPENDED` e `CANCELED` | Tenant e assinatura |
| `identity-and-platform-role-separation` | Papéis da plataforma, papéis do tenant, authorities e guards | Sessão e backend |
| `tenant-isolation-and-context` | `tenantId`, `unitId`, resolução server-side, validação de escopo e proteção contra vazamento | Identidade e banco |
| `tenant-data-migration-and-backfill` | Backfill de dados antigos, unidade `MATRIZ`, integridade e reexecução | Isolamento e migration |
| `plan-catalog-and-entitlements` | Produtos, planos, limites, features, plano básico e plano completo | Tenant e produto |
| `usage-limit-enforcement` | Contagem, bloqueio, concorrência, respostas `409` e consistência transacional | Entitlements e banco |
| `credential-lifecycle-and-recovery` | Criação de senha, troca obrigatória, recuperação e alteração de e-mail | E-mail e identidade |
| `tenant-admin-user-management` | Convites, usuários, papéis, unidades e bloqueio por limite do plano | Papéis, tenant e entitlements |

### 9.2. Pagamento e acesso completo — prioridade P1

| Candidate spec | Escopo principal | Dependências |
| --- | --- | --- |
| `checkout-session-creation` | Criar checkout, plano, preço, tenant, metadata e retorno seguro | Planos e identidade |
| `payment-webhook-and-idempotency` | Assinatura do webhook, eventos, duplicidade, reprocessamento e segurança | Provedor de pagamento |
| `subscription-lifecycle-and-entitlement-activation` | Ativação, renovação, falha, estorno, chargeback e suspensão | Webhook e entitlements |
| `upgrade-return-and-status-refresh` | Tela de retorno, polling, processamento e estado real da assinatura | Checkout e webhook |
| `billing-self-service` | Assinatura, faturas, cancelamento, reativação e troca de plano | Ciclo de assinatura |
| `subscription-downgrade-and-data-retention` | Excesso de dados após downgrade, modo leitura, arquivamento e reativação | Limites e assinatura |
| `tenant-usage-and-upgrade-experience` | Indicadores de consumo, paywall, chamadas para upgrade e mensagens de limite | Limites e checkout |
| `tenant-settings-and-operational-configuration` | Preferências de agenda, fuso, horário, identidade visual e regras operacionais | Tenant ativo |
| `platform-admin-console` | Tenants, planos, assinaturas, consumo, bloqueios e operações administrativas | Papéis de plataforma |
| `global-settings-feature-flags-and-overrides` | Configurações globais, flags, defaults e exceções comerciais | Console e entitlements |
| `transactional-email-delivery` | Confirmação, boas-vindas, recuperação, pagamento e suspensão | Provedor de e-mail |

### 9.3. Segurança, governança e evolução — prioridade P2

| Candidate spec | Escopo principal | Dependências |
| --- | --- | --- |
| `audit-log-and-support-access` | Auditoria, suporte temporário, acesso excepcional e rastreabilidade | Plataforma e segurança |
| `privacy-and-lgpd-data-lifecycle` | Consentimento, dados sensíveis, retenção, exportação, anonimização e exclusão | Cadastro e dados clínicos |
| `domain-and-tenant-routing` | Sessão, caminho, subdomínio, domínio personalizado e resolução de tenant | Identidade e infraestrutura |
| `observability-and-saas-operations` | Métricas, logs, alertas, backups, restore e falhas de webhook | Todos os módulos |
| `resource-requests-and-commercial-overrides` | Solicitação de aumento, cortesia, limite customizado e aprovação | Entitlements e console |
| `multi-product-platform-catalog` | Produtos futuros da e-timing e assinatura por produto | Plataforma e billing |

---

## 10. Regras comerciais que precisam ser definidas

### 10.1. Plano básico

A solicitação que originou este mapa indicava:

```text
Plano: BASIC_FREE
Usuários: 1
Pacientes: 20
Agendamentos: permitidos
```

Para a gestão de contas implementada pela change posterior, a regra específica
é dois `USER` ativos por clínica, sem contar o `ADMIN`. Ela não define ainda o
entitlement `MAX_USERS` do plano `BASIC_FREE`.

Ainda é necessário definir:

- como a futura cota comercial de plano se relacionará ao limite operacional
  de `USER` ativos;
- se pacientes inativos contam;
- se o limite é por tenant ou por unidade;
- se o limite considera somente pacientes ativos;
- se o plano básico é permanente ou um trial;
- quais recursos ficam bloqueados;
- se há limite de profissionais, serviços ou agendamentos;
- se o plano básico permite importar dados;
- se pacotes são gratuitos ou pagos.

### 10.2. Plano completo

“Acesso completo” não deve ser apenas um booleano. O ideal é um catálogo de
entitlements, por exemplo:

```text
MAX_USERS
MAX_PATIENTS
MAX_PROFESSIONALS
ADVANCED_REPORTS
PACKAGE_MANAGEMENT
IMPORT_DATA
WHATSAPP_INTEGRATION
FINANCIAL_MODULE
MULTIPLE_UNITS
CUSTOM_DOMAIN
```

Cada plano deve definir seus próprios limites e features. O frontend somente
apresenta o resultado retornado pela API.

### 10.3. Excesso de limite

Quando um tenant atingir o limite, a operação deve ser rejeitada no backend.
Uma resposta candidata seria:

```json
{
  "status": 409,
  "code": "PATIENT_LIMIT_EXCEEDED",
  "message": "O limite de pacientes do plano foi atingido.",
  "details": {
    "current": 20,
    "maximum": 20,
    "plan": "BASIC_FREE",
    "upgradeAvailable": true
  }
}
```

O código é apenas ilustrativo e deverá ser definido em uma spec de contrato.

### 10.4. Downgrade

O sistema não deve apagar automaticamente dados quando a assinatura diminuir.
As opções a decidir são:

- manter dados e bloquear novos cadastros;
- permitir somente leitura;
- exigir arquivamento antes do downgrade;
- preservar agendamentos de pacientes já existentes;
- reativar automaticamente a operação após upgrade.

---

## 11. Regras de pagamento

### 11.1. Autoridade do pagamento

O browser não deve ser a autoridade do pagamento. O fluxo seguro é:

```text
Frontend solicita checkout
        |
        v
Backend cria sessão no provedor
        |
        v
Pessoa paga fora ou dentro do checkout
        |
        +--------------------------+
        |                          |
        v                          v
URL de retorno               Webhook assinado
somente informa              confirma o evento
que o fluxo terminou
        |                          |
        +------------+-------------+
                     v
           Backend atualiza assinatura
                     |
                     v
            Entitlements são recalculados
```

### 11.2. Estados possíveis

O ciclo de assinatura pode precisar de estados como:

- `INCOMPLETE`;
- `CHECKOUT_PENDING`;
- `ACTIVE`;
- `TRIALING`;
- `PAST_DUE`;
- `CANCELED`;
- `UNPAID`;
- `REFUNDED`;
- `SUSPENDED`.

Os nomes finais dependem do provedor, mas a aplicação deve possuir um modelo
canônico próprio para não acoplar as telas diretamente ao vocabulário externo.

### 11.3. Idempotência

O webhook deve ser idempotente. O mesmo evento pode chegar mais de uma vez e
não pode:

- criar duas assinaturas;
- liberar duas vezes o mesmo plano;
- gerar duas faturas internas;
- duplicar auditoria de forma inconsistente;
- rebaixar o cliente por evento antigo.

---

## 12. Modelo conceitual de dados

O modelo abaixo é conceitual e não constitui migration.

```text
PlatformUser
    |
    +--> PlatformRole

Tenant
    |
    +--> Clinic
    |       |
    |       +--> Unit
    |
    +--> Membership <--> UserIdentity
    |
    +--> Subscription --> Product --> Plan
    |                         |
    |                         +--> PlanEntitlement
    |
    +--> TenantSetting
    +--> UsageSnapshot
    +--> AuditLog

Subscription
    +--> CheckoutSession
    +--> PaymentCustomer
    +--> PaymentEvent
    +--> SubscriptionOverride

PendingRegistration
    +--> EmailVerificationToken
```

Possíveis entidades da plataforma:

- `tenant`;
- `clinic`;
- `clinic_unit`;
- `user_identity`;
- `tenant_membership`;
- `platform_user`;
- `product`;
- `plan`;
- `plan_entitlement`;
- `subscription`;
- `subscription_override`;
- `checkout_session`;
- `payment_customer`;
- `payment_event`;
- `pending_registration`;
- `email_verification_token`;
- `tenant_setting`;
- `global_setting`;
- `usage_snapshot`;
- `audit_log`.

Os nomes e a separação final devem ser definidos no backend. O frontend não
deve criar uma segunda interpretação desses dados.

---

## 13. Contratos HTTP candidatos

Os caminhos abaixo são exemplos para orientar futuras discussões. Eles não são
contratos aprovados.

### Público

```http
POST /api/public/registrations
POST /api/public/email-verifications
POST /api/public/email-verifications/resend
GET  /api/public/registration-status
```

### Sessão e conta

```http
POST /auth/login
POST /auth/refresh
POST /auth/logout
GET  /auth/me
POST /auth/password-recovery
POST /auth/password-reset
```

### Tenant e assinatura

```http
GET  /api/tenant/usage
GET  /api/tenant/entitlements
GET  /api/tenant/subscription
POST /api/tenant/checkout
POST /api/tenant/subscription/cancel
POST /api/tenant/subscription/reactivate
```

### Administração da clínica

```http
GET  /api/tenant/users
POST /api/tenant/users
PATCH /api/tenant/users/{id}
GET  /api/tenant/settings
PUT  /api/tenant/settings
```

### Administração da plataforma

```http
GET   /api/platform/tenants
GET   /api/platform/tenants/{id}
GET   /api/platform/plans
POST  /api/platform/plans
PATCH /api/platform/plans/{id}
GET   /api/platform/subscriptions
PATCH /api/platform/subscriptions/{id}
GET   /api/platform/settings
PATCH /api/platform/settings/{key}
GET   /api/platform/audit-logs
```

### Integração com pagamentos

```http
POST /api/webhooks/payments/{provider}
```

Toda futura spec deve definir autenticação, autorização, payload, resposta,
erros, idempotência e origem de cada campo antes de implementação.

---

## 14. Segurança e isolamento

### 14.1. Regras obrigatórias

- `tenantId` deve ser derivado do usuário autenticado ou de uma membership
  validada;
- nunca confiar em `tenantId` enviado livremente pelo frontend;
- `unitId` deve pertencer ao tenant e estar no escopo do usuário;
- `ADMIN` da clínica não é `PLATFORM_ADMIN`;
- o plano não deve ser alterável pelo navegador;
- o valor do checkout deve ser obtido ou validado pelo backend;
- webhooks devem validar assinatura e idempotência;
- limites devem ser verificados em transação;
- logs não devem expor tokens, senhas ou dados clínicos desnecessários;
- acesso de suporte deve ser explícito e auditável;
- RLS, se adotado, deve ser complemento e não substituto da autorização da
  aplicação;
- a conta do banco não deve possuir privilégios que contornem as políticas de
  isolamento.

### 14.2. Camadas de proteção

```text
Autenticação da sessão
        |
        v
Autorização por role/authority
        |
        v
Resolução do tenant e da unidade
        |
        v
Validação de assinatura e entitlement
        |
        v
Filtros e constraints do repositório
        |
        v
RLS ou proteção adicional do banco
        |
        v
Auditoria e observabilidade
```

---

## 15. Perguntas em aberto

Estas perguntas devem ser respondidas antes da criação das specs que dependem
delas. A coluna “impacto” indica quais capabilities mudam.

| Pergunta | Impacto | Sugestão inicial |
| --- | --- | --- |
| Como a cota comercial do plano se relacionará ao limite operacional de 2 `USER` ativos por clínica? | `plan-catalog`, `usage-limit`, `tenant-admin-user-management` | Definir entitlement próprio sem contar `ADMIN` na cota operacional |
| O limite de 20 pacientes conta inativos? | `usage-limit`, `downgrade` | Contar pacientes ativos; preservar inativos sem apagar |
| Agendamentos serão ilimitados no plano básico? | `plan-catalog`, `usage-limit`, `weekly-appointments` | Permitir agenda, mas confirmar se existe limite temporal ou quantitativo |
| O plano básico será gratuito permanente ou trial? | `tenant-lifecycle`, `subscription` | Usar `BASIC_FREE` permanente se o objetivo for aquisição sem cartão |
| O que significa “acesso completo”? | `plan-catalog`, `entitlements`, `checkout` | Criar matriz explícita de features e limites |
| Qual é o provedor de pagamento? | `checkout`, `webhook`, `billing` | Escolher antes de definir o adaptador final |
| A cobrança será mensal, anual ou ambas? | `subscription-lifecycle`, `billing` | Começar com uma periodicidade para reduzir escopo |
| Haverá período de carência após falha? | `subscription-lifecycle`, `access-states` | Manter acesso limitado durante uma janela configurável |
| O tenant nasce antes ou depois da confirmação do e-mail? | `registration`, `provisioning` | Criar estado pendente sem acesso operacional |
| A senha será criada no cadastro ou depois da confirmação? | `credential-lifecycle`, `email-verification` | Definir senha após confirmação com token de curta duração |
| O e-mail pode pertencer a várias clínicas? | `identity`, `membership`, `tenant-routing` | Começar com uma clínica por identidade e preparar membership futura |
| O plano básico terá cota diferente da cota operacional antes do upgrade? | `tenant-admin`, `usage-limit` | O `ADMIN` já pode criar `USER` até o limite operacional; decidir depois a regra comercial |
| O que acontece após cancelamento? | `subscription-lifecycle`, `downgrade` | Preservar dados e bloquear novas operações após carência |
| O cliente poderá voltar ao plano básico com mais de 20 pacientes? | `downgrade`, `data-retention` | Preservar dados, impedir novos cadastros e informar a causa |
| Haverá acesso de suporte aos pacientes? | `support-access`, `privacy`, `audit` | Não por padrão; liberar acesso temporário e auditado |
| O painel global será usado por uma só pessoa ou equipe? | `platform-roles`, `platform-console` | Criar papéis internos desde o início, mesmo que poucos sejam usados |
| O painel administrativo será rota ou frontend separado? | `platform-console`, `application-shell` | Separar layout e superfície; pode começar no mesmo repositório |
| Serão usados subdomínios por clínica? | `tenant-routing`, `domain` | Não no primeiro lançamento; resolver tenant pela sessão |
| Qual política de privacidade e retenção será aplicada? | `privacy`, `registration`, `patient-management` | Definir antes de tratar dados clínicos em produção |
| Quais e-mails transacionais serão obrigatórios? | `transactional-email`, `onboarding`, `billing` | Confirmação, recuperação, boas-vindas e pagamento |

---

## 16. Ordem recomendada de implementação futura

### Fase 0 — Decisões de produto

- confirmar limites do plano básico;
- definir recursos do plano completo;
- escolher provedor de pagamento;
- decidir cobrança, trial e carência;
- definir política de downgrade;
- definir senha, e-mail e identidade;
- confirmar modelo de domínio e painel administrativo.

### Fase 1 — Fundação de identidade e tenant

1. `identity-and-platform-role-separation`;
2. `tenant-isolation-and-context`;
3. `tenant-data-migration-and-backfill`;
4. `email-verification-and-account-activation`;
5. `tenant-provisioning-and-default-unit`;
6. `tenant-lifecycle-and-access-states`.

### Fase 2 — Plano básico e uso operacional

1. `plan-catalog-and-entitlements`;
2. `usage-limit-enforcement`;
3. `credential-lifecycle-and-recovery`;
4. `tenant-admin-user-management`;
5. `tenant-usage-and-upgrade-experience`;
6. integração dos entitlements com pacientes, agenda, serviços e pacotes.

### Fase 3 — Checkout e plano completo

1. `checkout-session-creation`;
2. `payment-webhook-and-idempotency`;
3. `subscription-lifecycle-and-entitlement-activation`;
4. `upgrade-return-and-status-refresh`;
5. `subscription-downgrade-and-data-retention`;
6. `billing-self-service`.

### Fase 4 — Control plane

1. `platform-admin-console`;
2. `global-settings-feature-flags-and-overrides`;
3. `resource-requests-and-commercial-overrides`;
4. `audit-log-and-support-access`.

### Fase 5 — Produção e escala

1. `transactional-email-delivery`;
2. `privacy-and-lgpd-data-lifecycle`;
3. `observability-and-saas-operations`;
4. `domain-and-tenant-routing`;
5. `multi-product-platform-catalog`.

---

## 17. Critérios para criar cada futura spec

Antes de criar uma capability, a change correspondente deve definir:

- objetivo e fora de escopo;
- atores envolvidos;
- estados e transições;
- regras de autorização;
- fronteira de tenant e unidade;
- contrato de entrada e saída;
- erros funcionais e técnicos;
- comportamento em concorrência;
- auditoria necessária;
- eventos assíncronos e idempotência;
- impacto no frontend e no backend;
- migração de dados, quando aplicável;
- testes unitários, integração, segurança e contrato;
- estados de carregamento, erro, vazio e sucesso na interface;
- documentação de módulo e operação.

Uma futura spec não deve descrever somente telas. O comportamento definitivo
deve ser verificável na API e no banco quando envolver autorização, tenant,
limites, pagamento ou integridade.

---

## 18. Definition of Done para as futuras changes SaaS

Uma capability SaaS só deve ser considerada concluída quando:

- houver proposta, spec, design quando necessário e tarefas;
- frontend e API tiverem contratos coordenados;
- o tenant não puder ser alterado por manipulação do cliente;
- roles de plataforma e tenant estiverem separadas;
- limites forem aplicados no backend e testados sob concorrência;
- webhooks forem autenticados e idempotentes;
- o retorno do checkout não for usado como autoridade isolada;
- dados existentes estiverem migrados ou explicitamente fora do escopo;
- dados clínicos não forem expostos em logs ou suporte comum;
- houver testes de isolamento entre dois tenants;
- houver testes para assinatura ativa, falha, cancelamento e downgrade;
- documentação de rotas, contratos e módulos estiver atualizada;
- `openspec validate <change-id> --strict` for aprovado;
- falhas de build, lint ou testes forem registradas com evidência real.

---

## 19. Próximo passo

Depois de responder as perguntas de produto, o próximo passo recomendado é
criar uma primeira change para a fundação, provavelmente combinando apenas as
capabilities de identidade, verificação de e-mail, provisionamento de tenant e
estado de acesso.

Checkout e billing devem ser tratados em changes posteriores, depois que o
modelo de tenant, sessão, assinatura e entitlement estiver estabilizado.

Este documento deve ser revisado antes de cada nova change SaaS para manter a
lista, as dependências e as decisões em aberto coerentes com o produto.
