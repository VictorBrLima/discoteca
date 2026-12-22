# 0016 — Dados do artista no índice

16 dez 2026 · aceita

A história 8 pede, nos resultados de artista, a foto (Wikidata P18), o país, o tipo e a desambiguação, para separar homônimos. O índice da F1-4 tinha só o MBID, o nome, o nome sem acentos e a posição. Ao mesmo tempo, o índice de 15 dez precisava ser gerado de novo por causa do novo `normalizar` (ø, æ, ß), e a API do ListenBrainz passou mais de uma semana bloqueada pela verificação antirrobô.

**Decisão:**

- **Os dados entram no índice, gerados pelo script.** País, tipo e desambiguação vêm da busca do MusicBrainz por `arid:`, em lotes de 100. A foto vem do Wikidata, numa consulta SPARQL por lote de 50 (P434 → P18), e é guardada como o nome do arquivo no Commons. A tela monta o endereço da imagem, sem outra chamada. Tipo e país ficam como o MusicBrainz os escreve (`Group`, `GB`), no mesmo formato da busca remota, e a tela os traduz. Campos vazios ficam de fora do arquivo.
- **Uma fonte que falha não para a geração.** Cada lote falha sozinho: os artistas daquele lote saem sem o dado, com um aviso que diz quantos são.
- **O índice pode ser refeito a partir do publicado.** `node scripts/gerar-indice.mjs --a-partir-do-atual` mantém os mesmos artistas e álbuns, nas mesmas posições, refaz o nome sem acentos e consulta os dados dos artistas de novo, sem o ListenBrainz. O ranking só decide quem entra; o resto vem de fontes que não estão bloqueadas.
- **Artistas que só vêm da busca do MusicBrainz** ganham a foto na hora: depois que o MusicBrainz responde, uma consulta SPARQL com os que não têm foto, pela mesma consulta do script (`src/api/wikidata.ts`). Até ela chegar, e se ela falhar, ficam as iniciais, sem aviso. O `query.wikidata.org` aceita o `Api-User-Agent` vindo do navegador ([0014](0014-identificacao-no-navegador.md)).
- **Primeira geração assim:** em 16 dez 2026, a partir do índice de 15 dez. Dos 992 artistas, 937 têm país, 992 têm tipo, 488 têm desambiguação e 972 têm foto. O arquivo passou de 305 KB para 399 KB, acima dos 150 a 300 KB estimados na [0007](0007-busca-em-duas-camadas.md).

**Descartado:**

- **Buscar os dados na hora, só para os resultados visíveis.** Cada tecla dividiria a fila de 1 req/s do MusicBrainz com a própria busca remota, e a desambiguação chegaria por último, justamente quando ela importa.
- **Uma base própria com todos os artistas, álbuns e músicas, atualizada a cada hora.** A base inteira do MusicBrainz não cabe num site estático baixado pelo navegador. Ela exigiria um servidor com banco de dados, contra os princípios do site estático e dos dados no aparelho do usuário. O ranking muda devagar, e o que acabou de sair já chega pela camada do MusicBrainz.

**A rever:** a fonte do ranking, se o ListenBrainz continuar bloqueado na próxima troca. Os candidatos são o Last.fm, com chave só no script, ou o número de Wikipedias de cada item no Wikidata.
