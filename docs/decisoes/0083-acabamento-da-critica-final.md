# 0083. O acabamento da crítica final

28 dez 2026 · aceita · completa a [0075](0075-trilhas-e-acabamento.md) e a [0082](0082-tres-achados-da-critica-final.md); muda em parte a [0058](0058-resenha-sem-limite-explorar-e-volta-do-login.md)

A crítica final do QA (32/40) deixou seis achados de acabamento. O usuário pediu os seis num PR.

- **Descrições da busca:** a fórmula aprendeu mais origens, gêneros e ofícios, e as frases livres do índice têm a tradução pronta em `src/dominio/descricoesProntas.ts`. Um teste acusa a frase em inglês que um índice refeito trouxer. Ficam como estão os nomes próprios e os gêneros que o Brasil usa em inglês. Artistas de fora do índice, quando a fórmula não lê a frase, continuam com o texto da fonte.
- **Link cortado:** o MusicBrainz responde 400 a um id malformado, e não 404. As duas respostas agora dizem que o disco, ou o artista, não foi encontrado, sem "Tente de novo".
- **Trilha:** o disco da vez aparece inteiro só no alto. Na década dele fica uma linha com o título, "Disco da vez" e o menu, para a ordem e a contagem continuarem certas.
- **Gêneros:** "Latina" e "Clássica", sozinhos, viram "Música latina" e "Música clássica".
- **Topo no celular:** Perfil e Configurações ganham o nome embaixo do ícone. No computador, continuam só com o ícone.
- **Aviso sobre Sua nota:** sem a frase de explicação (0082), o aviso ainda cobria as estrelas ao registrar uma reescuta do alto da página. No celular, a página rola uma vez até Sua nota ficar acima dele.

**Descartado:** tirar o disco da vez da lista da década, porque "0 de 3 ouvidos" ficaria com dois discos embaixo; e pôr o aviso no alto da tela, onde ele cobriria a busca e o título.
