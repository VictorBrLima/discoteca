# Configurar a conta no Supabase

Passo a passo para pôr no ar o servidor da Fase 8 ([fase-8.md](fase-8.md), [0037](decisoes/0037-conta-no-supabase.md)). Tudo é gratuito. Faça na ordem; leva uns 20 minutos.

## 1. O projeto

1. Crie uma conta em https://supabase.com (pode ser com o GitHub).
2. **New project:** nome `discoteca`, uma senha forte para o banco (guarde-a; o app não precisa dela) e a região **South America (São Paulo)**.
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

O Supabase só deixa editar o e-mail com um servidor de envio próprio (SMTP). O Gmail serve, sem custo e sem domínio, e sobe o limite para 30 e-mails por hora.

1. Com a verificação em duas etapas ligada na conta Google, crie uma senha de app em https://myaccount.google.com/apppasswords (nome: Discoteca) e copie as 16 letras.
2. Em **Authentication** › **Emails** › **SMTP Settings**, ligue **Enable custom SMTP** e preencha:
   - **Sender email address** e **Username:** o seu endereço do Gmail;
   - **Sender name:** `Discoteca`;
   - **Host:** `smtp.gmail.com`; **Port number:** `465`;
   - **Password:** a senha de app, sem espaços.
3. Em **Templates** › **Magic link or OTP**, ponha o assunto "Seu código da Discoteca" e, em **Source**, troque o corpo por:

```html
<h2>Entrar na Discoteca</h2>
<p><a href="{{ .ConfirmationURL }}">Entrar neste aparelho</a></p>
<p>Ou digite este código no app: <strong>{{ .Token }}</strong></p>
<p>O link e o código valem por uma hora.</p>
```

4. Faça o mesmo em **Confirm sign up**, que é o e-mail que vai no primeiro login.

Sem o SMTP, o e-mail padrão traz só o link: entrar pelo e-mail funciona no navegador, mas não no app instalado do iPhone (ali, use o Google).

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

## Fase 9: a comunidade

Feito uma vez, depois dos passos acima ([fase-9.md](fase-9.md), [0038](decisoes/0038-comunidade.md)).

### 7. As tabelas da comunidade

No **SQL Editor**, rode o conteúdo de [`supabase/comunidade.sql`](../supabase/comunidade.sql). Ele cria os perfis, as publicações, os seguimentos, as curtidas, os bloqueios, as denúncias, os números do site (com o pg_cron de hora em hora) e as tabelas do push, e troca a função de apagar a conta. Se reclamar do `pg_cron`, ligue a extensão em **Database › Extensions** e rode de novo; o script pode rodar mais de uma vez.

### 8. As chaves do push

As chaves VAPID e o segredo da tarefa vêm num arquivo fora do repositório. Nunca os ponha no código.

1. No GitHub, em **Settings › Secrets and variables › Actions › Variables**, crie `VAPID_PUBLICA` com a chave pública. Ela vai no build, como a chave do Supabase.
2. No Supabase, em **Edge Functions › Secrets**, crie `VAPID_PUBLICA`, `VAPID_PRIVADA` e `SEGREDO_DA_TAREFA`.

### 9. A função que avisa

1. Em **Edge Functions › Deploy a new function › Via Editor**, dê o nome `conferir-lancamentos`.
2. Crie dois arquivos com o conteúdo de [`index.ts`](../supabase/functions/conferir-lancamentos/index.ts) e [`logica.ts`](../supabase/functions/conferir-lancamentos/logica.ts), com esses mesmos nomes, e publique.
3. Nos detalhes da função, desligue **Verify JWT** (Enforce JWT verification): quem a chama prova o segredo da tarefa.

### 10. O agendamento

No **SQL Editor**, rode [`supabase/push.sql`](../supabase/push.sql) trocando `COLE_AQUI_O_SEGREDO` pelo mesmo `SEGREDO_DA_TAREFA`. Ele guarda o segredo no Vault e chama a função aos 40 minutos de cada hora. Para conferir: `select * from cron.job_run_details order by start_time desc limit 5;` e `select status_code, content from net._http_response order by created desc limit 5;` (200 com `{"enviados":…}` é o esperado).

## As correções da comunidade

Feito uma vez, depois dos passos da Fase 9 ([correcoes.md](correcoes.md), [0063](decisoes/0063-correcoes-da-comunidade.md)).

1. Na Discoteca, escolha o seu @, se ainda não tem: ele é pedido ao publicar uma resenha ou ao tocar em Sugerir correção.
2. No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/correcoes.sql`](../supabase/correcoes.sql) e clique em **Run**.
3. Numa consulta nova, rode a linha abaixo com o seu @. Ela diz que a Discoteca é sua, no QA e na produção:

```sql
select privado.definir_dono('o_seu_arroba');
```

Rodou `correcoes.sql` antes de 28/12/2026? Rode-o de novo, inteiro, para completar os artistas ([0088](decisoes/0088-completar-o-artista.md)); o que já foi sugerido continua lá.

Rodou `esquema.sql` ou `comunidade.sql` de novo? Rode `correcoes.sql`, `perfil-e-listas.sql` e `conversar.sql` depois, nesta ordem. Para devolver uma publicação tirada do ar, apague a linha dela em `publicacoes_retiradas`, no Table Editor.

## Quem vê cada publicação e os cinco discos

Feito uma vez, depois das correções ([0065](decisoes/0065-perfil-publico-listas-de-discos-e-quem-ve.md)).

1. No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/perfil-e-listas.sql`](../supabase/perfil-e-listas.sql) e clique em **Run**.
2. O painel avisa que a consulta tem uma operação destrutiva: é a troca da view das publicações, que não guarda dados. Confirme.
3. No fim aparece "Pronto: quem vê cada publicação e os cinco discos no perfil".

Vale para o QA e a produção, que dividem o servidor. Nada do que já está publicado muda: continua de todos. Pode rodar de novo.

## Os comentários por disco

Feito uma vez, depois das correções ([0068](decisoes/0068-conversar.md)). Não depende do `perfil-e-listas.sql`.

1. No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/conversar.sql`](../supabase/conversar.sql) e clique em **Run**.
2. O painel avisa que a consulta tem uma operação destrutiva: são a troca da view dos comentários e as funções que apagam o que a própria pessoa escreveu. Confirme.
3. No fim aparece "Pronto: os comentários por disco".

Vale para o QA e a produção, que dividem o servidor; a produção só mostra os comentários quando o app dela for promovido. Pode rodar de novo.

## A busca nas listas dos outros

Feito uma vez, depois do `perfil-e-listas.sql` ([0103](decisoes/0103-busca-com-pagina-de-resultados.md)). Sem este passo, a busca funciona e só não mostra as listas publicadas.

1. No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/busca.sql`](../supabase/busca.sql) e clique em **Run**.
2. No fim aparece "Pronto: a busca acha as listas publicadas".

Vale para o QA e a produção, que dividem o servidor. Não muda nem apaga nada; pode rodar de novo.

## O link das jornadas

Depois do `perfil-e-listas.sql`, do `correcoes.sql` e do `busca.sql` ([0107](decisoes/0107-link-das-jornadas.md) e [0110](decisoes/0110-jornadas-para-todos.md)). Sem este passo, as jornadas funcionam e só não se compartilham. Quem colou a versão de antes do Público geral cola de novo: os links continuam os mesmos.

1. No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/jornadas.sql`](../supabase/jornadas.sql) e clique em **Run**. No fim aparece "Pronto: as jornadas já podem ser compartilhadas".
2. Se o Supabase avisar que o script tem operações destrutivas, confirme: ele só troca as próprias regras.

## O catálogo guardado

Feito uma vez, depois dos passos da Fase 9 ([0077](decisoes/0077-catalogo-no-servidor.md)). Leva uns dez minutos. Faça na ordem: o SQL já começa a chamar a função.

1. Em [Edge Functions](https://supabase.com/dashboard/project/_/functions), clique em **Deploy a new function › Via Editor** e dê o nome `atualizar-catalogo`.
2. Apague o exemplo do `index.ts`, cole todo o conteúdo de [`supabase/functions/atualizar-catalogo/index.ts`](../supabase/functions/atualizar-catalogo/index.ts) e publique.
3. Nos detalhes da função, desligue **Verify JWT** (Enforce JWT verification) e salve. Ela usa o `SEGREDO_DA_TAREFA`, que já está lá.
4. No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/catalogo.sql`](../supabase/catalogo.sql) e clique em **Run**. No fim aparece "Pronto: o catálogo está na fila, com 1007 itens".
5. Uns cinco minutos depois, rode a consulta abaixo. O número de guardados deve crescer a cada vez.

```sql
select (select count(*) from catalogo) as guardados,
  (select count(*) from catalogo_capas) as capas,
  (select count(*) from catalogo_fila) as na_fila,
  (select status_code || ' ' || content from net._http_response
   order by created desc limit 1) as ultima_resposta;
```

A carga inicial leva perto de um dia, sozinha; a fila cresce no começo, porque cada artista traz os discos dele. Vale para o QA e a produção. Os dois arquivos podem ser colados de novo, sem perder nada.

## Se algo der errado

- **"redirect_uri_mismatch" no Google:** o endereço do passo 5.3 não é o que o Supabase mostra.
- **O link do e-mail abre e volta para Entrar:** o endereço não está nas Redirect URLs do passo 3, ou o link foi aberto em outro navegador. Use o código.
- **"Foram muitos e-mails nesta hora":** o e-mail embutido do plano gratuito manda poucos por hora. Espere ou entre com o Google.
- **Depois de uma semana sem uso:** o plano gratuito pausa o projeto. Reative em https://supabase.com/dashboard.
- **A função responde 401:** o segredo do `push.sql` não é o `SEGREDO_DA_TAREFA` das Edge Functions. Rode o `push.sql` de novo com o certo.
- **A função responde 500 com "permission denied for table":** o `comunidade.sql` que rodou é anterior aos direitos da `service_role`. Rode a versão atual de novo.
- **A função responde 500 com "MusicBrainz 503":** o MusicBrainz recusou por excesso; a próxima hora tenta de novo.
- **Nenhum aviso chega:** confira se a notificação está ligada em Configurações › Preferências › App e avisos no aparelho, com a conta dentro, e se a tabela `inscricoes_push` tem uma linha para ele.
