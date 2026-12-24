# 0037 — A conta no Supabase

Data: 2026-12-24 · aceita · completa a [0018](0018-conta-obrigatoria-na-fase-8.md)

## Contexto

A [0018](0018-conta-obrigatoria-na-fase-8.md) tornou a conta obrigatória na Fase 8 e deixou o fornecedor para agora. O dono escolheu:
- o Supabase;
- entrar com o Google e com o link por e-mail;
- o modo automático, com uma pausa para ele criar o projeto e o login.

## Decisão

- **Supabase**, no plano gratuito: Postgres, login pronto e regras de acesso por linha. A biblioteca `@supabase/supabase-js` carrega à parte, na primeira chamada, e o site continua estático no GitHub Pages.
- **Uma tabela genérica, `registros`:**
  - Cada registro do Dexie vira uma linha, com a tabela, a chave, os dados em JSON, a marca de apagado e duas datas: `alterado_em`, do aparelho, e `sincronizado_em`, do servidor.
  - O esquema do navegador continua livre para mudar sem migração no servidor, e a primeira subida é uma cópia, como a 0018 previa.
  - Os agregados da Fase 9 leem os campos do JSON com SQL.
- **Vale o alterado por último**, pela data de cada registro. A gravação fica numa função (`enviar_registros`) que só aceita o mais novo e devolve os recusados como ficaram. Os aparelhos pedem o que é novo por `sincronizado_em`, com um minuto de folga, porque gravações simultâneas podem chegar fora de ordem.
- **O espelho no navegador** (tabela `espelho`, versão 5 do banco):
  - guarda a marca de cada registro, um resumo de 53 bits, e a data da versão conhecida, que dá a data do apagado e nota o registro que mudou sem mudar o `alteradoEm`;
  - a diferença com o banco mostra o que é novo, alterado ou apagado;
  - nenhum caminho de gravação do app precisou mudar, e as marcas de exclusão adiadas na [0010](0010-decisoes-da-revisao-da-fase-1.md) saem daqui.
- **O servidor da conta não passa por `cliente.obter`.** O cliente é para leituras com cache, fila e novas tentativas. A conta grava, renova a sessão e tem as próprias novas tentativas na biblioteca. É o único serviço externo fora de `src/api`.
- **O e-mail traz o link e o código.** No app instalado (sobretudo no iPhone), o link abre no navegador, e não no app; o código resolve. O modelo do e-mail no Supabase inclui o `{{ .Token }}`.
- **Um projeto para Dev, QA e PRD**, com a coluna `ambiente`. O plano gratuito tem dois projetos, e a conta é a mesma pessoa. Apagar a conta no QA apaga só os dados do QA, e a conta continua, para o teste não levar os dados reais. Cada ambiente guarda a própria sessão, porque QA e PRD dividem a origem.
- **A build do QA e a do PRD exigem o endereço e a chave pública.** Elas vêm das variáveis do repositório (`SUPABASE_URL` e `SUPABASE_CHAVE`). A chave é pública por desenho: quem protege os dados são as regras por linha.

## Consequências

- O plano gratuito pausa o projeto depois de uma semana sem uso. O primeiro acesso depois disso demora, ou pede para reativar no painel.
- O e-mail embutido do Supabase manda poucos e-mails por hora. Para mais gente, um SMTP próprio, configurado no painel e sem mudar o código.
- Apagar a conta no PRD não desliga na hora os outros aparelhos: eles mostram a sincronização falhando até a sessão vencer (até uma hora) e voltam à tela de entrar. A cópia local deles só se apaga quando alguém entra ali.
- Entrar com outra conta apaga a cópia da anterior neste navegador, mesmo com mudanças que não subiram (a sessão anterior venceu sem rede). O caminho normal é Sair, que pergunta antes.
- O push com o app fechado continua fora: exige uma função no servidor por pessoa e as chaves de push.

## Descartado

- **Uma tabela por tipo de registro no servidor.** Cada mudança de esquema no Dexie viraria uma migração no Postgres, e a subida inicial, uma tradução.
- **Marcas de exclusão gravadas pelo app a cada exclusão.** Exigiriam mudar todos os caminhos de gravação, e a importação do backup escaparia delas.
- **Projetos separados para o QA e o PRD.** Ocupariam os dois projetos gratuitos e dobrariam a configuração do login.
- **Só o link no e-mail.** Não funciona no app instalado do iPhone.
