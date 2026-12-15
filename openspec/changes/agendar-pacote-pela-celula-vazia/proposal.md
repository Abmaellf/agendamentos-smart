# Proposal

## Why

A célula da agenda já identifica um dia e uma hora, mas o agendamento por pacote exige que esses valores sejam informados novamente. O clique nessa célula deve abrir o formulário de pacote existente com a data inicial e o horário preenchidos, preservando seu fluxo completo.

## What Changes

- Permitir que a seleção de uma célula de dia/hora vazia e futura, como a destacada em `../images/AGENDAR-PARA-HORÁRIO-E CLINICA-DA-AGENDA.jpg`, abra o mesmo modal de **Agendamento de Pacotes** usado pelo topbar, na agenda semanal e na visualização diária compacta.
- Preencher `Data inicial` com o dia da célula e `Horário` com a hora indicada pela linha. Os dois campos permanecem editáveis e a prévia continua aplicando as regras de dias efetivos do pacote; a primeira sessão pode ocorrer depois da data inicial escolhida.
- Iniciar o campo `Unidade` com a unidade exibida na agenda. `ADMIN` mantém o seletor de unidades autorizadas no modal e na agenda; `BASIC` continua restrito à unidade da sessão.
- Preservar todos os demais campos e ações do modal existente: paciente, pacote, profissional opcional, dias efetivos, prévia e confirmação. A abertura pelo topbar conserva seu comportamento próprio.
- Impedir a entrada pela célula para horas já iniciadas ou passadas no fuso da unidade. Após editar data ou horário no modal, impedir prévia e confirmação quando a combinação informada já tiver passado, com validação definitiva das sessões pela API.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `weekly-appointments`: adicionar a entrada no modal de pacote pela célula vazia, o preenchimento inicial de data, hora e unidade da agenda e as condições de disponibilidade temporal.

## Impact

- Frontend: grade de `/appointments`, `PackageAppointmentDialog`, contexto da unidade exibida e testes de integração da agenda e do modal.
- Contratos HTTP e rotas: reutilizar os catálogos, `POST /api/package-appointments/preview` e `POST /api/package-appointments/confirm`; sem endpoint, rota, dependência ou payload novos. A API permanece responsável por autorização, conflitos e rejeição de sessões passadas.
- Dados e permissões: sem migração ou papel novo. “Clínica” na referência corresponde à unidade da clínica selecionada na agenda; não há alternância de tenant. A seleção de unidade da agenda depende da change `selecionar-unidade-da-agenda-pelo-admin`.
- Fora de escopo: criar outro modal, adicionar campo separado de tipo de atendimento, restringir os pacotes ao dia clicado, fixar data/hora/unidade no formulário, remover profissional ou edição dos dias efetivos e alterar a lógica de recorrência do pacote.
