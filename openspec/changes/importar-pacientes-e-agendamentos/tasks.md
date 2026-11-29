# Tasks

## 1. Contrato de importação e persistência no backend

- [x] 1.1 Criar no repositório da API a change OpenSpec `importar-pacientes-e-agendamentos` e registrar o delta do endpoint, defaults, isolamento, status históricos, resultado parcial e idempotência; verificar `openspec validate importar-pacientes-e-agendamentos --strict` antes de alterar o código da API.
- [x] 1.2 Adicionar a dependência de leitura XLSX e a migration Flyway para referências de paciente e de linha de importação, com índices, unicidade e foreign keys por clínica; verificar a aplicação da migration em PostgreSQL descartável sem alterar registros existentes.
- [x] 1.3 Implementar DTOs do request multipart e do resumo sem conteúdo pessoal bruto; verificar serialização, códigos de erro e ausência de CPF, contatos, tokens e células pessoais nos testes de contrato.

## 2. Parser e regras de domínio da importação

- [x] 2.1 Implementar leitura da primeira aba, normalização de cabeçalhos, datas/horários, duração derivada, status e avisos para o formato do arquivo fornecido; verificar testes unitários com cabeçalhos acentuados, células vazias, formato inválido e status desconhecido.
- [x] 2.2 Implementar resolução de unidade, serviço fallback `Atendimento importado`, defaults de 55 minutos/R$ 0,00/capacidade 10 e correspondência única de profissional; verificar testes de unidade para seleção explícita, fallback e ausência/ambiguidade de profissional.
- [x] 2.3 Implementar criação/reuso de pacientes por referência de origem, tratamento de nomes ambíguos e chave lógica de linha; verificar teste de duas pessoas com mesmo nome e IDs distintos, repetição do mesmo arquivo e nenhuma duplicação.
- [x] 2.4 Implementar o serviço por linha com transação independente, status histórico, datas passadas, validação de tenant e conflitos somente para estados ativos; verificar testes de integração para conflito, capacidade, erro de linha e persistência das linhas válidas.

## 3. Endpoint e documentação do backend

- [x] 3.1 Expor `POST /api/imports/patients-appointments` com autorização `ADMIN`, validação de unidade/serviço, limite de arquivo e resposta de resumo; verificar testes MockMvc para sucesso, arquivo inválido, `BASIC`, não autenticado e recurso de outra clínica.
- [x] 3.2 Atualizar README dos pacotes de controller, DTO, serviço e migration com o contrato, defaults, códigos de resultado e limites; verificar que os comandos e exemplos documentados correspondem aos testes executáveis.

## 4. Feature de importação no frontend

- [x] 4.1 Criar tipos e adaptador RTK Query para `multipart/form-data`, normalização do resumo e tratamento de erros da API; verificar teste do adaptador/MSW com resumo total, parcial e erro de contrato.
- [x] 4.2 Criar a tela administrativa com seleção de XLSX, unidade, serviço opcional, defaults visíveis, limite/extensão no cliente, estados de carregamento/erro/sucesso e resumo por contadores, avisos e linhas; verificar testes RTL para `ADMIN`, `BASIC`, validação local e importação parcial.
- [x] 4.3 Registrar a rota `/imports/patients-appointments` no `Router` e a entrada ativa no `AppSidebar`, preservando `AppLayout` e responsividade; verificar teste de navegação, estado ativo e acesso direto sem controle de envio para `BASIC`.
- [x] 4.4 Criar README da feature e atualizar os READMEs de módulo necessários com a origem suportada, defaults e o fato de que a autorização é server-side; verificar revisão documental contra a spec e o contrato implementado.

## 5. Integração e verificação final

- [x] 5.1 Executar testes backend direcionados com PostgreSQL descartável usando um XLSX sintético com o cabeçalho do arquivo fornecido; verificar que o relatório de 664 linhas não é copiado para fixtures versionadas e que o resumo permanece sem dados pessoais.
- [x] 5.2 Executar no frontend os testes da feature, `npm run lint` e `npm run build`; registrar falhas preexistentes separadamente e não marcar a tarefa como concluída sem evidência do resultado.
- [x] 5.3 Executar `openspec validate importar-pacientes-e-agendamentos --strict`, revisar `git diff` e confirmar que todas as tarefas correspondem ao comportamento realmente entregue; registrar qualquer teste externo não executado por dependência de ambiente.

## Workflow follow-up

- Arquivar esta change somente depois de implementar e validar todas as tarefas e sincronizar os deltas com as specs principais.
- Arquivar a change OpenSpec correspondente do backend separadamente, no repositório da API, após seus testes e validação.
