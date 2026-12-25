# 0052. Artista, Álbum e Jornada sem repetição

Data: 25/12/2026. Os outros três achados graves da crítica de design (F2, F3 e F4). O usuário escolheu cada opção por imagens. Muda a [0050](0050-modo-da-jornada-em-segunda-coluna.md) e parte da [0024](0024-pagina-do-album.md) e da [0046](0046-cabecalhos-e-termos-do-mockup.md).

## Decisão

- **No celular, só a Visão geral tem a faixa inteira do artista.** Nas outras abas, ela fica curta: a seta de Voltar, a foto de 48px, o nome, um botão de abrir e as abas. O botão estende a faixa e mostra tudo o que a Visão geral tem: as notas, Seguir, Quero conhecer e a jornada. Aberta, ela continua assim ao trocar de aba, até a pessoa fechar ou sair do artista.
- **No Álbum, no celular, a edição e o link do Spotify ficam atrás do botão "···".** Já vêm abertos quando importam: outra edição na tela ou nenhum link. A coluna da jornada não aparece, porque a lista vem logo abaixo.
- **No Álbum, a situação fica só no menu da faixa.** A fileira de quatro botões saiu.
- **A coluna da faixa do Álbum mostra o próximo disco**, com a capa. Na vez deste disco, "Depois deste"; em outro, "Próximo da jornada". O lugar deste disco a lista ao lado já mostra.
- **Um botão amarelo por vez no Álbum:** Ouvir no Spotify; com o disco em Ouvindo, Registrar escuta; depois da escuta, o do próximo disco.
- **A aba Jornada tem uma coluna, na largura toda:** o disco da vez, o modo em uma linha ("Essencial, 9 discos", com Trocar e Parar jornada) e a Linha do tempo.
- **As Primeiras impressões aparecem até o primeiro disco ouvido**, depois da Linha do tempo, e cada faixa leva ao disco dela.

## Limites

- No computador, a faixa do artista não muda.
- O ListenBrainz só diz o nome do disco da faixa: sem um disco com o mesmo nome na discografia, a faixa fica sem link.
