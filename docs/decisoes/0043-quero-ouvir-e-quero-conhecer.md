# 0043. Quero ouvir para discos, Quero conhecer para artistas

Data: 24/12/2026. Muda a fileira da [0026](0026-biblioteca.md) e completa a [0041](0041-cabecalho-do-artista-e-jornada-completa.md).

## Contexto

A 0041 trocou o botão do artista para "Quero conhecer este artista", mas o artista marcado continuava aparecendo no Início em "Quero ouvir", junto com os discos. Quem tocava num nome procurava por ele e achava outro.

## Decisão

- **Duas fileiras no Início:** "Quero ouvir", só com discos, e "Quero conhecer", só com artistas. Uma fileira vazia não aparece.
- **O Perfil usa os mesmos nomes:** "4 discos no Quero ouvir e 3 artistas no Quero conhecer". "Ver na Biblioteca" só aparece com algum disco, porque a Biblioteca não lista artistas.
- **Nada muda nos dados:** a tabela continua `artistasQueroOuvir`, e os backups antigos continuam valendo.

Descartadas: deixar uma fileira só com "Quero ouvir", ou chamar tudo de "Quero conhecer", que não bateria com a situação dos discos na Biblioteca.
