# Configurar a conta no Supabase

Passo a passo para pôr no ar o servidor da Fase 8 ([fase-8.md](fase-8.md), [0037](decisoes/0037-conta-no-supabase.md)). Tudo é gratuito. Faça na ordem; leva uns 20 minutos.

## 1. O projeto

1. Crie uma conta em https://supabase.com (pode ser com o GitHub).
2. **New project:** nome `discoteca`, uma senha forte (Senha: O3h9zTXPzSHJuHDo) para o banco (guarde-a; o app não precisa dela) e a região **South America (São Paulo)**.
3. Espere o projeto ficar pronto.

## 2. O banco

1. No menu do projeto, abra **SQL Editor** › **New query**.
2. Cole todo o conteúdo de [supabase/esquema.sql](../supabase/esquema.sql) e clique em **Run**. Deve aparecer "Success. No rows returned".

## 3. Os endereços de retorno

Em **Authentication** › **URL Configuration**:

- **Site URL:** `https://victorbrlima.github.io/discoteca/`
- **Redirect URLs** (Add URL, um por vez):
  - `https://victorbrlima.github.io/discoteca/`
  - `https://victorbrlima.github.io/discoteca/qa/`
  - `http://localhost:5173/`

## 4. O e-mail com o código

Em **Authentication** › **Emails** › **Magic Link**, troque o corpo do e-mail por:

```html
<h2>Entrar na Discoteca</h2>
<p><a href="{{ .ConfirmationURL }}">Entrar neste aparelho</a></p>
<p>Ou digite este código no app: <strong>{{ .Token }}</strong></p>
<p>O link e o código valem por uma hora.</p>
```

O assunto pode ser "Seu código da Discoteca". Faça o mesmo em **Confirm signup**, que é o e-mail que vai no primeiro login.

## 5. O Google

1. Em https://console.cloud.google.com, crie um projeto (`Discoteca`).
2. **APIs e serviços** › **Tela de consentimento OAuth**: tipo **Externo**, nome "Discoteca", o seu e-mail de suporte e, em domínios autorizados, `supabase.co`. Publique o app (de "Teste" para "Em produção"), senão só os e-mails da lista de teste entram.
3. **Credenciais** › **Criar credenciais** › **ID do cliente OAuth** › **Aplicativo da Web**:
   - **Origens JavaScript autorizadas:** `https://victorbrlima.github.io`
   - **URIs de redirecionamento autorizados:** o endereço que o Supabase mostra em **Authentication** › **Sign In / Providers** › **Google** (algo como `https://<seu-projeto>.supabase.co/auth/v1/callback`).
4. Copie o **ID do cliente** e a **Chave secreta do cliente**.
5. No Supabase, em **Authentication** › **Sign In / Providers** › **Google**: ligue, cole os dois e salve.

## 6. O endereço e a chave para o app

Em **Project Settings** › **API Keys** (ou **Data API**):

- **Project URL:** `https://<seu-projeto>.supabase.co`
- **A chave pública:** a `anon` ou a `publishable` (começa com `sb_publishable_` ou `eyJ`). Nunca a `service_role` nem a `secret`.

Passe os dois para o Claude, que grava como variáveis do repositório no GitHub:

```sh
gh variable set SUPABASE_URL --body "https://<seu-projeto>.supabase.co"
gh variable set SUPABASE_CHAVE --body "<chave pública>"
```

Para usar a conta no Dev, crie `.env.local` na raiz (ele não vai para o Git):

```sh
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_CHAVE=<chave pública>
```

O `npm run e2e` sobe o próprio Dev sem conta, mesmo com o `.env.local`; só não pode haver outro `npm run dev` aberto, porque ele seria reaproveitado.

## Se algo der errado

- **"redirect_uri_mismatch" no Google:** o endereço do passo 5.3 não é o que o Supabase mostra.
- **O link do e-mail abre e volta para Entrar:** o endereço não está nas Redirect URLs do passo 3, ou o link foi aberto em outro navegador. Use o código.
- **"Foram muitos e-mails nesta hora":** o e-mail embutido do plano gratuito manda poucos por hora. Espere ou entre com o Google.
- **Depois de uma semana sem uso:** o plano gratuito pausa o projeto. Reative em https://supabase.com/dashboard.
