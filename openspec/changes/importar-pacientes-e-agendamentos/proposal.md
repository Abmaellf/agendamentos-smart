# Proposal

## Why

O arquivo fornecido contém 664 registros de agenda distribuídos em 53
identificadores de paciente, mas a aplicação ainda não oferece um fluxo para
trazer essa massa para a clínica autenticada. A importação manual registro a
registro seria lenta e perderia o histórico de atendimentos; uma entrada
administrativa com defaults explícitos permite migrar pacientes e agendamentos
com rastreabilidade e sem confiar em identificadores externos como UUID.

## What Changes

- Criar uma capability de importação administrativa de pacientes e agendamentos
  a partir de arquivos `.xlsx` com uma aba tabular e cabeçalho reconhecível.
- Adicionar uma tela interna para selecionar o arquivo, escolher unidade e
  serviço padrão, revisar os defaults aplicados e acompanhar o resultado da
  importação.
- Expor no backend uma operação autenticada e exclusiva de `ADMIN` para
  processar o arquivo dentro da clínica da sessão, criar ou reutilizar
  pacientes e persistir agendamentos históricos e futuros.
- Mapear status do relatório para o vocabulário vigente da agenda: `Agendado`
  para `AGENDADO`, `Atendido` para `FINALIZADO`, `Cancelado` para `CANCELADO` e
  `Faltou`/`Não atendido` para `FALTA`; status desconhecido será importado como
  `AGENDADO` e retornado como aviso.
- Usar como defaults quando a planilha não fornecer informação compatível:
  unidade ativa/padrão escolhida na tela, serviço `Atendimento importado` com
  55 minutos, preço `0.00`, capacidade `10` e profissional ausente. O serviço
  padrão será criado apenas se não houver um serviço equivalente na clínica.
- Preservar a origem suficiente para que a mesma linha não gere novo paciente
  ou agendamento em uma repetição segura da importação, retornando contadores
  de criados, já existentes, ignorados e erros por linha.
- Manter a validação final no backend para sessão, clínica, unidade, conflitos,
  limites de duração/preço e integridade das relações; a tela não será fonte
  de autorização.

### Fora de escopo

- Importar prontuário, evolução, avaliação, faturamento, convênio, documentos,
  CPF, contatos, sala, observações ou dados financeiros que estejam vazios ou
  não tenham contrato compatível no relatório fornecido.
- Alterar o fluxo de criação manual, a política de transições da agenda ou
  criar exclusão física de pacientes/agendamentos.
- Inferir um profissional a partir de texto quando não houver correspondência
  única; o vínculo permanecerá ausente e será informado no resultado.
- Aceitar `tenantId`, `clinicId`, credenciais ou identificadores de outra
  clínica enviados pelo arquivo ou pelo navegador como autoridade.

## Capabilities

### New Capabilities

- `patient-appointment-import`: leitura, normalização, defaults, idempotência,
  autorização e resultado da importação de pacientes/agendamentos.

### Modified Capabilities

- `application-shell-baseline`: acrescentar a rota interna e a entrada de
  navegação para a tela de importação, sem alterar as rotas públicas.

## Impact

- Frontend: nova feature de importação, contratos RTK Query, rota, navegação,
  testes e README do módulo; a página enviará `multipart/form-data` para a API.
- API irmã: parser `.xlsx`, DTOs de resultado, serviço transacional de
  importação, resolução de defaults, chave de origem/idempotência, controller,
  migration se necessária e testes de integração; a implementação é feita no
  repositório backend correspondente.
- Dados: os registros serão sempre escopados à clínica autenticada e à unidade
  selecionada. O relatório fornecido não contém unidade, serviço ou UUIDs; por
  isso esses valores precisam ser defaults visíveis e confirmáveis.
- Dependências: a API precisará de uma biblioteca de leitura XLSX aprovada no
  backend; o frontend não deve parsear ou duplicar regras de domínio do arquivo.
- Verificações: testes de parser/mapeamento, autorização/isolamento,
  idempotência, conflitos e resultado parcial; testes da tela, lint, build,
  integração backend e `openspec validate importar-pacientes-e-agendamentos --strict`.
