# 0053. Ajustes finais da crítica de design

Data: 25/12/2026. Os achados F7 a F27 da crítica de design, que o usuário pediu num PR só. Completa a [0051](0051-proximo-disco-e-discos-ja-conhecidos.md) e a [0052](0052-artista-album-e-jornada-sem-repeticao.md).

## Decisão

- **A jornada aparece uma vez na Visão geral.** O card do disco da vez saiu, porque a faixa logo acima já o mostra. A grade e a Discografia marcam o próximo com o contorno do sulco atual e "Próximo da jornada"; a grade diz também a situação e a nota.
- **O contorno mostarda é só do próximo disco.** "Você está aqui", na jornada lateral, tem contorno neutro.
- **Com jornada, "Quero conhecer" sai da faixa do artista**, a menos que já esteja marcado. Sem nenhuma nota, "Sua média" também não aparece.
- **A jornada completa abre com o Ranking**, e o convite para o próximo modo vem no fim, depois da Linha do tempo.
- **No celular, as telas principais ficam numa barra no pé da janela, com nome**: Início, Biblioteca, Diário, Músicas e Perfil. As Configurações ficam no topo, que some ao rolar para baixo e volta ao rolar para cima.
- **No celular, a lista de faixas aparece inteira**, sem rolagem própria.
- **O diálogo de escuta abre na nota.** O dia é "Hoje", com Trocar. Ao editar, o campo do dia já vem aberto.
- **O tema se escolhe nas Configurações**: do aparelho, claro ou escuro. A escolha é de cada aparelho: não entra no backup nem na sincronização.
- **Revelar a crítica ou o estudo tem Desfazer.**
- **Os gêneros mais comuns aparecem em português**, e as siglas em maiúsculas.
- **Toda média tem uma casa** ("4,0"), e a de Seus números diz de que escutas é.
- **A tecla `/` leva à busca.**
- **Quando o MusicBrainz não responde**, Artista e Álbum mantêm o Voltar e o nome, se a Discoteca já o guardou.

## Limites

- Os gêneros sem nome em português na lista (`src/dominio/generos.ts`) ficam como o MusicBrainz os escreve.
- O atalho `/` não se desliga nas Configurações. Ele não age enquanto se escreve nem com um diálogo aberto, e só leva o foco à busca.
- Desfazer a revelação tranca de novo, mas não apaga da memória o que se leu.
