# 0109. Quando os dados do aparelho não abrem

28 dez 2026 · aceita · completa a [0036](0036-app-instalavel-e-avisos-locais.md) e a [0037](0037-conta-no-supabase.md)

No app instalado do Android, o Início e o Perfil ficaram só com o topo e a barra. As telas esperavam o banco do navegador (IndexedDB), que não respondia, e nada dizia isso.

## O que se reproduziu

- O app instalado divide o banco com as abas da Discoteca abertas no mesmo navegador. O celular para o processo de uma aba em segundo plano. Se ela estava com o banco aberto numa versão antiga, ou no meio de uma gravação, a outra espera sem fim. Reproduzido no Chromium com o processo da aba parado (`SIGSTOP`); a tela fica igual à das capturas.
- Quando o navegador falha ao abrir o banco, o Dexie não tenta de novo nem avisa a leitura ao vivo. A tela fica vazia do mesmo jeito, até recarregar.

Qual dos dois aconteceu no aparelho não se sabe: não há registro de lá.

## Decidido

- **Escondida, a aba solta os bancos a cada 5 segundos.** A próxima leitura os abre de novo, e o que outra aba grava provoca leituras. O tempo dá para a última gravação subir à conta.
- **Em segundo plano, a sincronização não começa uma rodada** pelo relógio, pela volta da conexão nem pelo que outra aba grava. O que a pessoa gravou antes de sair ainda sobe.
- **O app confere o banco** ao abrir, a cada tela e ao voltar a ele. Se a abertura falhou, tenta de novo sozinho e refaz as leituras da tela.
- **Depois de 3 segundos sem resposta, a tela diz o que houve,** pede para fechar as outras abas e oferece "Tentar de novo". O aviso some sozinho se o banco responder.

## Limites

- Uma aba já parada não solta o banco a pedido de outra: só fechá-la resolve. Vale também para as abas abertas com a versão de antes desta.

- Uma gravação grande, como importar um backup, também pode passar dos 3 segundos e mostrar o aviso, que some quando ela termina.

## Descartado

- **Recarregar sozinho:** com o banco preso, a página recarregaria sem parar.
- **Um aviso em cada tela que lê o banco:** são mais de trinta leituras; no Layout, uma conferência vale para todas.
