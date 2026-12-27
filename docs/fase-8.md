# Discoteca — Fase 8: Conta e sincronização

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0037](decisoes/0037-conta-no-supabase.md), que completa a [0018](decisoes/0018-conta-obrigatoria-na-fase-8.md). Como configurar o servidor: [conta-no-supabase.md](conta-no-supabase.md).

## Problema

Os dados ficam presos ao navegador em que foram registrados. O celular e o computador não se conversam, e trocar de aparelho exige exportar e importar o backup.

## Solução

- **Conta obrigatória** (desde a [0060](decisoes/0060-catalogo-aberto-sem-conta.md), só para guardar e para as telas pessoais; o catálogo abre sem ela): entrar com o Google ou com o e-mail, que traz um link e um código.
- **Sincronização:** o que está no navegador sobe para a conta sem perda, e cada aparelho recebe o que o outro registrou. O app continua funcionando sem internet e sincroniza quando a conexão volta.
- **Boas-vindas:** três páginas depois do primeiro login, com "Disco por disco" por último.
- **Os dados continuam da pessoa:** exportar o backup e apagar a conta ficam nas Configurações desde o primeiro dia.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F8-1 Entrar | A tela de entrar, o Google, o e-mail com link e código, e a conta obrigatória onde há servidor |
| F8-2 Sincronização | O servidor (`supabase/esquema.sql`), o espelho no navegador, as rodadas e as exclusões |
| F8-3 Conta e boas-vindas | Configurações › Sua conta (sincronização, Sair, Apagar a conta), o nome e a foto no Perfil, e as boas-vindas |

## Histórias de usuário

1. Sem conta, a Discoteca abre na tela de entrar. Entro com o Google num toque.
2. Ou digito o e-mail, recebo um link e um código, e entro pelo link ou pelo código. No app instalado, o código resolve, porque o link abre no navegador.
3. O que eu tinha registrado no navegador antes da conta sobe para ela no primeiro login, e as boas-vindas contam quantos registros subiram.
4. Registro uma escuta no computador e, ao abrir o celular, ela está lá.
5. Apago um item num aparelho e ele some no outro.
6. Sem internet, continuo registrando, e tudo sobe quando a conexão volta.
7. Em Configurações vejo com que conta entrei e quando foi a última sincronização. Posso sincronizar agora, sair deste navegador ou apagar a conta.
8. No Perfil aparecem o meu nome e a minha foto do Google.

## Regras

- **Conta obrigatória:** com o servidor configurado (QA e PRD; no Dev, com o `.env.local`), só o catálogo abre sem login ([0060](decisoes/0060-catalogo-aberto-sem-conta.md)). Sem servidor (os testes e o Dev sem `.env.local`), o app fica só com o navegador, como antes. A build do QA e a do PRD falham sem o endereço e a chave do servidor.
- **Entrar:**
  - Google: sai para o login do Google e volta para a Discoteca.
  - E-mail: o mesmo e-mail traz o link e um código de 6 dígitos; o código aceita espaços.
  - O plano gratuito do Supabase manda poucos e-mails por hora; o limite tem mensagem própria, que sugere o Google.
- **Sincronização:**
  - Cada registro de cada tabela do banco vira uma linha no servidor, com a tabela, a chave e os dados. Fica de fora o que é do aparelho: as mesmas chaves que a importação do backup não troca, mais o estado da sincronização.
  - O navegador guarda um espelho com a marca de cada registro na última vez que subiu ou desceu. O que difere do espelho sobe; o que o espelho tem e o banco não, sobe como apagado.
  - Vale o alterado por último. A data é o `alteradoEm` do registro, quando ele mudou junto; se o registro mudou sem mudar a data (a lista de discos da jornada) ou não a tem, vale a hora da rodada. O servidor recusa o mais velho e devolve a versão dele, que o navegador aplica, e trata uma data no futuro (relógio adiantado) como agora.
  - O apagado leva a data da versão que o aparelho conhecia, mais 1 ms: apagar sem rede perde para uma edição feita depois em outro aparelho.
  - Uma mudança daqui que ainda não subiu nunca é trocada pelo que desce; ela sobe na próxima rodada, e o servidor decide.
  - Quando roda: ao entrar, 2 segundos depois de cada gravação, ao voltar a conexão, ao voltar ao app e a cada 5 minutos com ele aberto. Uma rodada por vez.
  - Primeiro login neste navegador: tudo o que está aqui sobe, e a conta fica com os dois lados. Entrar com outra conta apaga antes os dados da conta anterior neste navegador.
  - Importar um backup troca os dados do navegador, e a próxima rodada leva a troca para a conta.
- **Sair:** antes, uma rodada; depois dela, nenhuma outra grava no navegador. Se ela falhar, a Discoteca pergunta, porque sair apaga a cópia deste navegador e o que não subiu se perde. Sair vale só para este navegador.
- **Apagar a conta:** com confirmação. No PRD, apaga tudo e a conta. No QA (e no Dev), apaga só os dados daquele ambiente, e a conta continua. Se o pedido falhar, a sincronização continua ligada.
- **Ambientes:** Dev, QA e PRD usam o mesmo projeto do Supabase e a mesma conta, com os dados separados pela coluna `ambiente`. Cada ambiente guarda a própria sessão no navegador.
- **Boas-vindas:** depois da primeira rodada da sessão, se a conta ainda não as viu. Abrir já conta como visto (`configuracoes.boasVindas`), e a marca sincroniza: o outro aparelho não as mostra de novo. Se a pessoa criou a conta para fazer algo, a tela conclui o que ela tocou, e as boas-vindas ficam para a próxima visita ([0070](decisoes/0070-concluir-depois-do-login-e-textos-da-discoteca.md)).

## Telas

- **Entrar** (no lugar de uma tela pessoal, com o topo do app; ou num diálogo sobre o catálogo, [0060](decisoes/0060-catalogo-aberto-sem-conta.md)):
  - o título "Entrar", a frase da conta e a regra dos dados com o cadeado;
  - com registros neste navegador, o aviso de que eles sobem ao entrar;
  - um cartão com "Entrar com o Google", "ou com o e-mail", o campo E-mail e "Receber o código";
  - depois do pedido, "Confira o e-mail", o campo Código, "Entrar", "Mandar de novo" e "Usar outro e-mail".
- **Boas-vindas** (`/boas-vindas`): "Boas-vindas, ‹nome›", "Em todo lugar" e "Disco por disco", com "1 de 3", Voltar e Continuar; na última, "Ir para o Início".
- **Configurações › Sua conta**, no alto: a foto (ou as iniciais), o nome e o e-mail; a situação da sincronização; Sincronizar agora, Sair e, em texto na cor de erro, Apagar a conta.
- **Perfil:** a foto e o nome abaixo do título.

## Fora do escopo

- **Notificação push com o app fechado:** exige uma função no servidor que confira os lançamentos de cada pessoa, mais as chaves de push. Fica para quando a comunidade (Fase 9) puser funções no servidor; até lá, valem os avisos da Fase 7.
- **Agregados do site** (contagens, Em alta na Discoteca, ranking): chegam com a comunidade, na Fase 9.
- **Token do ListenBrainz no servidor:** só se o bloqueio das faixas populares virar permanente ([0022](decisoes/0022-faixas-populares-pedem-token.md)).
- **Sincronização em tempo real** (o outro aparelho atualizar na hora, com os dois abertos): a rodada ao voltar ao app e a cada 5 minutos basta para o uso de uma pessoa.

## Decisões de teste

- **Domínio:** a marca estável, o que sobe (novo, alterado, apagado, com a data certa) e a folga do recebimento.
- **Dados:** dois navegadores e um servidor falso com as regras do SQL (`tests/dados/servidorFalso.ts`): a primeira subida, o recebimento, a exclusão, o mais novo vencendo, a mudança não enviada protegida, a troca de conta e a limpeza ao sair.
- **Telas:** com uma conta falsa: a tela de entrar, o Google, o código (errado e certo), o limite de e-mails, as boas-vindas, Sair (com e sem sincronizar), Apagar a conta e o Perfil.
- **Sem e2e da conta:** o e2e roda no Dev sem servidor, como antes. O login de verdade, com o Google e o e-mail, é validado no QA.
