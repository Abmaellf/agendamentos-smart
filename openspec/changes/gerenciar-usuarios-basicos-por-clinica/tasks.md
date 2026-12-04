# Tasks

## 1. Contrato e dados da feature de usuários

- [ ] 1.1 Criar tipos e consultas/mutações da feature para `GET/POST/PATCH /api/users` e alteração de estado, com invalidação de cache; verificar os contratos e respostas de erro em testes direcionados.
- [ ] 1.2 Integrar a lista de unidades já fornecida pela API e validação de login, senha e seleção única de unidade; verificar formulário válido, inválido e senha opcional na edição em testes da feature.
- [ ] 1.3 Documentar em `src/features/users/README.md` o contrato HTTP, escopo da sessão, cota e papel fixo; conferir os exemplos contra o delta e a API irmã.

## 2. CRUD administrativo

- [ ] 2.1 Criar listagem com filtro, estados vazio/carregando/erro, detalhe e ocupação `activeCount/maxActiveUsers`; verificar em teste de página a conta inicial `1/2`, filtros e nova tentativa após falha.
- [ ] 2.2 Criar modal de cadastro e edição, sem expor senha atual nem permitir alterar papel/clínica; verificar em teste de página criação, edição, limite atingido, login duplicado e conflito de unidade profissional.
- [ ] 2.3 Criar confirmação de ativação/desativação e atualização de lista/cota; verificar em teste de página cancelamento, sucesso e conflito de reativação.
- [ ] 2.4 Registrar a rota `/users` e sua entrada no menu apenas para `ADMIN`, bloqueando consultas administrativas antes de confirmar o perfil; verificar acesso direto `BASIC`, sessão ausente e navegação administrativa em testes de rota/menu.
- [ ] 2.5 Atualizar o README da feature e a documentação de navegação/contratos afetada; verificar que a API é declarada como fonte de autorização e de cota.

## 3. Prévia global mockada

- [ ] 3.1 Criar `/platform/clinic-settings` com campos mockados de clínica e limite, aviso de indisponibilidade e nenhuma mutation; verificar renderização com perfil `SUPER_ADMIN_GLOBAL` e ausência de escrita em teste.
- [ ] 3.2 Restringir rota e menu global ao perfil `SUPER_ADMIN_GLOBAL`, preservando `/configuration`; verificar por teste que `ADMIN` e `BASIC` não abrem nem veem o destino.
- [ ] 3.3 Atualizar documentação da página e da casca para distinguir a prévia global da configuração operacional; verificar que nenhuma instrução descreve os campos mockados como persistidos.

## 4. Verificação integrada

- [ ] 4.1 Executar testes frontend afetados, `npm run lint` e `npm run build`; registrar resultados e eventuais falhas preexistentes com saída do comando.
- [ ] 4.2 Conferir os fluxos de cota, unidade e estado contra os testes e contratos da API irmã, incluindo `409 USER_LIMIT_REACHED`; registrar qualquer dependência externa ainda não verificada.
- [ ] 4.3 Executar `openspec validate gerenciar-usuarios-basicos-por-clinica --strict` e registrar o resultado antes de concluir a change.

## Workflow follow-up

- Arquivar somente após revisão e conclusão validada das changes coordenadas nos dois repositórios.
