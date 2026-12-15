# Design

## Context

Ver `proposal.md` e o delta de `weekly-appointments`. `AppointmentsPage` conhece o dia, a hora e a unidade de cada célula, mas hoje as células são visuais. `PackageAppointmentDialog` é o modal completo aberto pelo topbar; ele possui estado interno de abertura, aceita `defaultDate`, inicia `time` vazio e não recebe a unidade selecionada na agenda. A agenda e o topbar são componentes irmãos na casca. O contrato de pacote interpreta `startDate` como data mínima, usa os dias efetivos e confirma somente depois da prévia.

## Goals / Non-Goals

**Goals:**

- Abrir o próprio `PackageAppointmentDialog` pela célula, com `startDate`, `time` e unidade inicial derivados do contexto clicado.
- Preservar o formulário e as regras existentes de edição, catálogo, prévia, confirmação e autorização.
- Manter os valores da célula isolados por abertura, sem contaminar o acionamento do topbar ou uma célula posterior.

**Non-Goals:**

- Criar uma apresentação curta, outro formulário ou outro fluxo de contratação.
- Garantir que a primeira sessão calculada ocorra no dia clicado quando os dias efetivos do pacote não incluírem esse dia.
- Alterar a unidade persistida na sessão, a seleção da agenda ou os contratos HTTP.

## Decisions

### Disponibilizar uma ação acessível somente em células elegíveis

Usar os intervalos reais `startMinutes`/`endMinutes` do dia para identificar ocupação da faixa `[hora, hora + 1)`, sem inferir disponibilidade pela área visual de cartões. A célula futura e livre recebe uma ação com nome de dia/hora e ativação por mouse, toque e teclado. O cartão mantém seus detalhes e o `+` da hora corrente mantém sua operação. Uma ação genérica na coluna confundiria espaço livre com cartão ou expansão visual.

### Permitir abertura controlada do componente existente

Estender `PackageAppointmentDialog` para aceitar, além do disparador próprio do topbar, abertura controlada com contexto inicial `{ dateKey, time, unitId }`. `AppointmentsPage` guarda somente a célula selecionada e renderiza esse mesmo componente sem disparador próprio. Ao abrir, o componente aplica os valores iniciais aos campos `Data inicial`, `Horário` e `Unidade`, limpa seleções e prévia da abertura anterior e valida que a unidade consta no catálogo autorizado. O modo usado pelo topbar conserva seu disparador e sua inicialização atual. A alternativa de duplicar o modal criaria dois fluxos com regras divergentes.

### Tratar valores da célula como iniciais, não bloqueados

`ADMIN` pode trocar a unidade no modal; `BASIC` continua com `activeUnitId` fixo. Data inicial, horário, dias efetivos, profissional, paciente e pacote permanecem editáveis conforme o formulário atual. A troca de unidade limpa paciente/pacote/prévia dependentes, mantendo data e hora até que a pessoa as altere. A mudança de data, hora, dias ou profissional invalida a prévia. Não filtrar pacotes pelo dia da célula: a API calcula a primeira sessão a partir da data mínima e dos dias efetivos, e a prévia mostra qualquer deslocamento.

### Proteger contexto e tempo sem duplicar a regra de negócio

Ao abrir pela célula, comparar o instante inicial daquela hora com o relógio no fuso IANA da unidade. Repetir a validação temporal antes da prévia e da confirmação para a combinação de data inicial e horário efetivamente informada, mesmo se o pacote só gerar a primeira sessão em outro dia. Uma mudança de unidade exibida ou identidade da sessão invalida a abertura pendente; uma nova abertura deve carregar os valores da nova célula. A API permanece autoridade para negar sessão passada, conflito e escopo. A alternativa de confiar apenas no estado inicial deixaria possível confirmar depois que a hora passou.

### Preservar a atualização da agenda após confirmação

Usar as mutações existentes de prévia e confirmação, incluindo fingerprint, idempotência e invalidação da lista. Se o `ADMIN` trocar a unidade dentro do modal, a confirmação usa a unidade efetiva do formulário; a agenda permanece na unidade que estava sendo exibida e refaz sua consulta conforme a tag invalidada, sem trocar o seletor da agenda silenciosamente.

## Risks / Trade-offs

- [`defaultDate` atualmente inicializa estado apenas na montagem] → aplicar o contexto ao abrir e limpar o estado entre aberturas, com teste para duas células consecutivas.
- [O `ADMIN` troca a unidade no modal após clicar na agenda] → manter unidade efetiva explícita no formulário e na prévia; não alterar a unidade da agenda sem ação no seletor.
- [O dia clicado não coincide com os dias efetivos] → mostrar a primeira data real na prévia, preservando a semântica existente de data mínima.
- [A API não rejeita uma sessão passada após o preenchimento] → verificar a proteção no ambiente integrado e registrar dependência de backend antes de liberar a entrada.

## Migration Plan

Não há migração nem contrato HTTP novo. Disponibilizar a entrada pela célula depois de validar o fluxo de pacote e a seleção de unidade da agenda. O rollback remove o disparador das células e o modo controlado, mantendo o acionamento do topbar e as contratações já confirmadas.
