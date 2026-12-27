# 0072. A data certa quando a fonte erra

27 dez 2026 · aceita

The Bends aparecia como 1995 na página inicial e 1994 no resto do app (F14 da crítica do QA). O MusicBrainz tira a data do álbum da edição mais antiga, e a dele é uma promocional de 29 de novembro de 1994. As primeiras edições oficiais são de 1995: a japonesa, de 8 de março, com duas faixas a mais, e a britânica, de 13 de março, com as 12 do disco.

## Decisão

- **A página inicial estava certa; o app é que se corrige.** A ordem de lançamento original é o primeiro princípio do projeto, e uma promocional não é lançamento.
- **Uma lista pequena no código** (`src/dominio/datasCorrigidas.ts`), pelo id do álbum, só com o que foi conferido nas edições oficiais. Vale em toda resposta do MusicBrainz que traz a data do álbum no álbum mais ouvido do artista e nos scripts que geram o índice e o Explorar.
- **Vale a edição britânica.** A data também escolhe a edição original mostrada, e a japonesa abriria com as duas faixas extras e sem o link do Spotify.
- **Os arquivos já gerados foram corrigidos à mão,** com a versão nova, para trocar as cópias guardadas nos navegadores.

## Limites

- Quem já registrou The Bends vê o ano antigo no Diário e na Biblioteca até abrir o disco de novo.
- Outros álbuns podem ter o mesmo problema. Conferir todos pediria as edições de cada um, a 1 pedido por segundo.

## Descartado

- **Trocar o exemplo para 1994:** repetiria o erro.
- **Só corrigir no MusicBrainz:** a data sai de uma edição que existe mesmo, e a regra é deles.
- **A data como campo das correções da comunidade** ([0063](0063-correcoes-da-comunidade.md)): exige mudar o servidor. Cabe se aparecerem mais casos.
