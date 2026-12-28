# 0077. O catálogo guardado no servidor

28 dez 2026 · aceita · muda em parte a [0004](0004-cache-persistente.md), a [0055](0055-abrir-na-hora-e-carregamento.md) e a [0076](0076-fotos-e-discos-recomendados.md)

A primeira visita a um artista ou disco passava muito dos 2 segundos que a pessoa dona do projeto aceita. Medido no QA em 28 dez 2026, no computador dela:

| | Primeira visita |
| --- | --- |
| Faixas de um disco | 6,3 s e 8,1 s |
| Discos de um artista | não vieram em 16 s |
| Capa | 1,1 a 13 s; o mesmo arquivo no endereço direto, 0,5 a 0,9 s |
| Artistas parecidos | 0,7 a 14,9 s |

O MusicBrainz aceita um pedido por segundo e recusa muitos por lotação; o app esperava 3 s para insistir. Cada navegador começava do zero: o que uma pessoa carregou não servia à seguinte.

## Decisão

- **A ordem é navegador, servidor, fonte.** O Supabase da conta guarda uma linha por artista e por disco (um *pacote*) com as respostas que a tela pede, nas mesmas chaves do cache do navegador. Um pedido traz tudo: o disco vem com as edições e as faixas da original; o artista, com a discografia e os parecidos, já com o disco de cada um. Sem resposta em 2,5 s, ou depois de uma falha, o app vai à fonte como antes.
- **O navegador só lê.** Quem grava é a Edge Function `atualizar-catalogo`; assim, ninguém adultera o que os outros veem. O que falta entra numa fila, e a primeira pessoa a abrir um disco raro ainda espera pela fonte.
- **A função usa os módulos do app** (`src/api/pacote.ts`), para que as chaves e a escolha da edição original não se separem. `npm run gerar-funcao` junta tudo no arquivo que vai para o painel, e um teste confere se ele está em dia.
- **A carga inicial** são os cerca de mil artistas do índice da busca e os discos de estúdio deles, até 40 por artista. Um pedido por segundo: perto de um dia, em segundo plano.
- **Validade:** o artista se renova em 5 dias; o disco e a capa, em 25, um pouco antes de vencer no navegador. A cópia do servidor entra no navegador com a idade que tem, e nunca troca uma mais nova.
- **A capa guarda o caminho no archive.org, nunca a imagem.** Se ele falhar, vale o Cover Art Archive.
- **A busca mostra os nomes guardados** abaixo dos locais e acima dos do MusicBrainz, em Artistas e Álbuns.
- **As novas tentativas esperam 1 s, 3 s e 6 s,** e não 3 s, 6 s e 9 s. O limite de um pedido por segundo não muda.
- **O catálogo para de crescer aos 350 MB,** porque o plano gratuito tem 500 MB e as notas das pessoas vêm primeiro. O que alguém pede e não existe na fonte sai em uma semana, e no máximo 5000 pedidos de visitas esperam ao mesmo tempo.

## O que as licenças permitem

- **CC0, livre:** o básico do MusicBrainz, o Wikidata e o ListenBrainz, [inclusive os parecidos](https://blog.metabrainz.org/2024/11/28/pissed-off-by-spotify-enshittifying-more-api-endpoints-we-can-help/).
- **CC BY-NC-SA:** gêneros e tags do MusicBrainz. Com crédito, que a página De onde vêm os dados já dá, e só em uso não comercial. Se a Discoteca vier a cobrar, é preciso negociar com o MetaBrainz ou tirar os campos `genres` e `tags`.
- **Fora do servidor:** as imagens das capas, que têm dono, e os dados do Spotify, que os termos proíbem guardar por tempo indeterminado. Os links do Spotify no pacote vêm do MusicBrainz.

## Medido

Com as respostas gravadas, 0,7 s por resposta do MusicBrainz e 0,6 s do servidor, do endereço aberto até o conteúdo: o artista foi de 4,4 s para 1,3 s, e o disco, de 3,8 s para 1,3 s, sem nenhum pedido ao MusicBrainz e com o mesmo texto na tela. Falta medir no QA com o servidor de verdade.

## Limites

- As faixas mais ouvidas do artista, a crítica, a biografia, os lançamentos por país e a aba Músicas da busca continuam vindo só das fontes.
- Uma correção da comunidade que muda a edição original, ou outra edição escolhida, pede as faixas à fonte.
- Um lançamento novo pode levar até uma semana para entrar na discografia guardada, mais a validade do navegador.

## Descartado

- **O navegador de quem visita grava no servidor:** qualquer pessoa poderia trocar os dados de um disco.
- **A função buscar na hora, para quem espera:** o limite de um pedido por segundo seria de todo mundo junto; no navegador, é de cada pessoa.
- **Importar o banco inteiro do MusicBrainz:** não cabe no plano gratuito.
