# Proposal

## Why

O cadastro de pacotes precisa identificar suas condições pela própria descrição,
impedir combinações inválidas de sessões e dias e permitir reutilizar a definição
em outras unidades. A contratação também precisa respeitar a permissão de edição
dos dias definida no pacote.

## What Changes

- Gerar a descrição no formato
  `<TOTAL DE SESSÕES>-<SERVIÇO>-<FREQUÊNCIA SEMANAL>-<DIAS ABREVIADOS>-<CODE DA UNIDADE>`,
  como `10-FISIOTERAPIA-2-SEG E SEX-001` e
  `10-FISIOTERAPIA-5-SEG A SEX-001`, recalculada ao alterar seus componentes.
- Atribuir códigos sequenciais por clínica às unidades existentes e novas,
  começando em `001`, preservando cada código após a atribuição. Essa regra foi
  escolhida pelo solicitante em 18/12/2026 após a constatação de que a API não
  possui código de unidade.
- Substituir os campos livres Nome e
  Descrição por um único campo Descrição automático, somente leitura, também
  usado para identificar o pacote na tabela, filtros, detalhe e contratação.
  Essa unificação foi confirmada pelo solicitante em 17/12/2026. O mapeamento
  compatível dos campos da API fica no design.
- Adicionar o checkbox `Permitir edição dos dias da semana no agendamento`.
  Marcado permite alterar os dias apenas na contratação atual; desmarcado mantém
  os dias do pacote. A política é persistida e aplicada também pela API.
- **BREAKING:** restringir definição e dias efetivos de novas contratações a
  segunda a sexta, com um a cinco dias distintos, inclusive quando a edição
  estiver permitida. Sábado e domingo deixam de ser aceitos.
- **BREAKING:** exigir `total de sessões >= frequência semanal`, com frequência
  igual à quantidade de dias distintos selecionados. A igualdade é válida;
  duas sessões com cinco dias por semana são inválidas.
- Oferecer `Replicar para outras unidades` com checkboxes das unidades
  autorizadas, criando pacotes independentes e recalculando a descrição com o
  código de cada destino. A gravação do conjunto é atômica e repetível sem
  duplicação por reenvio da mesma operação.
- Preservar contratos e sessões já existentes. Pacotes legados incompatíveis
  permanecem consultáveis, mas não elegíveis para novas contratações até existir
  uma definição válida; a imutabilidade de pacotes usados permanece vigente.

## Capabilities

### New Capabilities

Nenhuma. São reutilizadas as capabilities já existentes na base ou nas changes
ativas, sem criar um segundo domínio de pacotes.

### Modified Capabilities

- `service-package-management`: descrição derivada, dias úteis, validação de
  sessões, política de edição, replicação por unidade e compatibilidade histórica.
  A origem ainda está em `gerenciar-pacotes-flexiveis`.
- `package-appointment-contracts`: elegibilidade e dias efetivos condicionados
  pela política do pacote, validação na prévia/confirmação e snapshot da política.
  A origem ainda está em `agendamento-automatico-por-pacotes`.
- `service-package-listing`: identificação pela descrição gerada, filtro textual,
  apresentação da política e seleção das unidades no fluxo de formulário.
- `weekly-appointments`: condicionar a edição dos dias também na entrada pela
  célula, preservando a data mínima, o horário e o profissional opcional. O
  requisito afetado está na change ativa `agendar-pacote-pela-celula-vazia`.

## Impact

- Frontend: feature `src/features/packages/`, catálogo/tipo de unidade em
  `src/@types/appointment.ts`, testes da gestão e contratação e entrada da agenda
  pela célula. A rota `/services/packages` é mantida; sem novas dependências.
- API externa: ampliar respostas de unidade/pacote com código e política,
  derivar a descrição no servidor, validar sessões/dias, suportar gravação
  multunidade e aplicar a política em `/api/package-appointments/preview` e
  `/api/package-appointments/confirm`. Os contratos propostos constam no design;
  não são apresentados como funcionalidades já disponíveis no backend.
- Dados e permissões: booleano por pacote, código sequencial da unidade como texto,
  cópias independentes e auditoria. Gestão e replicação continuam administrativas;
  cada destino e seu serviço são validados pela API no escopo da clínica.
- Documentação: atualizar os READMEs dos módulos afetados na implementação.
  Nesta entrega são produzidos somente artefatos de planejamento.
- Dependências OpenSpec: os deltas que modificam requisitos ainda não promovidos
  pressupõem a promoção de suas changes de origem antes do arquivamento desta.
  Nenhuma change anterior é reescrita ou arquivada por esta proposta. As novas
  regras substituem expressamente a aceitação de fins de semana e a edição
  incondicional dos dias previstas nas changes de origem.
- Fora de escopo: múltiplos serviços no mesmo pacote, calendário operacional,
  feriados, alteração de preços, edição de sessões já contratadas, sincronização
  contínua entre cópias, transferência de pacientes, refatoração da agenda manual,
  execução de migrations, deploy, commit e push.

### Referências e precedência

O texto do pedido de 17/12/2026 orienta as regras. As imagens
`REGRAS-CRIAÇÃO-DE-PACOTE.jpg` e
`REGRAS-TOTAL-DE-SESSÕES-NÃO-PODE-SER-MAIOR-QUE-FREQUENCIA.jpg` são referências
visuais fornecidas pelo solicitante, localizadas em `../images/` a partir da
raiz do repositório. O nome da segunda imagem diz “maior”, mas a anotação e o
pedido dizem “menor”: vale `sessões >= frequência`. A anotação do primeiro
checkbox diz “Bloqueia”; nesta proposta o rótulo segue o pedido textual e
marcado significa **permitir** a edição. O pacote continua associado a um único
serviço, conforme o domínio atual e o seletor mostrado na referência.
