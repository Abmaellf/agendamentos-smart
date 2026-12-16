# Tasks

## 1. Elegibilidade e horário da célula

- [x] 1.1 Identificar célula livre pela ausência de sobreposição real de agendamentos na faixa da hora; verificar em teste unitário faixas livres, início em minuto intermediário, continuação da hora anterior e expansão apenas visual dos cartões.
- [x] 1.2 Bloquear o disparador de célula cujo início não seja futuro no fuso da unidade; verificar em testes dia passado, hora atual já iniciada, hora futura e fusos diferentes.
- [ ] 1.3 Verificar no ambiente integrado que prévia e confirmação rejeitam sessão passada sem persistência parcial; registrar evidência sem dados sensíveis ou dependência de change no backend antes de liberar o fluxo.

## 2. Modal de pacote com contexto inicial

- [x] 2.1 Adaptar `PackageAppointmentDialog` para abertura controlada pela agenda, preenchendo `Data inicial`, `Horário` e `Unidade` ao abrir e limpando o contexto anterior; verificar em teste de componente duas células consecutivas e o acionamento próprio do topbar.
- [x] 2.2 Preservar todos os campos e regras do modal completo, inclusive troca de unidade por `ADMIN`, unidade fixa de `BASIC`, profissional opcional, dias efetivos e prévia; verificar pelos testes existentes e novos cenários de alteração de unidade/data/hora e de pacote cujo primeiro dia efetivo é posterior à data inicial.
- [x] 2.3 Impedir prévia e confirmação quando a data inicial e o horário editados já tiverem ocorrido no fuso da unidade; verificar em teste com avanço do relógio durante o modal, pacote cujo primeiro dia efetivo é posterior e resposta de erro da API.
- [x] 2.4 Atualizar `src/features/packages/README.md` com a entrada pela célula e os valores iniciais editáveis; conferir a descrição com os testes do modal.

## 3. Integração com a agenda

- [x] 3.1 Adicionar ação acessível nas células vazias e futuras da agenda semanal e diária para abrir o mesmo `PackageAppointmentDialog`; verificar em teste de integração mouse, toque/teclado, nome acessível e preservação das ações dos cartões e do `+` da hora corrente.
- [x] 3.2 Passar dia, hora e unidade exibida da célula ao modal, invalidando abertura pendente após troca de unidade ou sessão; verificar em teste de integração `ADMIN` com duas unidades, `BASIC`, consulta atrasada e fechamento/reabertura.
- [x] 3.3 Confirmar que prévia e confirmação enviam os valores efetivos do formulário e que a agenda refaz a consulta após sucesso, inclusive após edição dos valores iniciais; verificar em teste de integração payload, fingerprint, idempotência, falha recuperável e ausência de troca automática da unidade da agenda.
- [x] 3.4 Atualizar `src/features/appointments/README.md` com o disparador da célula, data/hora iniciais e unidade da agenda; conferir a documentação com os cenários de integração.

## 4. Verificação integrada

- [x] 4.1 Executar testes direcionados da agenda, da seleção de unidade e do modal de pacote, `npm run lint`, `npm run build`, `git diff --check` e `openspec validate agendar-pacote-pela-celula-vazia --strict`; registrar resultados e bloqueios reais antes de considerar a implementação concluída.

## Workflow follow-up

- Arquivar a change somente depois da implementação, revisão dos requisitos e validação estrita concluídas.
