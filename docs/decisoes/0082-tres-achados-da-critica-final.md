# 0082. Uma nota só até a reescuta, atalho por ano e um amarelo na abertura

28 dez 2026 · aceita · muda em parte a [0019](0019-registro-na-f1-7.md) e completa a [0052](0052-artista-album-e-jornada-sem-repeticao.md) e a [0074](0074-telas-do-dia-a-dia.md)

A crítica final do QA (32/40) deixou três achados médios. O usuário pediu os três num PR.

## Uma nota só até a primeira reescuta

"Nota desta escuta" e "Sua nota" eram coisas diferentes desde a primeira escuta, e cada uma precisava de uma frase para se explicar. Quem ouviu o disco uma vez tem uma opinião só.

- **Até a primeira reescuta, as duas são a mesma nota.** O diálogo a chama Sua nota e já a traz preenchida; mudar Sua nota no Álbum, na Discografia ou em Ouvindo agora muda também a da escuta; tirar a nota, em qualquer um dos lugares, tira as duas. O Desfazer volta as duas.
- **O histórico não repete a nota**, e as frases de explicação saem.
- **Com a reescuta, tudo volta a ser como na 0019:** cada escuta guarda a nota do seu dia, e Sua nota segue a mais recente.
- **Registros antigos em que as duas já diferem ficam como estão**, com as duas à vista. Nada é reescrito sem um toque.

Consequência: num disco ouvido uma vez, mudar Sua nota muda também o que o Diário, os Números e a resenha publicada mostram.

**Descartado:** só esconder a segunda nota na tela. Ela continuaria guardada com outro valor, apareceria no Diário, e editar a resenha devolveria Sua nota ao valor antigo.

## Anos na página da década

A linha de atalhos que o gênero e a trilha têm para as décadas aparece na década com os anos. Segue o filtro de gênero, e some quando sobra um ano só.

## Um amarelo na abertura da página inicial

O Criar conta do topo fica em contorno enquanto o Escolher um artista da abertura está à vista, e volta ao amarelo quando ele sai da tela.
