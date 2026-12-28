# 0105. A abertura do app instalado

28 dez 2026 · aceita · completa a [0069](0069-pagina-inicial-sem-conta.md), a [0070](0070-concluir-depois-do-login-e-textos-da-discoteca.md) e a [0099](0099-aplicativo-instalado.md)

Quem instalava o app e o abria sem conta caía na página inicial do site, que é longa e foi feita para o navegador. A pessoa dona do projeto pediu telas que apresentem o app na primeira vez, escolheu entre três desenhos e aprovou um mockup interativo.

## Decidido

- **A marca se forma primeiro,** como no site: o disco rola, se abre, a bola cai e DISCO·TECA aparece. O azul toma a tela, e a marca vai para o alto, à esquerda. São 3,5 s, e um toque passa.
- **Quatro telas mostram o app** em capturas de verdade: a jornada, a nota, a trilha e o diário. Pular, Criar conta grátis e Entrar ficam sempre à mão.
- **A última é a escolha dos artistas,** com busca. Cada artista tem a jornada dele, mostrada em separado, e todas se salvam de uma vez. Os artistas nunca se misturam numa jornada só, e nada de nota é pedido.
- **Salvar pede a conta** ([0060](0060-catalogo-aberto-sem-conta.md)), e entrar conclui: as jornadas vão inteiras na intenção guardada, sem nada para ler depois. Quem cria a conta antes de escolher cai na escolha; quem já tem registros vai direto ao Início.
- **Pular leva a um Início curto,** com a conta, artistas e trilhas, o topo e a barra de sempre.

## Escolhas do desenho para o app

- **Só no celular, aberto pelo ícone, no Início e sem conta,** uma vez por aparelho. Um link, um atalho do ícone ou o navegador não a mostram. Quem já usa o app com a conta a vê se sair dela.
- **Ocupa o lugar do Layout,** em vez de ficar por cima dele: não há tela escondida atrás para o leitor de telas, e o diálogo de entrar abre por cima.
- **As páginas de depois do cadastro** ([0032](0032-inicio-em-duas-colunas.md)) não aparecem para quem entrou por aqui: contam a mesma coisa.
- **O artista sem os discos fica de fora,** e a tela diz qual.
- **Se a conta demorar mais de 12 s,** o app abre, e as jornadas se salvam por trás assim que ela chega.
- **No QA, `?comoapp`** no endereço faz a aba do celular valer como o app, para rever a abertura sem instalar.

## Limites

- As telas são capturas guardadas em `src/telas/abertura/imagens/`: quando a jornada, o registro, a trilha ou o diário mudarem de cara, é preciso trocá-las.
- As capturas não ficam guardadas para uso sem internet, porque só servem uma vez.
