# Fitness Challenge Hub

Aplicação web completa para acompanhamento de desafio fitness em grupo.

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Supabase
- Fallback local com dados mock quando variáveis do Supabase não estão configuradas

## Funcionalidades

- Dashboard com cards, ranking semanal/mensal, tabela resumida e gráficos
- Gestão de participantes (criar, editar, ativar/desativar)
- Cadastro e edição de check-ins com filtros
- Detalhe individual do participante com painel diário e histórico
- Admin para:
  - alterar pontos por alimentação completa
  - alterar pontos por treino
  - resetar ranking semanal
  - cadastrar tipos extras de check-in
- Upload opcional de foto com Supabase Storage

## Estrutura de pastas

```txt
src/
  app/
    api/
    admin/
    checkins/
    participants/
  components/
    admin/
    checkins/
    dashboard/
    forms/
    layout/
    participants/
    ui/
  lib/
  types/
schema.sql
supabase/schema.sql
.env.example
```

## Como instalar

```bash
npm install
```

## Rodar localmente

```bash
npm run dev
```

A aplicação sobe em `http://localhost:3000`.

## Configurar Supabase

1. Crie um projeto no Supabase.
2. No Dashboard do projeto, copie:
   - Project URL
   - anon public key
   - (opcional) service role key
3. Crie um arquivo `.env.local` baseado no `.env.example`.

Exemplo:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
NEXT_PUBLIC_SUPABASE_BUCKET=checkins
AUTH_SECRET=sua-chave-secreta-longa
ADMIN_LOGINS=juan
```

## Login por participante

- Login: primeiro nome da pessoa (ex.: `juan`, `arilson`, `joao`)
- Senha padrão: `123456`
- O sistema cria sessão com cookie seguro e exige autenticação para telas e APIs.
- `ADMIN_LOGINS` define quem é admin (lista separada por vírgula).
- Na área de check-ins, membro só pode criar/editar/listar check-ins do próprio perfil.
- Admin pode acessar `/admin`, gerenciar participantes e corrigir check-ins de todos.

## Aplicar schema SQL

1. Abra o SQL Editor no Supabase.
2. Execute o conteúdo de `schema.sql`.

Esse arquivo já inclui:

- criação de tabelas
- constraints de negócio
- triggers de `updated_at`
- bucket `checkins`
- políticas de storage
- seed inicial de participantes:
  - Juan
  - Arilson
  - João
  - Joice
  - Eric
  - Rianna

## Modo fallback (sem Supabase)

Se as variáveis não estiverem configuradas:

- o sistema abre normalmente com dados mock
- CRUD usa store local em memória no servidor
- upload de foto funciona em base64 para demonstração

## Produção (Netlify)

1. Crie um projeto na Netlify e conecte o repositório.
2. Defina as variáveis:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SUPABASE_BUCKET=checkins`
   - `AUTH_SECRET`
   - `ADMIN_LOGINS` (ex.: `juan`)
3. Build command: `npm run build`
4. Publish directory: deixe padrão para Next.js Runtime.
5. Faça o deploy.

## Deploy Contínuo (GitHub + Netlify)

O projeto já inclui workflow em `.github/workflows/netlify-deploy.yml`.

1. Suba este projeto para um repositório no GitHub.
2. No GitHub, em `Settings > Secrets and variables > Actions`, crie:
   - `NETLIFY_AUTH_TOKEN`
   - `NETLIFY_SITE_ID`
3. A cada push em `main`/`master`, o deploy de produção será feito automaticamente.
4. Em pull requests, é gerado deploy preview automático.

Deploy via CLI (opcional):

```bash
npx netlify login
npx netlify sites:create --name fitness-challenge-juan
npx netlify deploy --prod
```

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

