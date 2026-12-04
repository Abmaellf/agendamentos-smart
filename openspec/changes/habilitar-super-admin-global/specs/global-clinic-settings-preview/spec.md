# Spec Delta

## REMOVED Requirements

### Requirement: Apenas o perfil global pode abrir a prévia de configuração

**Reason**: A página deixa de ser uma prévia; a autorização da rota real e da API passa a ser coberta por `platform-global-access`.

**Migration**: Preservar a restrição a `SUPER_ADMIN_GLOBAL` na rota `/platform/clinic-settings` e acrescentar autorização no servidor conforme `platform-global-access`.

### Requirement: A prévia identifica campos sem alterar o limite real

**Reason**: Campos ilustrativos sem persistência são substituídos pelo fluxo real de consulta e alteração previsto em `platform-clinic-settings`.

**Migration**: Substituir os campos mockados da rota existente por dados da API e gravação confirmada pelo servidor, mantendo os requisitos da nova capability.
