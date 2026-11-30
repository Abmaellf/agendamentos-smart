# Proposal

## Why

O acionador de agendamento por pacote já existe, mas o diálogo ainda apresenta
um formulário vertical e pouco orientado para a sequência visual da referência:
selecionar contexto, escolher horário, revisar dias e gerar a prévia. Isso torna
o fluxo mais pesado de ler e reduz a clareza da ação principal.

A agenda também já comunica os estados dos atendimentos, porém a legenda ocupa
uma área alta e desaparece quando a matriz cresce ou é rolada. A mudança deve
transformá-la em uma tarja compacta, legível e afixada na área visível da
agenda, preservando os estados e as descrições atuais.

## What Changes

- Remodelar a entrada e o diálogo de `Agendamento de Pacotes` conforme a
  referência visual, mantendo a ação manual `Agendar` separada e acessível.
- Organizar o formulário de pacote por contexto e dependência: unidade,
  paciente, pacote, data inicial, horário, profissional opcional e dias
  efetivos, com composição responsiva em duas colunas quando houver espaço.
- Apresentar o horário em um controle expandível e claro, com opções de tempo
  selecionáveis somente em horas inteiras entre `07:00` e `20:00`, mantendo o
  valor enviado e as regras do fluxo de agendamento manual.
- Dar destaque à ação `Gerar prévia` como ação primária de largura integral,
  preservando a prévia não reservante, a confirmação posterior e os estados de
  carregamento/erro já definidos pelos contratos de pacote.
- Transformar a legenda inferior da agenda em uma tarja compacta com os quatro
  grupos existentes: `Aguardando atendimento`, `Atendida`, `Cancelado` e
  `Falta`, cada um com descrição textual e cor correspondente.
- Manter a tarja fixa no rodapé visível da área de conteúdo durante a rolagem
  vertical até o horário `20:00`, sem cobrir cartões, régua ou controles; em
  viewport estreita, a apresentação deve continuar legível e utilizável.
- Aplicar recuo interno aos cartões da matriz para preservar as bordas das
  células de hora, inclusive quando o agendamento começar em minuto
  intermediário como `07:10`, sem arredondar o horário real retornado pela API.
- Não criar status novos, não alterar transições de atendimento e não alterar
  endpoints, payloads, rotas, persistência, permissões ou regras de autorização.

## Capabilities

### New Capabilities

- `package-appointment-experience`: define a experiência observável de entrada
  e preenchimento do agendamento por pacote, sem substituir a capability de
  contrato/API que está em andamento.

### Modified Capabilities

- `weekly-appointments`: alterar a apresentação da legenda de estados para uma
  tarja compacta, afixada e responsiva, sem alterar a semântica dos estados.

## Impact

- Frontend: `PackageAppointmentDialog`, `AppTopbar`, `AppLayout`, a suíte de
  integração do fluxo de pacote e a composição da agenda semanal/legenda.
- Contratos HTTP: nenhum contrato novo ou breaking change; as consultas,
  prévia e confirmação continuam usando os adaptadores e payloads existentes.
  A capability visual deve ser implementada somente quando o contrato de
  contratação da change `agendamento-automatico-por-pacotes` estiver disponível
  no ambiente integrado.
- Dados e permissões: nenhum dado persistido novo; unidade, paciente, pacote,
  papel da sessão e validações definitivas continuam sob autoridade da API.
- Verificação: testes de interação e acessibilidade do diálogo, testes de
  responsividade/posicionamento da legenda, lint, build e validação estrita da
  change.
- Fora de escopo: novos estados, alteração de cores semânticas dos cartões,
  criação de calendário operacional, alteração do agendamento manual ou
  implementação dos modos Dia/Lista.
