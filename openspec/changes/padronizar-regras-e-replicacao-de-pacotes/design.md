# Design

## Context

A motivação e o escopo estão em `proposal.md`. A inspeção estática de 17/12/2026
encontrou os seguintes pontos; eles não são evidência de execução em produção:

| Área | Evidência no checkout | Consequência |
| --- | --- | --- |
| Definição | `ServicePackage` e `ServicePackageInput`, em `src/features/packages/api/packages.ts`, têm `name`, `description`, sessões, dias e frequência, sem política de edição ou código da unidade | Ampliar o contrato sem inferir os novos valores no navegador |
| Formulário | `packageFormSchema` aceita sete dias e só exige sessões inteiras positivas; `PackageFormModal` possui Nome e Descrição livres | Substituir entrada livre pela composição e acrescentar validação cruzada |
| Unidade | `UnitOption`, em `src/@types/appointment.ts`, contém `id`, `name`, `tenantId` e `timeZone`, sem `code` | O código real é uma dependência do contrato da API; não é derivável do ID |
| Contratação | `PackageAppointmentDialog` carrega os dias do pacote e permite editar os sete dias; invalida a prévia ao mudar entradas | Condicionar controles à política e validar os dias efetivos |
| API consumida | CRUD de `/api/service-packages`, prévia e confirmação de `/api/package-appointments` | Reutilizar recursos e acrescentar garantias no servidor |
| Testes existentes | `package-form-schema.test.ts` aceita domingo e sete dias; testes de página exigem Nome; integração cobre seleção de unidade e prévia | Alterar expectativas de domínio e acrescentar casos de limite, política e cópias |

O repositório do backend não foi inspecionado nesta proposta. Persistência,
autorização e transações descritas abaixo são trabalho futuro na API irmã.
O catálogo administrativo e a elegibilidade já têm diferenças documentadas na
change de contratação; esta proposta não amplia permissões do catálogo para
contornar essa dependência.

## Goals / Non-Goals

**Goals:**

- Derivar a mesma descrição na prévia local e na resposta autoritativa da API.
- Manter um único conjunto de validações de domínio no backend para criação,
  edição, cópias, prévia e confirmação, com antecipação de erros na interface.
- Fazer a replicação em uma operação transacional e compatível com os recursos
  HTTP atuais, preservando os registros e contratos históricos.

**Non-Goals:**

- Converter a descrição em chave primária ou chave única de negócio.
- Converter enumerações globais de agenda para apenas cinco dias: o bloqueio
  pertence ao fluxo de pacotes e não reescreve dados antigos.
- Alterar regras de preço, profissional, disponibilidade ou agenda manual.
- Executar migrations, alterar dados ou publicar aplicações nesta proposta.

## Decisions

### 1. Uma descrição visível, com compatibilidade do nome técnico

A pessoa solicitante confirmou a substituição de Nome e Descrição por um único
campo gerado. Para novos pacotes e edições permitidas, o servidor preencherá
`description` com a composição canônica e manterá `name` com o mesmo valor como
alias de compatibilidade. Ambos deixam de ser entradas livres da interface.
Isso permite que seletores e o parâmetro textual `name` continuem funcionando
sem remover campos do contrato numa única entrega. Texto recebido nesses campos
não será fonte de verdade: o servidor gera o resultado pelos componentes.

O frontend usa a identificação retornada após salvar. Registros antigos mantêm
seu `name` e sua descrição histórica até uma edição explícita permitida; a
listagem continua mostrando o identificador legado. No detalhe, uma descrição
histórica diferente é preservada. Não haverá conversão por simples consulta.

Remover imediatamente `name` foi descartado por quebrar consumidores existentes;
manter Nome livre foi descartado pela confirmação do solicitante. Gerar apenas
no cliente permitiria adulteração e divergência entre unidades.

### 2. Composição determinística e código real da unidade

Criar uma função de apresentação na feature, coberta por exemplos comuns à API.
Ela recebe sessões, nome do serviço, dias e código; não consulta catálogos nem
gera IDs. A ordem é segunda a sexta; as abreviações e separadores são os da
spec. O nome do serviço recebe trim e maiúsculas pt-BR, preservando acentos e
espaços internos. Hífens que já pertençam ao nome do serviço são preservados:
a descrição é texto de exibição, não um formato a ser dividido para extrair IDs.

| Sessões | Serviço | Dias | Código | Resultado |
| --- | --- | --- | --- | --- |
| 10 | Fisioterapia | segunda e sexta | `001` | `10-FISIOTERAPIA-2-SEG E SEX-001` |
| 10 | Fisioterapia | segunda a sexta | `001` | `10-FISIOTERAPIA-5-SEG A SEX-001` |
| 3 | Pilates | terça | `002` | `3-PILATES-1-TER-002` |
| 8 | Fisioterapia | segunda, quarta e sexta | `010` | `8-FISIOTERAPIA-3-SEG, QUA E SEX-010` |

O contrato de `/api/units` deve expor `code` textual. A API irmã não possui
esse campo hoje; por decisão do solicitante de 18/12/2026, uma evolução de
persistência deve atribuir códigos sequenciais por clínica, começando em `001`.
Para o preenchimento dos registros existentes, usar data de criação da unidade
quando disponível e ID como desempate; sem data, ordenar por ID. O servidor
deve alocar o próximo código em novas unidades com unicidade por clínica e
controle de concorrência. A sequência usa largura mínima de três dígitos;
`1000` vem após `999` sem truncar. Um código atribuído não é renumerado.
O código é conservado integralmente no frontend, sem conversão numérica ou
preenchimento artificial. Respostas de pacote acrescentam `unitCode` para
identificar origem/destino; ausência em dados antigos deve ser distinguida de
código válido. Para criar ou converter uma definição, código ausente bloqueia a
gravação. Se a API não possui código persistido, sua inclusão exige planejamento
da migration e saneamento explícito dos cadastros, sem inventar códigos.

O servidor gera e persiste a descrição no salvamento. Renomear posteriormente
o serviço ou alterar o código de uma unidade não reescreve pacotes usados ou
snapshots; uma nova edição válida da definição usa os valores atuais.

### 3. Política positiva, dias úteis e validação cruzada

Usar `allowWeekDayEdit: boolean`, com semântica positiva correspondente ao
checkbox. **Decisão de planejamento para o padrão não especificado:** novo
pacote começa com `false`; ausência em um registro anterior à mudança é
resolvida pela API como `true`, preservando a edição que existia. A API devolve
sempre a política efetiva; o cliente não usa ausência de campo como permissão.
Enquanto faltar a resposta necessária, a contratação fica indisponível com erro
recuperável de compatibilidade, em vez de presumir uma política.

Manter a enumeração de sete dias para leitura histórica e definir separadamente
os cinco dias aceitos em novas gravações e contratações. Sábado/domingo são
mostrados desabilitados; no formulário de um legado inválido, mostrar também a
pendência histórica e uma ação acessível `Remover sábado` ou `Remover domingo`
antes de salvar. Não limpar
dias inválidos silenciosamente ao abrir o formulário.

Validar inteiro positivo, conjunto não vazio, dias distintos e úteis e
`totalSessions >= quantidade de dias distintos`. A frequência não é um campo
editável. Não exigir múltiplo exato das sessões pela frequência. Aplicar a mesma
comparação aos dias efetivos quando a edição estiver permitida. `false` exige
igualdade de conjuntos, independentemente da ordem, sem aceitar duplicatas.

Default falso para todos os registros foi descartado por mudar o comportamento
de pacotes antigos válidos. Um checkbox negativo como “Bloquear edição” foi
descartado porque o pedido textual definiu marcar para permitir.

### 4. Replicação ligada ao salvamento da definição

**Decisão de planejamento para o fluxo não detalhado no pedido:** oferecer a
opção apenas no cadastro. A unidade de origem de uma definição editada permanece
fixa; uma cópia para outra unidade não transfere a origem.
A replicação começa desmarcada e não é preferência permanente do pacote.
Replicação posterior de uma definição existente não integra este recorte.

A seleção usa IDs únicos das demais unidades autorizadas, mostrando nome e
código. Reutiliza o mesmo serviço pertencente à clínica, sem presumir uma
regra de disponibilidade de serviço por unidade. Não criar serviços, ajustar preços ou atribuir
permissões automaticamente. Cada cópia conserva situação, política, preço e
condições da definição salva e tem identidade e auditoria próprias.

**Decisão de planejamento de consistência:** a API executa a criação da
origem e todas as cópias numa transação. Requisições independentes por destino
no navegador foram descartadas por produzirem sucesso parcial. Atualizar uma
cópia existente pela descrição foi descartado porque a descrição não é única.
Essa operação cria cópias novas e não configura sincronização posterior.

### 5. Evolução proposta dos contratos HTTP

Os nomes abaixo são proposta de integração, sem afirmação de disponibilidade
na API atual. Adaptá-los às convenções reais deve preservar as garantias da spec.

| Recurso | Alteração proposta |
| --- | --- |
| `GET /api/units` | Acrescentar `code` textual às unidades autorizadas |
| Listagem/detalhe/elegibilidade de pacote | Retornar `allowWeekDayEdit`, `unitCode` e identificação canônica ou legada; aplicar elegibilidade no servidor |
| `POST /api/service-packages` | Receber condições atuais, `allowWeekDayEdit` e `replicateToUnitIds?: string[]`; gerar `name`/`description` no servidor |
| `PATCH /api/service-packages/{id}` | Receber a política junto dos campos editáveis; validar imutabilidade; preservar unidade de origem; não receber destinos |
| Resposta de salvamento | Manter o objeto da origem compatível com `ServicePackage`, acrescentando `replicatedPackages` com identificador, unidade, código e descrição das cópias; lista vazia sem replicação |
| Busca de pacotes | Manter o parâmetro `name` enquanto a interface o rotula `Descrição`; buscar a identificação persistida e preservar paginação/filtros |
| Prévia/confirmação de contratação | Preservar payload de dias efetivos; carregar a política do pacote no servidor, sem aceitar política fornecida pelo contratante |

O envio novo sempre explicita `allowWeekDayEdit`. Para clientes anteriores que
omitirem o campo, criação usa `false`; edição preserva a política existente.
Valor nulo ou de tipo incorreto é inválido. `replicateToUnitIds` omitido ou vazio
no POST significa salvar apenas a origem; na interface, opção ativada sem destinos é
erro de preenchimento. A API rejeita IDs repetidos ou iguais à origem.

Usar `Idempotency-Key` para o salvamento com replicação. A identidade inclui
clínica, autor e operação/recurso, com comparação do payload canônico. O cliente
preserva a chave ao repetir o mesmo envio após resposta perdida e gera outra
ao alterar dados. Repetição de sucesso retorna os mesmos registros; chave
reutilizada com outro conteúdo é conflito. Falhas revertidas não reservam um
resultado de sucesso. Validação, gravação e registro de idempotência devem
garantir consistência também em chamadas concorrentes.

Usar o envelope de erros vigente, com associação a campo ou destino quando
autorizado. Os casos precisam distinguir dias proibidos, sessões insuficientes,
código ausente, edição de dias bloqueada, imutabilidade, destino não autorizado
e prévia desatualizada. A nomenclatura de códigos segue a API irmã; não expor
detalhes de unidades externas ao escopo.

### 6. Revalidação na contratação e preservação histórica

O diálogo único atende topbar e célula da agenda. Carregar política e dias ao
escolher pacote; limpar seleção incompatível ao trocar pacote/unidade; invalidar
prévia ao mudar dados efetivos. Incluir versão/condições relevantes do pacote,
inclusive política, na validade da prévia do servidor. A confirmação recalcula
e compara condições antes de persistir, além das verificações já existentes de
conflito, capacidade e escopo.

O snapshot passa a conservar descrição de origem, dias configurados, política
e dias efetivos. A descrição administrativa não muda quando uma contratação usa
outros dias. O gerador continua percorrendo datas no fuso da unidade até o total
exato; a data mínima pode cair em qualquer dia, mas as novas ocorrências de
pacote só podem cair nos dias úteis efetivos. Bloquear a data mínima por si só
foi descartado por alterar a semântica vigente da entrada pela célula.

Pacotes antigos inválidos permanecem administrativos e são excluídos da
elegibilidade; prévia/confirmação também os rejeitam por ID. Pacotes mutáveis
podem ser corrigidos; usados exigem novo cadastro. Não cancelar, recalcular ou
apagar contratos/sessões anteriores. A opção de editar dias não autoriza
remarcar sessões que já foram confirmadas.

### 7. Dependências de especificação e escopo da entrega

| Delta | Fonte dos requisitos modificados | Ordem de promoção |
| --- | --- | --- |
| `service-package-management` | `gerenciar-pacotes-flexiveis/specs/service-package-management/spec.md` | Promover origem antes deste delta |
| `package-appointment-contracts` | `agendamento-automatico-por-pacotes/specs/package-appointment-contracts/spec.md` | Promover origem antes deste delta |
| `service-package-listing` | `openspec/specs/service-package-listing/spec.md` | Já existe na base |
| `weekly-appointments` | `agendar-pacote-pela-celula-vazia/specs/weekly-appointments/spec.md` | Promover o requisito de origem antes deste delta |

Os caminhos das changes na tabela são relativos a `openspec/changes/`.
A existência desses arquivos não confirma que suas tarefas de backend estejam
concluídas. Esta change deve coordenar a revisão/promoção das origens quando
estiverem prontas; não as arquiva nem altera para fazer a nova proposta passar.

## Risks / Trade-offs

- [Código da unidade ausente no contrato observado] → verificar a propriedade
  real e expô-la como texto; impedir criação sem código em vez de inferi-lo.
- [Backend pode exigir nome ou limitar o tamanho da descrição] → gerar ambos
  os campos no servidor e verificar os limites reais antes de integrar; não
  truncar a composição silenciosamente.
- [Legados antes elegíveis passam a ser inválidos] → preservar consulta e
  contratos existentes, indicar motivo e orientar correção ou nova definição.
- [Catálogo administrativo não equivale à elegibilidade] → preservar permissões
  existentes e entregar a validação correspondente na API, sem depender de filtro
  local ou ampliar o acesso de `BASIC` aos endpoints administrativos.
- [Replicação exige transação e idempotência no backend] → testes de rollback,
  reenvio e concorrência; não habilitar a opção com gravações parciais do cliente.
- [Changes de origem ainda ativas] → manter a ordem de promoção explícita e
  validar os deltas contra as fontes antes de arquivar a nova change.

## Migration Plan

Plano futuro, sem execução nesta entrega:

1. No backend, confirmar limites de texto, modelo de pacote, mecanismo de
   idempotência e ordem de cadastro disponível para as unidades. Preparar
   migration de código por clínica, com preenchimento determinístico de unidades
   existentes, unicidade e alocação concorrente para novos cadastros. Preparar
   também alteração de persistência da
   política distinguindo registros anteriores de novos: preencher ou interpretar
   explicitamente os legados como `true` antes de aplicar `false` a novos
   cadastros. Verificar a ordem em banco descartável; executar migrations
   somente com a confirmação exigida pelo projeto.
2. Expor código e política efetiva, preservar registros legados e entregar
   composição, validações, gravação atômica e regras de contratação na API.
   Verificar contratos e isolamento em ambiente descartável autorizado.
3. Atualizar tipos, schemas, formulário, listagem e diálogo do frontend para os
   contratos novos. Liberar o fluxo somente com os campos e garantias disponíveis.
4. Validar casos de aceitação e atualizar READMEs. Converter pacotes antigos
   apenas por edição administrativa explícita que respeite a imutabilidade.
5. Promover as changes de origem quando concluídas e validadas; só então
   arquivar esta, depois de implementar e validar todas as suas tarefas.

Rollback: preservar colunas, cópias, códigos e snapshots já gravados; retirar a
entrada do novo fluxo se necessário, mantendo as validações da API. Não apagar
dados nem restaurar permissão incondicional para dias fixos. Rollback de frontend
que não conheça a política exige bloquear a contratação incompatível até alinhar
os contratos novamente.
