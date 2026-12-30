# Proposal

## Why

Quem consulta ou edita um paciente não consegue ver quais pacotes ele contratou nem acompanhar os atendimentos de cada contratação. A consulta precisa preservar o histórico efetivo, inclusive quando a definição administrativa do pacote mudar.

## What Changes

- Exibir no detalhe e na edição do paciente uma lista somente de leitura das contratações desse paciente, paginada e ordenada pela data de criação da contratação, da mais recente para a mais antiga.
- Permitir abrir, a partir de cada contratação, um modal com todos os atendimentos vinculados e o status atual de cada um.
- Comunicar carregamento, vazio, falha e navegação entre páginas sem perder o paciente selecionado ou o estado da edição.
- Manter fora do escopo a criação, edição, cancelamento, reposição e cobrança de contratações ou atendimentos por essa superfície. A grade principal de pacientes não recebe colunas de pacote.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `legacy-patient-management`: acrescenta o histórico paginado de contratações aos modais de detalhe e edição do paciente e a consulta dos atendimentos vinculados em modal.

## Impact

- Frontend: feature `patients`, consultas remotas, modais, estados de paginação e testes; a rota `/paciente` permanece a mesma.
- API irmã: exige listagem paginada de contratações filtrada por paciente, com ordenação estável por criação, além da consulta de uma contratação com seus atendimentos e status. O detalhamento individual já é previsto pela change ativa `agendamento-automatico-por-pacotes`; o endpoint exato da listagem será definido no design desta change.
- Dados e permissões: nenhuma migration prevista nesta change. A API deve aplicar isolamento de clínica e unidade ao paciente, à contratação e aos atendimentos. A interface não amplia as permissões atuais: `BASIC` consulta o detalhe autorizado; a edição continua restrita a `ADMIN`.
