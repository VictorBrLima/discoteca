# O app no Spotify (Fase 10)

O passo a passo para criar o app que conecta a Discoteca ao Spotify. Decisões em [0039](decisoes/0039-spotify-conectado.md).

## 1. Criar o app

1. Entre em https://developer.spotify.com/dashboard com a conta que tem Premium (o modo pessoal exige Premium do dono do app).
2. Clique em **Create app** e preencha:
   - **App name:** Discoteca
   - **App description:** Diário de escuta que leva as favoritas e as listas ao Spotify.
   - **Redirect URIs:** adicione os três, exatamente assim (com a barra no fim):
     - `https://victorbrlima.github.io/discoteca/`
     - `https://victorbrlima.github.io/discoteca/qa/`
     - `http://127.0.0.1:5173/`
   - **Which API/SDKs are you planning to use?** marque **Web API**.
3. Aceite os termos e clique em **Save**.

## 2. O Client ID no build

1. No app criado, abra **Settings** e copie o **Client ID**. Ele é público, como a chave do Supabase.
2. No GitHub, em **Settings › Secrets and variables › Actions › Variables**, crie `SPOTIFY_CLIENT_ID` com ele.
3. Nunca use o **Client secret**: o PKCE não precisa dele, e ele não pode ir para o site.

Para o Dev, ponha `VITE_SPOTIFY_CLIENT_ID=<o Client ID>` no `.env.local`, rode `npm run dev -- --host 127.0.0.1` e abra http://127.0.0.1:5173/.

## 3. Quem pode conectar

No modo pessoal, entram o dono e até cinco contas. Para liberar outra pessoa: no app, **User Management**, informe o nome e o e-mail da conta do Spotify dela e salve.

## Se algo der errado

- **"INVALID_CLIENT: Invalid redirect URI":** o endereço não está nos Redirect URIs do passo 1, ou falta a barra no fim.
- **"O Spotify recusou esta conta":** a conta não está em User Management, ou a assinatura Premium do dono venceu.
- **"A conexão com o Spotify expirou":** passaram seis meses desde a conexão, ou o acesso foi removido em spotify.com/account/apps. Conecte de novo.
- **"Conectar ao Spotify" não aparece:** o build saiu sem `SPOTIFY_CLIENT_ID`. Confira a variável e publique de novo.
