# 0064 — Página do álbum completa: ficha, onde ouvir e link das críticas

25 dez 2026 · aceita · entrega 5 do plano · muda em parte a [0008](0008-hub-roteiro-e-opiniao-primeiro.md)

A página do álbum dizia pouco sobre o disco em si: não havia gravadora, quem produziu nem o gênero. A crítica mostrava a nota sem dizer onde ler, e nos discos brasileiros quase sempre ficava vazia. E quem não usa o Spotify não tinha para onde ir.

## Decisão

- **Ficha.** Em Informações do disco: gêneros e tags do álbum; edição, gravadora e créditos da edição exibida (produção, arranjos, regência, gravação, mixagem, masterização, capa e fotografia), cada nome com link para o artista. Tudo do MusicBrainz, sem pedido a mais: os dados vêm junto do disco e das faixas, que a página já buscava.
- **Tags só as que dizem como o disco soa.** As do MusicBrainz são texto livre e trazem paradas, coleções e grafias do mesmo gênero. Entra só o que está numa lista fixa, que é também a tradução.
- **A comunidade vem primeiro.** Um gênero ou tags aceitos ([0063](0063-correcoes-da-comunidade.md)) valem no lugar dos do MusicBrainz.
- **Informações do disco aparece sempre.** Sem o servidor, sai só a parte das correções.
- **Link das críticas.** O nome da fonte leva à página dela. O link vem do código do disco no Wikidata em AllMusic, Album of the Year, Metacritic e AnyDecentMusic? ou, sem ele, da referência da nota. Um disco com a página e sem a nota, como muitos brasileiros, também ganha o link. As resenhas que o MusicBrainz liga ao álbum entram em Para ler. Nada disso aparece antes da escuta.
- **Outros lugares para ouvir.** Amazon Music, Apple Music, Bandcamp, Deezer, Qobuz, Tidal e YouTube Music, em ordem alfabética, com o link direto do álbum. A regra é a do Spotify: o da edição exibida; na original, o do mesmo disco relançado ou, sem ele, o de outra edição, com o aviso. Nunca uma busca.
- **O Spotify fica separado.** As [regras de design do Spotify](https://developer.spotify.com/documentation/design) dizem que o conteúdo dele não fica ao lado do de serviços parecidos. Por isso ele continua só no botão do cabeçalho, e os outros ficam numa lista no fim da página, por nome e sem logotipo.

## A regra do Spotify mudou

Em [8 de dezembro de 2026](https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers) o modo de desenvolvimento virou o nível Personal (até 5 usuários) e a cota ampliada virou o Business. O Business não pede mais 250 mil usuários por mês: qualquer empresa registrada pode pedir, e passa por uma verificação. Os termos novos valem para os apps que já existem a partir de 7 de janeiro de 2027. O Spotify conectado continua no nível pessoal enquanto não houver empresa.

## Limites aceitos

- A ficha é tão completa quanto o MusicBrainz. Muitas edições não têm os créditos, e quem quiser completar vai de Sugerir correção à página certa de lá.
- Um link pode não abrir em todos os países; a tela diz isso.
- Os pedidos do disco e das faixas mudaram de endereço, e o cache é por endereço: um disco aberto antes desta versão precisa de internet uma vez para voltar a abrir sem ela.
- Uma tag fora da lista não aparece, mesmo que faça sentido. A comunidade pode sugerir qualquer uma.

## Descartado

- **Escolher um streaming preferido** e trocar o botão do cabeçalho. É o passo seguinte, se a lista mostrar que há uso.
- **Buscar os links num serviço que junta streamings.** Seria mais uma fonte, com limite e termos próprios, para o que o MusicBrainz já traz.
