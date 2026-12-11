# Design

## Context

O frontend já possui catálogos de unidades, serviços e pacientes via RTK Query,
uma casca interna com `ADMIN`/`BASIC` e uma agenda que consulta a API por
instante absoluto. A API irmã já persiste `Patient`, `ServiceOffering` e
`Appointment`, mas o cadastro de paciente aceita somente nome e unidades e a
criação manual de appointment sempre começa em `AGENDADO`, exige data futura e
não aceita status histórico no request.

O arquivo fornecido tem uma aba com 664 linhas e 35 colunas. As colunas úteis
para este incremento são `Status`, `Data`, `Hora Início`, `Hora Fim`, `ID
paciente`, `Paciente` e `Profissional`; unidade, procedimento, valores e dados
de contato estão ausentes ou sem contrato compatível. Há 53 IDs de paciente e
50 nomes distintos, portanto nome não é uma chave suficiente para deduplicar.

## Goals / Non-Goals

**Goals:**

- Ler o XLSX no backend, normalizar somente campos definidos na spec e devolver
  um resultado de lote sem expor células pessoais desnecessárias.
- Permitir histórico passado e status mapeado sem alterar o contrato de criação
  manual da agenda.
- Garantir isolamento de clínica, defaults explícitos, processamento parcial e
  repetição idempotente por origem/linha lógica.
- Oferecer uma tela administrativa pequena, responsiva e coerente com a casca
  existente, sem duplicar parser ou regra de domínio no navegador.

**Non-Goals:**

- Converter o relatório em um cadastro completo de prontuário, financeiro,
  convênio ou contato.
- Criar profissionais automaticamente por texto ou mudar as regras do CRUD
  manual de pacientes, serviços e agendamentos.
- Implementar pré-visualização completa de cada célula, edição em massa,
  desfazer ou exclusão de uma importação já confirmada.

## Decisions

### Endpoint de lote separado da criação manual

O backend expõe `POST /api/imports/patients-appointments` com `file`, `unitId`
opcional, `serviceId` opcional e `sourceSystem` opcional, cujo default é
`ZENFISIO` na tela desta change. A operação retorna `200` com um DTO de resumo:

```json
{
  "fileName": "...",
  "sourceSystem": "ZENFISIO",
  "rowsSeen": 664,
  "patients": { "created": 53, "reused": 0 },
  "appointments": { "created": 664, "reused": 0 },
  "skipped": 0,
  "defaults": {
    "unitId": "...",
    "serviceId": "...",
    "serviceCreated": true,
    "durationMinutes": 55,
    "price": "0.00",
    "capacity": 10
  },
  "warnings": [{ "row": 2, "code": "...", "message": "..." }],
  "errors": [{ "row": 8, "code": "...", "message": "..." }]
}
```

O DTO real não repete nomes, CPF, telefone ou conteúdo bruto de células. A
operação é separada de `POST /api/appointments` porque precisa aceitar
histórico, status inicial e defaults sem enfraquecer as garantias de data futura
e status inicial do fluxo manual.

Uma alternativa seria o frontend converter a planilha e chamar os endpoints
existentes linha a linha. Isso duplicaria parsing, exporia regras de conflito
no cliente, produziria centenas de requests e não permitiria uma transação
individual segura; por isso o upload é processado no backend.

### Parser e normalização do XLSX

O backend usará um leitor OOXML aprovado para Java e imporá limite de tamanho
antes de abrir o arquivo. A primeira aba será lida como tabela; cabeçalhos serão
normalizados removendo acentos, espaços extras e diferenças de caixa. Datas e
horários serão aceitos nos formatos exibidos pelo relatório (`dd/MM/yyyy`,
`HH:mm` e `HH:mm:ss`).

`Data` e `Hora Início` são essenciais. `Hora Fim` produz a duração quando a
diferença estiver entre 1 e 480 minutos; caso contrário, a linha usa 55 minutos
e gera aviso. `ID paciente` será tratado como string para não perder zeros em
outras planilhas, e `Paciente` será normalizado apenas para comparação/nome
persistido. Colunas sem contrato são ignoradas, nunca convertidas em campos
inventados.

### Resolução de defaults e referências

O serviço de importação resolve a clínica do `User` autenticado. Se `unitId`
não vier, usa a `activeUnitId` da sessão quando disponível e, para `ADMIN` sem
unidade ativa, a primeira unidade ativa ordenada por nome. A unidade informada
precisa pertencer à clínica e estar ativa para receber novos appointments.

Se `serviceId` estiver presente, ele é validado na clínica. Caso contrário, o
serviço `Atendimento importado` é localizado por nome sem diferenciar caixa ou
criado com 55 minutos, `0.00` e capacidade 10. A criação concorrente trata a
restrição de nome buscando novamente o registro vencedor. A capacidade 10 é
suficiente para o arquivo fornecido, que apresenta no máximo sete linhas no
mesmo início; ainda assim, o limite real do serviço escolhido continua sendo
validado pelo backend.

O profissional do relatório só será associado quando houver uma correspondência
única por nome normalizado dentro da clínica/unidade e que ofereça o serviço.
Ausência, zero correspondências ou ambiguidade mantêm `professionalId = null` e
geram aviso, sem criação automática de profissional.

### Identidade e idempotência

Será criada uma migration Flyway para duas referências internas, sem colocar o
ID de outro sistema no `Patient.code`:

- `PATIENT_IMPORT_REFERENCE` associa `(clinic_id, source_system,
  external_patient_id)` ao `patient_id` e possui unicidade nessa chave;
- `APPOINTMENT_IMPORT_REFERENCE` associa `(clinic_id, source_system,
  row_key)` ao appointment importado e possui unicidade nessa chave.

`row_key` será um SHA-256 de uma chave lógica estável formada por fonte, unidade,
identificador de paciente (ou nome normalizado quando não houver ID), data
local e hora inicial. O status não participa da chave, para que uma nova versão
da mesma linha seja identificada como o mesmo appointment; a primeira entrega
retorna o registro como reutilizado e não reescreve campos divergentes. O
processamento não usa a chave de idempotência do fluxo manual, evitando colisão
com requests externos.

Quando não houver ID de origem, o serviço procura nome normalizado na unidade.
Uma correspondência única pode ser reutilizada; nenhuma ou múltiplas
correspondências seguem as regras de criação/erro da spec. Dois IDs diferentes
com o mesmo nome podem existir como pacientes importados distintos porque a
referência de origem é a identidade de migração; o cadastro manual mantém sua
regra legada de nome duplicado.

### Persistência parcial e conflitos

O lote será coordenado por um serviço de aplicação que cria/resolve o paciente,
resolve o appointment e grava a referência em uma transação por linha. Falhas
de uma linha não fazem rollback das linhas já confirmadas. A unidade, serviço e
clínica são validados antes do primeiro commit para evitar um lote inteiro com
configuração inválida.

Para status `AGENDADO` e `ATENDENDO`, a importação reutiliza o mesmo validador
de sobreposição e capacidade do domínio de appointments, com lock da clínica
durante a decisão da linha. Status históricos `FINALIZADO`, `CANCELADO` e
`FALTA` não ocupam capacidade ativa, mas continuam sujeitos às referências e
restrições de tenant. O appointment importado recebe autoria do usuário que
executou a operação e o fuso da unidade.

### Fronteira do frontend

A feature ficará em `src/features/imports` e terá um adaptador RTK Query para
`multipart/form-data`. A página consulta sessão, unidades e serviços; começa
com `activeUnitId`, permite escolher outra unidade para `ADMIN`, oferece serviço
opcional e informa antes do envio os defaults de fallback. O resultado é
renderizado como resumo e tabelas compactas de avisos/erros por linha.

O item `Importar pacientes e agendamentos` será adicionado ao menu lateral e a
rota `/imports/patients-appointments` será montada no `AppLayout`. O gate visual
para `ADMIN` melhora a UX, mas a API continua sendo a autoridade. A extensão e
o tamanho do arquivo são validados no navegador apenas como feedback rápido;
arquivo, cabeçalho e todos os vínculos são validados novamente no servidor.

## Risks / Trade-offs

- **Risco: dados ausentes não identificam o serviço.** → Exibir os defaults
  antes do envio e criar somente o serviço padrão explicitado, sem inferir um
  procedimento a partir de texto vazio.
- **Risco: pacientes com mesmo nome sejam mesclados.** → Usar referência de
  origem, tratar ID como string e recusar correspondências ambíguas sem ID.
- **Risco: importação parcial deixe a pessoa sem saber o que faltou.** → Retornar
  contadores, número de linha, código estável e mensagem curta para cada aviso
  ou erro, sem interromper linhas independentes.
- **Risco: conflito de agenda bloqueie histórico útil.** → Aplicar conflito e
  capacidade somente aos estados ativos; permitir datas passadas e estados
  históricos pelo caminho de importação dedicado.
- **Risco: planilha maliciosa ou muito grande consuma recursos.** → Limitar
  tamanho, extensão, linhas processadas e tempo do request; rejeitar arquivo
  inválido antes de persistir e não retornar conteúdo bruto.
- **Trade-off: não há desfazer.** → A primeira entrega é idempotente e não
  exclui dados; remoção/rollback seletivo exigirá change futura com auditoria.

## Migration Plan

1. Adicionar as tabelas de referências de importação e seus índices/foreign
   keys em nova migration, sem alterar dados existentes.
2. Publicar parser, resolução de defaults, serviço por linha, controller e
   testes de integração no backend.
3. Publicar adaptador RTK Query, página, rota, menu e testes no frontend; manter
   os fluxos atuais de pacientes e agenda sem mudança de contrato.
4. Executar testes backend com PostgreSQL descartável, testes frontend, lint,
   build e `openspec validate importar-pacientes-e-agendamentos --strict`.

O rollback de código pode remover a rota e o endpoint sem apagar os registros
importados. As tabelas de referência devem permanecer para não quebrar as
relações de idempotência; qualquer remoção de dados precisa de operação
administrativa específica e aprovação separada.

## Open Questions

Nenhuma decisão necessária foi deixada em aberto. O nome da fonte está fixado
como `ZENFISIO` para o fluxo atual; suporte a outra origem deve criar uma nova
decisão/escopo ou tornar a fonte configurável em change posterior.
