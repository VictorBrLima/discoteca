# 0074. As telas do dia a dia: faixas, Explorar, Início, avisos e gênero

27 dez 2026 · aceita (a lista de faixas mudou na [0079](0079-rolagem-propria-das-faixas.md)) · muda em parte a [0032](0032-inicio-em-duas-colunas.md), a [0058](0058-resenha-sem-limite-explorar-e-volta-do-login.md) e a [0067](0067-generos-decadas-neste-dia-e-ritmo.md)

Cinco achados da crítica do QA (F4, F5, F6, F7 e F13). O usuário pediu para corrigir todos e ver no fim, sem escolher cada um.

## Decisão

- **A lista de faixas do Álbum não rola mais por dentro** (F4). No computador, até 16 faixas aparecem todas. Uma edição maior mostra 12 e o botão "Ver as 23 faixas", que também encolhe a lista de volta. A faixa do endereço (`?faixa=`) nunca fica atrás do botão. No celular, continuam todas.
- **Em Explorar, as trilhas vêm logo depois de Novidades e Comunidade** (F5), antes de Neste dia, Gêneros e Décadas. No celular, três trilhas e oito gêneros; o resto fica em "Ver todas as trilhas" e "Ver os 390 gêneros".
- **No Início, com jornada em andamento, o amarelo é só do Ouvir no Spotify** (F6), e Registrar escuta fica em contorno, no celular e no computador. Sem jornada em andamento, Registrar escuta continua amarelo, porque é a ação principal. A regra é dos botões: o selo de avisos novos segue em mostarda.
- **O número de avisos novos aparece em Explorar, na barra** (F7), de qualquer tela, porque a Comunidade fica lá. Em Explorar, a linha da Comunidade repete a contagem com o link direto para os avisos. Conta o que a aba Avisos mostra (curtidas, respostas e comentários retirados), e some quando a pessoa a abre. As Correções continuam avisando no Início.
- **A página do gênero ganha a linha das décadas da trilha** (F13), antes de tudo, com quantos discos há em cada uma. O toque leva ao título da década, que para embaixo do topo fixo, também na trilha.

## Descartado

- **Cortar a última faixa ao meio, mantendo a rolagem interna:** o corte muda com a altura dos títulos, e foi assim que ele deixou de aparecer.
- **O número no ícone do Perfil:** os avisos não moram lá, e o toque não levaria a eles.
- **Mostrar mais oito gêneros a cada toque:** seriam quase cinquenta toques até o último.
