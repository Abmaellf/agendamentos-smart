# Autenticação e cadastro visual

## Objetivo do módulo

Oferecer telas públicas de login e intenção de cadastro de clínica com a
identidade visual da Equilíbrio Fisioterapia & Pilates.

## Responsabilidades e funcionalidades existentes

- `AuthLayout`: compõe o painel institucional, marca, benefícios, rodapé e
  cartão responsivo compartilhado entre login e cadastro;
- `SignIn`: coleta login/senha, chama autenticação, notifica resultado e navega
  para a agenda;
- `PlatformSignIn`: autentica `SUPER_ADMIN_GLOBAL` em `/platform/sign-in` e navega
  para a configuração global;
- `SignUp`: apresenta os campos visuais de clínica, e-mail e CPF/CNPJ sem
  persistir o cadastro nesta etapa.

## Dependências internas e externas

- internas: `api/sign-in`, `components/ui` e `globals.css`;
- externas: React Router, React Query, React Hook Form, Zod, Helmet, Sonner, Radix Label e Lucide;
- módulos relacionados: `AuthLayout`, `FirstScreen` e `api/register-user.ts`.

## Pontos de entrada e fluxos de entrada

- `/sign-in` → `POST /auth/login` → cookies HttpOnly → sucesso: `/appointments`; falha: toast;
- `/platform/sign-in` → `POST /auth/platform/login` → cookies HttpOnly → sucesso: `/platform/clinic-settings`; falha: toast;
- `/sign-up` → ação “Efetuar login” → `/sign-in`; o botão “Salvar cadastro” é
  visual e não executa mutation nesta etapa.

## Arquivos críticos

- `../_layout/auth.tsx`: composição pública compartilhada;
- `sign-in.tsx`: fluxo real de autenticação;
- `sign-up.tsx`: fluxo visual de intenção de cadastro.

## Regras próprias do módulo

### Cadastro inicial

- Pessoa física ou jurídica informa nome da clínica/profissional, CPF ou CNPJ, e-mail e senha.
- O cadastro cria a clínica (`tenant`), a unidade padrão e o usuário `ADMIN`.
- A conta não acessa a área interna antes da validação do e-mail.
- CPF suporta somente uma unidade; CNPJ terá múltiplas unidades em etapa futura, criadas pelo usuário master da plataforma.

### Login e senha

- Login deve produzir sessão associada a usuário, papel, `tenantId` e unidade padrão.
- Administrador define a senha inicial dos usuários criados; ela é temporária e deve ser trocada no primeiro acesso.
- O MVP não possui recuperação de senha por e-mail. Somente administrador pode redefinir a senha de outro usuário.
- Perfil básico pode criar apenas outro usuário básico; somente administrador cria ou promove administrador.
- Senha, token e dados pessoais não podem aparecer em URL, log ou resposta de perfil/login; o frontend não persiste segredos de sessão.

## Observações técnicas e débitos

- O schema de login exige somente strings, sem mínimo ou validação de e-mail do Zod.
- O login não imprime token, usuário ou dados pessoais no console.
- O cliente não recebe nem armazena access/refresh token; a sessão depende dos cookies HttpOnly e da camada `lib/session-client`.
- `SignUp` não usa React Hook Form, não chama `registerUser` e não persiste clínica.
- O texto “Acompanhe suas vendas pelo painel do parceiro” é mantido por
  compatibilidade visual com a referência, embora o produto principal seja a
  gestão de agendamentos.
