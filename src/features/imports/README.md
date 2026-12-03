# Feature `imports`

## Objetivo

Oferecer a importação administrativa de pacientes e do histórico de
agendamentos por XLSX. A rota interna é
`/imports/patients-appointments` e usa o `AppLayout` compartilhado.

O navegador envia o arquivo integral para a API. Ele não lê células nem
implementa deduplicação, vínculo de tenant, status, conflitos ou persistência.

## Formato suportado

A origem desta entrega é fixa em `ZENFISIO`. A tela aceita arquivos `.xlsx` de
até 10 MB e informa como cabeçalhos mínimos `Status`, `Data`, `Hora Início` e
`Paciente`. `Hora Fim`, `ID paciente` e `Profissional` são usados pela API
quando compatíveis.

A extensão e o tamanho são validados no cliente apenas para feedback rápido.
Formato OOXML, cabeçalhos e conteúdo são validados novamente no servidor.
Outras origens ou formatos exigem uma change específica.

## Fluxo e contrato HTTP

`PatientAppointmentImportPage` consulta sessão, unidades e serviços pelos
catálogos existentes. Para `ADMIN`, a unidade ativa é selecionada inicialmente,
mas pode ser alterada; o serviço é opcional. O envio usa:

```text
POST /api/imports/patients-appointments
Content-Type: multipart/form-data

file=<XLSX obrigatório>
unitId=<unidade selecionada>
serviceId=<serviço opcional>
sourceSystem=ZENFISIO
```

O adaptador fica em `api/imports.ts`, injeta a mutação no `baseApi` e deixa o
cliente HTTP definir o boundary de `multipart/form-data`. Após sucesso, ele
invalida os catálogos de pacientes, serviços e a lista de agendamentos.

O resumo apresenta somente nome do arquivo, contadores, defaults e problemas
por linha (`row`, `code`, `message`). CPF, contatos, tokens e conteúdo bruto de
células não fazem parte do modelo do frontend.

## Defaults visíveis

Sem serviço informado, a API usa ou cria `Atendimento importado` com:

- duração de 55 minutos;
- preço de R$ 0,00;
- capacidade 10;
- profissional ausente quando não houver correspondência única compatível.

A unidade vem da seleção da tela. A API ainda valida se unidade e serviço
pertencem à clínica autenticada. Linhas incompatíveis podem ser ignoradas sem
desfazer as linhas válidas, e o resultado parcial mantém avisos e erros para
revisão.

## Autorização

A interface não é a fonte de autorização. Ela não mostra o controle de envio
para `BASIC`, mas a API exige autenticação e papel `ADMIN`, resolve a clínica da
sessão e rejeita recursos de outro tenant. Qualquer chamada direta continua
sujeita a essas verificações server-side.

## Estrutura e verificação

```text
imports/
├── api/          # mutação multipart e normalização do resumo
├── model/        # mensagens operacionais para erros da API
├── pages/        # página administrativa e resumo
├── __tests__/    # contrato MSW e testes RTL
└── README.md
```

Os testes cobrem resumo total/parcial, erro de contrato, multipart, perfis
`ADMIN`/`BASIC`, validação local, rota real e navegação lateral.


## Importação da listagem de pacientes CSV

A rota `/imports/patients` recebe a listagem ZENFISIO em CSV UTF-8 com BOM opcional e `;`, até 10 MB. O arquivo precisa conter `Código`, `Nome` e `Data de cadastro`. Somente `ADMIN` vê o formulário; a API valida a autorização novamente.

O envio usa `POST /api/imports/patients` com `file` e `unitId` em multipart. O código externo identifica o paciente dentro da clínica e evita duplicatas em reenvios. Nomes repetidos com códigos diferentes criam pacientes distintos. Colunas adicionais são ignoradas. O resumo informa criados, reutilizados e erros por linha, sem dados pessoais.
