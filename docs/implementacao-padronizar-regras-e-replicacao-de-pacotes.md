# Implementação: padronizar regras e replicação de pacotes

Este documento descreve como a change `padronizar-regras-e-replicacao-de-pacotes` foi implementada no Front-end e no Back-end. A ordem abaixo acompanha o fluxo dos dados: estrutura persistida, regras de domínio, contratos HTTP, formulário administrativo e contratação do pacote na agenda.

Os paths do Front-end são relativos à raiz `agendamentos-smart`. Os paths do Back-end são relativos à raiz do repositório irmão `.../api-agendamento-smart-api/agendamento-smart-api`.

## Resultado funcional

- A identificação gerada para o pacote combina total de sessões, serviço, frequência semanal, resumo dos dias e código da unidade. Exemplo: `10-FISIOTERAPIA-2-SEG E SEX-001`.
- A descrição é apresentada em um único campo somente leitura. O sistema grava a identificação gerada nos campos técnicos `name` e `description`, pois os contratos e a estrutura atual ainda os expõem.
- O código da unidade é sequencial por clínica, começa em `001` e aumenta. Unidades já existentes recebem códigos determinísticos ordenados pelo UUID, pois a tabela não possui data de criação.
- Pacotes novos aceitam somente segunda a sexta. Sábado e domingo são recusados na validação da API e ficam indisponíveis no formulário.
- `totalSessions` deve ser maior ou igual ao número de dias configurados na semana. Essa regra é aplicada no formulário e novamente no Back-end.
- O administrador define se os dias podem ser alterados durante o agendamento. Quando a opção está desligada, a agenda exige os mesmos dias definidos no pacote.
- Na criação, o administrador pode replicar o pacote para uma ou mais unidades da mesma clínica. Cada cópia tem seu próprio código, descrição, UUID e unidade.
- A confirmação de contratação guarda um snapshot da configuração e da prévia, e usa chave idempotente para evitar contratos duplicados em tentativas repetidas.

## 1. Persistência e códigos de unidade

### Arquivo novo — migration

**Path:** Back-end `src/main/resources/db/migration/V002__standardize_service_packages.sql` (linhas 1–53).

A migration começa adicionando `CLINIC_UNIT.code`. Para as unidades existentes, calcula uma posição por clínica com `row_number()`, ordenada pelo UUID, e converte para uma string de pelo menos três dígitos. Assim, códigos 1 a 999 ficam como `001` a `999`; valores maiores mantêm todos os dígitos. Em seguida a coluna passa a ser obrigatória, recebe uma constraint de formato numérico e uma constraint única por clínica (linhas 1–12).

Para unidades novas, a função `assign_clinic_unit_code` serializa a atribuição por clínica com `pg_advisory_xact_lock`, consulta o maior código e atribui o próximo valor antes do `INSERT` (linhas 14–27). A coluna Java é `insertable=false, updatable=false`, pois a geração pertence ao banco.

```sql
PERFORM pg_advisory_xact_lock(hashtextextended(NEW.clinic_id::text, 0));
SELECT coalesce(max(code::bigint), 0) + 1 INTO next_code
  FROM CLINIC_UNIT WHERE clinic_id = NEW.clinic_id;
NEW.code := lpad(next_code::text, greatest(3, length(next_code::text)), '0');
```

No mesmo arquivo, a migration cria `SERVICE_PACKAGE.allow_week_day_edit`, preenche registros antigos com `TRUE`, define `FALSE` como default futuro e torna o campo obrigatório (linhas 29–32). A escolha para os pacotes antigos preserva a flexibilidade que existia antes da política explícita.

Para snapshots da contratação, adiciona à tabela `PACKAGE_CONTRACT` a descrição de origem, a política de edição original, fingerprint da prévia, hash da requisição e JSON da prévia; cria também a tabela de dias configurados no contrato (linhas 34–43). Para idempotência da replicação, cria `SERVICE_PACKAGE_CREATE_REQUEST`, cuja chave primária é clínica + `idempotency_key` e que guarda autor, hash canônico do payload e resultado serializado (linhas 45–53).

**Estado da execução:** o arquivo de migration está implementado no repositório. A migration não foi executada neste trabalho; por isso, a aplicação das alterações em um banco real e a validação do trigger/constraints no ambiente continuam pendentes.

### Modelo Java da unidade

**Path:** Back-end `src/main/java/com/agendamento/smart/model/unit/ClinicUnit.java` (linhas 38–42).

Antes, a entidade não expunha um código de unidade. Agora possui `code`, lido do banco e não enviado em inserts ou updates do Hibernate:

```java
@Column(name = "code", nullable = false, length = 32, insertable = false, updatable = false)
private String code;
```

Essa configuração mantém a migration como fonte da atribuição e evita que a aplicação sobrescreva a sequência calculada pelo trigger.

### Modelo Java do pacote

**Path:** Back-end `src/main/java/com/agendamento/smart/model/servicepackage/ServicePackageDefinition.java` (linhas 27–37).

O modelo inclui `allowWeekDayEdit` como boolean obrigatório (linha 32), além do `@Version` já usado para detectar mudanças concorrentes (linha 37). `weekDays` segue como coleção de enum, preservando a configuração semanal em `SERVICE_PACKAGE_WEEK_DAY`.

### Snapshot do contrato

**Path:** Back-end `src/main/java/com/agendamento/smart/model/packageappointment/PackageAppointmentContract.java` (linhas 22–47).

O contrato guarda os dados que deram origem à contratação: descrição original, permissão de edição, fingerprint e hash, JSON da prévia e dias originalmente configurados (linhas 39–45). Os dias efetivos escolhidos no agendamento permanecem em sua coleção própria (linha 46). Isso permite distinguir a configuração do pacote da seleção aplicada àquele contrato.

## 2. Regras de domínio e gravação de pacotes no Back-end

### Request e response

**Paths:**

- Back-end `src/main/java/com/agendamento/smart/dtos/servicepackage/ServicePackageRequest.java` (linhas 7–15).
- Back-end `src/main/java/com/agendamento/smart/dtos/servicepackage/ServicePackageResponse.java` (linhas 6–12).

O request mantém `name` e `description` por compatibilidade técnica com o contrato existente, mas esses valores não controlam a identidade persistida. Inclui `allowWeekDayEdit` e `replicateToUnitIds`; o construtor legado ainda presente popula ambos com `null` (linhas 12–15), para chamadas antigas compilarem.

O response inclui `unitCode`, `allowWeekDayEdit` e `replicatedPackages`. Cada item de replicação informa ID, unidade, código e descrição gerada. Assim, a tela pode confirmar que cada destino selecionado foi realmente retornado pela API.

### Endpoints

**Path:** Back-end `src/main/java/com/agendamento/smart/controller/servicepackage/ServicePackageController.java`.

- `POST /api/service-packages` segue restrito a `ADMIN`; aceita o cabeçalho opcional `Idempotency-Key` e delega ao serviço (linhas 25–30).
- `GET /api/service-packages` mantém filtros e paginação (linhas 32–40).
- `GET /api/service-packages/{id}`, `PATCH /api/service-packages/{id}` e `PATCH /api/service-packages/{id}/status` seguem sob autorização de administrador (linhas 42–58).

Na criação sem replicação, a chave não é obrigatória. Com destinos, o serviço exige uma chave válida para tornar a operação repetível sem duplicar as cópias.

### Serviço de pacotes: criação, edição e replicação

**Path:** Back-end `src/main/java/com/agendamento/smart/service/ServicePackageService.java`.

**Antes:** a criação aplicava `request.name()` e `request.description()` ao registro; não gerava a identidade pelos dados do pacote, não carregava um código de unidade e criava somente um pacote por chamada. A regra de dias era mais permissiva e não incorporava a política de edição nem os destinos.

**Agora:**

1. `create` valida o papel de administrador e resolve os destinos em `destinations` (linhas 56–68 e 257–266).
2. `validateDays` recusa lista vazia, dias nulos ou repetidos, sábado/domingo e total de sessões abaixo da frequência semanal (linhas 219–235).
3. Para replicação, exige `Idempotency-Key` não vazia e com no máximo 120 caracteres. Bloqueia a linha da clínica, calcula o hash do payload e procura uma criação anterior com a mesma chave (linhas 68–87). Chave reutilizada por outro autor ou com dados diferentes responde conflito; mesma chave, mesmo autor e mesmo hash devolvem o resultado original.
4. Cria o pacote principal e cada cópia dentro da mesma transação. Para cada destino, resolve o serviço dentro da mesma clínica e gera a identidade usando o código próprio da unidade (linhas 88–107 e 175–196).
5. Persiste o resultado de replicação serializado na tabela de idempotência para que um retry reproduza a resposta anterior (linhas 102–106).

A parte central do método `apply` (linhas 175–196) agora substitui os valores textuais do request por um identificador gerado:

```java
String identity = canonicalDescription(request.totalSessions(), service.getName(), days, unit.getCode());
definition.setName(identity);
definition.setDescription(identity);
definition.setTotalSessions(request.totalSessions());
definition.setTotalPrice(request.totalPrice().setScale(2, RoundingMode.HALF_UP));
definition.setWeekDays(new LinkedHashSet<>(days));
definition.setActive(request.active());
if (creating || request.allowWeekDayEdit() != null) {
    definition.setAllowWeekDayEdit(Boolean.TRUE.equals(request.allowWeekDayEdit()));
}
```

`canonicalDescription` (linhas 237–255) valida que o código tenha pelo menos três dígitos, converte o nome do serviço para maiúsculas em `pt-BR`, resume os dias em ordem e monta `sessões-serviço-frequência-dias-código`. Cinco dias são resumidos como `SEG A SEX`; um dia usa sua abreviação; os demais usam vírgula e `E`. O método rejeita identidade acima de 255 caracteres.

Para os destinos, o serviço exige IDs distintos, diferentes da unidade de origem, pertencentes à mesma clínica e existentes. A ordenação por código torna determinística a criação das cópias (linhas 257–266).

`payloadHash` inclui unidade de origem, serviço, sessões, preço normalizado, dias validados, status, política e destinos ordenados (linhas 268–280). Logo, o mesmo token não pode reaproveitar-se para uma solicitação diferente.

Na edição, a API rejeita destinos porque replicação só é permitida na criação. Também impede mover o pacote para outra unidade e bloqueia alterações se houver contrato de agendamento associado (`requireMutable`, linhas 151–164 e 203–207). A regra evita que a mudança do catálogo reescreva condições de uma contratação já realizada.

### Consulta elegível e autorização por unidade

**Paths:** Back-end `src/main/java/com/agendamento/smart/repository/ServicePackageRepository.java` (linhas 33–54) e `src/main/java/com/agendamento/smart/service/ServicePackageService.java` (linhas 110–134).

Antes, a busca de pacotes era compartilhada sem o filtro completo de elegibilidade para contratação. Agora, para usuário `BASIC`, `findAll` fixa a unidade permitida, força `active=true` e chama `findEligiblePageForUnit`. A query exige dias configurados, sessões suficientes e ausência de sábado e domingo. O administrador ainda pode consultar o catálogo administrativo completo, inclusive registros históricos que precisam de correção.

### Código da unidade nos catálogos

**Paths:**

- Back-end `src/main/java/com/agendamento/smart/dtos/catalog/UnitOptionResponse.java` (linha 5).
- Back-end `src/main/java/com/agendamento/smart/service/CatalogService.java` (linhas 62–68).

O contrato da opção de unidade ganhou `code`, e `CatalogService.units` o inclui ao converter cada unidade autorizada. Isso entrega ao formulário o código necessário para pré-visualizar a descrição e permite mostrar o código ao lado do nome da unidade.

## 3. Formulário e modelos do Front-end

### Tipos da unidade

**Path:** `src/@types/appointment.ts` (linhas 19–25).

`UnitOption` ganhou `code?: string | null`. A forma opcional permite que componentes consumam a resposta durante transições ou dados antigos; o formulário exige valor não vazio antes de enviar criação ou destino de replicação.

### Gerador de descrição

**Arquivo novo:** `src/features/packages/model/package-description.ts` (linhas 1–63).

O arquivo define os cinco dias comerciais e as abreviações portuguesas (linhas 3–17). `formatPackageDescription` (linhas 19–55) recebe sessões, serviço, dias e código, rejeita dados incompletos ou dias que não sejam dias úteis, e devolve a string normalizada. Esse gerador serve para a visualização imediata; o Back-end repete a regra e continua sendo a autoridade final.

```ts
const dayText = labels.length === 5
  ? 'SEG A SEX'
  : labels.length === 1
    ? labels[0]
    : `${labels.slice(0, -1).join(', ')} E ${labels[labels.length - 1]}`

return `${sessions}-${service}-${selected.length}-${dayText}-${code}`
```

Exemplos: `10-FISIOTERAPIA-2-SEG E SEX-001`, `10-PILATES-5-SEG A SEX-002` e `8-MASSAGEM-1-QUA-003`. `packageDisplayDescription` (linhas 57–63) mostra a descrição canônica quando `name` e `description` são iguais; para registros antigos divergentes, preserva o nome legado em vez de exibir uma descrição incorreta.

### Validação e conversão do formulário

**Path:** `src/features/packages/model/package-form-schema.ts` (linhas 1–91).

**Antes:** o formulário incluía `name` e `description` editáveis, aceitava os sete dias no tipo e verificava apenas a seleção e a quantidade mínima básica de sessões.

**Agora:** o schema recebe unidade, serviço, sessões, preço, dias, `allowWeekDayEdit`, booleano de replicação e IDs dos destinos (linhas 16–42). A lista apresentada como selecionável usa apenas `businessWeekDays`; a união com sábado e domingo continua no parser do schema apenas para que dados históricos com fins de semana possam ser carregados e removidos. O refinamento recusa esses dias ao salvar (linhas 27–38).

O `superRefine` verifica `totalSessions >= weekDays.length`, exige ao menos um destino quando replicar e impede destinos repetidos ou iguais à unidade de origem (linhas 43–70). `toServicePackageInput` converte sessões para número, filtra apenas dias úteis, envia a política e só inclui `replicateToUnitIds` quando a replicação está marcada (linhas 74–91). Não transmite nome ou descrição manuais.

### Modal de pacote

**Path:** `src/features/packages/components/package-form-modal.tsx`.

**Antes:** `emptyPackageForm` inicializava campos `name` e `description`; a tela mostrava inputs editáveis para ambos; o seletor permitia sábado e domingo; o submit apenas apresentava erros do schema.

**Agora:**

- Estado inicial sem campos livres: unidade/serviço vazios, 10 sessões, preço vazio, dias vazios, `allowWeekDayEdit=false` e replicação desativada (linhas 34–45).
- A descrição é calculada a partir do serviço escolhido, número de sessões, dias e `selectedUnit.code` (linhas 85–93). O campo usa `readOnly` (linhas 179–194).
- O seletor de unidade apresenta o código e fica imutável durante edição, pois a unidade integra a identidade do pacote (linhas 196–219).
- Sábado e domingo aparecem desabilitados. Dados históricos que ainda tenham esses dias ganham botões “Remover ...” para permitir saneamento sem tornar os dias selecionáveis de novo (linhas 293–335).
- O checkbox “Permitir edição dos dias da semana no agendamento” mapeia diretamente para `allowWeekDayEdit`. Em pacote legado sem política explícita, a edição fica bloqueada e a tela explica que os dados precisam ser atualizados (linhas 337–355).
- A seção de replicação só aparece na criação. Ao marcar, lista outras unidades com checkbox; não permite selecionar origem, destinos sem código ou catálogo em erro. A função `chooseUnit` também remove a nova origem de destinos anteriormente marcados (linhas 116–135 e 357–407).
- A mensagem de frequência insuficiente aparece imediatamente e desabilita o botão Salvar (linhas 94–99 e 413–418). O submit repete o schema, verifica disponibilidade dos códigos e impede o envio quando houver erro (linhas 137–167).

### Interface HTTP e normalização no Front-end

**Path:** `src/features/packages/api/packages.ts`.

`ServicePackage` inclui `unitCode` e `allowWeekDayEdit`; `ServicePackageInput` não possui `name`/`description`, mas contém política e destinos; `ServicePackageSaveResponse` descreve as cópias retornadas (linhas 12–44). A query continua aceitando filtro `name` por compatibilidade com o endpoint legado (linhas 46–57 e 122–152).

O mutation de criação agora recebe `{data, idempotencyKey}` e envia `Idempotency-Key` (linhas 157–169). `normalizeServicePackagePage` segue aceitando tanto a resposta paginada quanto arrays antigos (linhas 73–120), reduzindo o risco de regressão em instalações com payloads anteriores.

## 4. Submissão administrativa e confirmação de replicação

**Path:** `src/features/packages/pages/packages-page.tsx`.

`formFromPackage` reabre os valores técnicos do pacote, incluindo dias e política, mas nunca reabre replicação (linhas 38–49). `openEditModal` recusa edição quando o response não contém uma política booleana, para evitar inferir silenciosamente uma configuração (linhas 145–157).

Em nova criação, a página converte o formulário pelo schema e cria uma chave UUID. Enquanto o payload serializado não mudar, retries reutilizam a mesma chave; ao mudar o payload, uma chave nova é gerada (linhas 73, 137–143 e 175–191). Depois do response, compara IDs das unidades solicitadas com as cópias confirmadas. Se a API não confirmar todos os destinos, fecha o modal e avisa para conferir a listagem antes de tentar novamente (linhas 192–210). Isso evita que a interface declare sucesso parcial como se fosse replicação completa.

## 5. Aplicação da política no agendamento de pacotes

### Diálogo e contrato de confirmação no Front-end

**Path:** `src/features/packages/components/package-appointment-dialog.tsx`.

O diálogo apresenta os pacotes elegíveis com a descrição compatível com dados novos e antigos. Para criar uma prévia, valida que o pacote seja válido, que os dias efetivos não tenham sábado/domingo, não sejam repetidos e não ultrapassem as sessões. Se `allowWeekDayEdit=false`, exige o conjunto exato de dias configurados; se `true`, permite que o usuário escolha outros dias úteis.

A confirmação depende de uma prévia atual. O fingerprint acompanha o pacote e a seleção; quando os dados se alteram, o diálogo trata a prévia como desatualizada e pede atualização. A chave idempotente da confirmação é mantida por solicitação efetiva, e uma tentativa repetida com os mesmos dados reutiliza a chave.

**Path:** `src/features/packages/api/package-appointments.ts` (linhas 25–78).

O mutation de confirmação transporta `idempotencyKey` e o fingerprint da prévia, além do request. A API envia `Idempotency-Key`; a confirmação exige o fingerprint produzido pela prévia. Se omitida por um chamador legado, o client cria uma chave UUID, mas a tela de contratação utiliza a chave controlada pelo fluxo do diálogo.

### Preview, validação e confirmação no Back-end

**Paths:**

- Back-end `src/main/java/com/agendamento/smart/controller/packageappointment/PackageAppointmentController.java` (linhas 13–18).
- Back-end `src/main/java/com/agendamento/smart/service/packageappointment/PackageAppointmentService.java` (linhas 42–208).

O endpoint `POST /api/package-appointments/preview` constrói uma prévia sem persistir os agendamentos. `POST /confirm` exige `Idempotency-Key` e recebe `X-Preview-Fingerprint`.

Na confirmação, o serviço procura primeiro um contrato anterior para a mesma clínica e chave. Se não existir, exige fingerprint, bloqueia a clínica e o pacote, recalcula a prévia e compara o fingerprint apresentado com o atual. Diferença gera conflito de prévia obsoleta (linhas 52–68). A sequência serializa confirmações concorrentes e assegura que o pacote não mudou entre a prévia e a gravação.

O contrato é persistido com dados financeiros e de configuração, dias efetivos, fingerprint, hash da requisição e JSON da prévia antes de criar os agendamentos (linhas 69–88). Tudo ocorre dentro da transação. Cada agendamento fica vinculado ao contrato.

`findPackage` só permite contratar pacote ativo na mesma clínica/unidade, e ainda recusa registros históricos incompatíveis: sem dias, com fim de semana ou com sessões menores que a frequência (linhas 98–112). `validateEffectiveDays` também aplica fins de semana, duplicidade, contagem máxima e política de edição no servidor (linhas 126–137). A geração das sessões percorre as datas na timezone da unidade até completar o número contratado (linhas 139–152).

O fingerprint usa versão e `updatedAt` do pacote, descrição, sessões, preço, política, dias configurados, hash do pedido e horários calculados (linhas 159–171). No retry, `replay` só devolve o contrato existente ao mesmo usuário e para o mesmo hash de requisição; reutilização incompatível retorna conflito (linhas 199–207).

## 6. Compatibilidade de apresentação e leitura

**Paths:**

- `src/features/packages/components/package-table.tsx`.
- `src/features/packages/components/package-detail-panel.tsx`.
- `src/features/packages/components/package-table-filter.tsx`.
- `src/features/packages/model/package-description.ts` (linhas 57–63).

A tabela, o detalhe e o seletor de contratação usam `packageDisplayDescription` para apresentar uma descrição única sem quebrar pacotes antigos em que nome e descrição divergiam. O filtro passa a ser rotulado como descrição; o parâmetro enviado continua compatível com o parâmetro `name` da API existente. O código da unidade e a política de edição também passam a aparecer nos contextos de administração relevantes.

## 7. Testes e verificações registrados

Os arquivos de teste cobrem as regras de descrição, validação do formulário, serialização do request, tabela/admin, confirmação e fluxo de agenda:

- Front-end: `src/features/packages/model/package-description.test.ts`.
- Front-end: `src/features/packages/model/package-form-schema.test.ts`.
- Front-end: `src/features/packages/api/packages.test.ts`.
- Front-end: `src/features/packages/pages/packages-page.test.tsx`.
- Front-end: `src/features/packages/__tests__/package-appointment-dialog.integration.test.tsx`.
- Front-end: `src/features/appointments/__tests__/agenda-cell-entry.integration.test.tsx`.
- Back-end: `src/test/java/com/agendamento/smart/service/ServicePackageServiceTest.java`.
- Back-end: `src/test/java/com/agendamento/smart/service/packageappointment/PackageAppointmentServiceTest.java`.

Conforme execução registrada durante a implementação, os testes direcionados do Front-end passaram (aproximadamente 66 casos), o build de produção passou e o ESLint direcionado aos arquivos alterados passou. O ESLint global ainda reporta 18 erros em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, fora do módulo de pacotes. No Back-end, passaram os 14 testes direcionados (9 de serviço de pacote e 5 de agendamento por pacote). A change OpenSpec foi validada; a validação estrita aponta informações de alinhamento dos specs de origem que impedem arquivá-la. A migration não foi aplicada a banco.

## 8. Roteiro de ponta a ponta para reproduzir a implementação

1. Aplicar a migration V002 no ambiente configurado antes de iniciar o código que depende da coluna `code`, das tabelas de snapshot e da tabela de idempotência.
2. Confirmar que toda unidade da clínica recebeu código e que inserções concorrentes são serializadas pelo trigger.
3. Publicar a API com os modelos de unidade/pacote/contrato, respostas de catálogo, DTOs e `ServicePackageService`.
4. Criar pacote com unidade, serviço, sessões, preço, dias úteis e política. Para replicação, enviar os IDs destinos e `Idempotency-Key`.
5. Verificar que cada resposta e cada cópia tem `unitCode` e descrição própria; que a mesma chave e payload retorna os mesmos resultados; e que reaproveitar chave com outro payload resulta em conflito.
6. Publicar o Front-end com `UnitOption.code`, gerador e schema, substituir Nome/Descrição editáveis pelo campo calculado, e habilitar o checkbox de política e a seleção de destinos.
7. Na edição, manter a unidade imutável e não enviar destinos. Não permitir alteração de pacote já vinculado a contrato.
8. Na agenda, carregar somente pacotes elegíveis, gerar preview com os dias selecionados, exigir fingerprint vigente e confirmar com uma chave idempotente.
9. Verificar que política desligada trava os dias; ligada permite escolher dias úteis alternativos; sábado/domingo são rejeitados em todos os caminhos.
10. Executar as verificações direcionadas descritas na seção anterior e validar OpenSpec. Aplicar e verificar a migration no banco do ambiente antes de considerar o deploy concluído.

## Arquivos de referência da change

- Front-end: `openspec/changes/padronizar-regras-e-replicacao-de-pacotes/`.
- Especificação complementar da API: `openspec/changes/padronizar-pacotes-e-replicacao-por-unidade/` no repositório do Back-end.
- Front-end: `src/features/packages/README.md` e `src/features/appointments/README.md`.
- Back-end: `src/main/java/com/agendamento/smart/model/servicepackage/README.md`, `src/main/java/com/agendamento/smart/controller/servicepackage/README.md` e `src/main/java/com/agendamento/smart/controller/packageappointment/README.md` (paths relativos à raiz do repositório Back-end indicada no início).

> As linhas citadas são as posições atuais dos trechos no checkout consultado. Caso arquivos sejam editados depois, use os caminhos e nomes dos símbolos para localizar novamente os trechos.
