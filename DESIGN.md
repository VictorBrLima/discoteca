---
name: Discoteca
description: Diário de escuta guiado, disco por disco, na ordem de lançamento.
colors:
  cobalto: "#2f45b5"
  cobalto-fundo: "#24379a"
  cobalto-claro: "#dde2f7"
  mostarda: "#e3b23c"
  mostarda-acesa: "#edc25a"
  vinil: "#16130f"
  vinil-superficie: "#1f1b16"
  vinil-elevado: "#29241d"
  vinil-linha: "#3a342b"
  vinil-contorno: "#756b5b"
  vinil-tinta-suave: "#a89f90"
  papel: "#f2efe8"
  papel-superficie: "#e8e2d5"
  papel-elevado: "#ddd5c4"
  papel-linha: "#c9c0ad"
  papel-contorno: "#857a66"
  papel-tinta-suave: "#5b5244"
  ocre-estrela: "#8a6411"
  ocre-sulco: "#a87708"
  tijolo: "#b8361f"
  erro-escuro: "#d9694c"
  erro-claro: "#a8361f"
  sulco-apagado: "#4f473b"
  sulco-apagado-claro: "#b3a98f"
  faixa-qa: "#1c2142"
  faixa-qa-claro: "#e3e7f8"
typography:
  display:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(3rem, 2rem + 5vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.005em"
  display-compact:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(2.1rem, 1.4rem + 3.5vw, 4.2rem)"
    fontWeight: 800
    lineHeight: 0.88
  intro-opening:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(3.1rem, 1.6rem + 5vw, 5.6rem)"
    fontWeight: 800
    lineHeight: 1.02
  intro-scene:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(2.6rem, 1.4rem + 3.8vw, 5rem)"
    fontWeight: 700
    lineHeight: 1
  intro-section:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(2.2rem, 1.5rem + 2.4vw, 3.6rem)"
    fontWeight: 700
    lineHeight: 1
  logo:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1
  headline:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 1vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.005em"
  numeral:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.3
  small:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.02em"
rounded:
  sm: "4px"
  md: "6px"
  pill: "999px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "56px"
components:
  button-primary:
    backgroundColor: "{colors.mostarda}"
    textColor: "{colors.vinil}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-primary-light:
    backgroundColor: "{colors.vinil}"
    textColor: "{colors.papel}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.papel}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-small:
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-icon:
    rounded: "{rounded.md}"
    size: "40px"
  input:
    backgroundColor: "{colors.vinil-superficie}"
    textColor: "{colors.papel}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  select:
    backgroundColor: "{colors.vinil-superficie}"
    textColor: "{colors.papel}"
    rounded: "{rounded.md}"
    padding: "0 40px 0 14px"
    height: "44px"
  chip:
    textColor: "{colors.vinil-tinta-suave}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "36px"
  chip-selected:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.vinil}"
    rounded: "{rounded.pill}"
  tag:
    textColor: "{colors.papel}"
    rounded: "{rounded.sm}"
    padding: "3px 8px"
  tag-header:
    textColor: "{colors.papel}"
    rounded: "{rounded.sm}"
    padding: "0 8px"
    height: "40px"
  band:
    backgroundColor: "{colors.cobalto}"
    textColor: "{colors.papel}"
  card:
    backgroundColor: "{colors.vinil-superficie}"
    rounded: "{rounded.md}"
    padding: "24px"
---

# Design System: Discoteca

## Overview

**Creative North Star: "O Selo do Vinil"**

Cada tela da Discoteca é tratada como o selo de um disco: uma faixa de papel cobalto, de largura total, onde ficam o título em escala de cartaz e a sua posição na jornada. Em volta, o vinil: fundo fosco escuro (ou papel claro), sem brilho, onde as capas são a principal fonte de cor. O progresso aparece como sulcos de um disco, um anel por álbum do artista.

O sistema é de uso, não de vitrine. A personalidade está concentrada em poucos pontos: os títulos em Big Shoulders, a faixa cobalto, a mostarda que marca o que está ativo e os sulcos. Todo o resto (botões, campos, listas, tabelas) é firme e discreto: cantos de 6px, contorno fino, um botão primário por área. A densidade é média: listas de 48 a 56px por linha, capas em grade, texto do corpo a 16px.

O app protege a opinião do usuário, e o visual cumpre essa regra. O que é dos outros (crítica, prêmios, Na época, Sobre o disco) aparece trancado num bloco tracejado com cadeado e uma frase dizendo quando abre. O sistema recusa o tema escuro de streaming com verde de destaque e a grade genérica de cards de catálogo.

**Key Characteristics:**
- Faixa cobalto de largura total nos cabeçalhos de Artista e Álbum, igual nos dois temas. Com a jornada do artista completa, a faixa do artista e a dos discos dele ficam mostarda, com texto em vinil, secundário em #3d3110, foco em cobalto e os sulcos em vinil (#7a5d12 para os que faltam) ([0041](docs/decisoes/0041-cabecalho-do-artista-e-jornada-completa.md)). A faixa da trilha de gênero começada também fica mostarda quando todos os discos foram ouvidos ([0044](docs/decisoes/0044-faixa-da-trilha-completa.md)).
- Títulos e números em Big Shoulders Display, em caixa alta e escala de cartaz.
- Mostarda só para o que está ativo: disco atual, estrelas, foco e ação principal no tema escuro.
- Progresso como sulcos de vinil; situação como marca impressa.
- Tema claro e escuro com os mesmos nomes de token; o app segue o tema do aparelho até a pessoa escolher claro ou escuro nas Configurações, para aquele aparelho ([0053](docs/decisoes/0053-ajustes-finais-da-critica-de-design.md)).
- Profundidade por camadas de tom, não por sombra.

## Colors

Duas cores de identidade fixas, o cobalto e a mostarda, sobre um neutro quente que muda com o tema: vinil no escuro, papel no claro.

### Primary
- **Cobalto de Selo** (cobalto): a faixa dos cabeçalhos de Artista e Álbum, a aba do card de "Continue sua jornada" e a barra "Público" no comparativo de notas. No tema claro, é também a cor de destaque: foco, aba ativa, links e marcas ativas (6,93:1 sobre o papel). Fica igual nos dois temas; só a barra "Público" clareia no escuro (#7f8fdb), para se ver sobre o vinil elevado.
- **Cobalto Fundo** (cobalto-fundo): o hover sobre o cobalto e o fundo de campos dentro da faixa.
- **Cobalto Claro** (cobalto-claro): texto secundário sobre a faixa (6,17:1) e as abas inativas do cabeçalho do Artista.

### Secondary
- **Mostarda de Rótulo** (mostarda): no escuro, é o destaque do sistema (9,43:1 sobre o vinil): foco, aba ativa, botão primário, coração marcado, sulco atual, ano do disco atual, contorno do disco atual. Sobre o cobalto, só em texto de 24px ou mais, estrelas e foco (4,05:1). No claro, deixa de ser texto: vira preenchimento de estrelas, o botão do Desfazer e o escolhido entre Brasil e Mundo no Em alta, com contorno em ocre de estrela; o ponto do logotipo passa ao ocre de sulco.
- **Mostarda Acesa** (mostarda-acesa): hover do botão primário mostarda.

### Tertiary
- **Ocre de Estrela** (ocre-estrela): contorno das estrelas preenchidas no tema claro (4,68:1), para a mostarda não sumir sobre o papel.
- **Ocre de Sulco** (ocre-sulco): sulco do disco atual e ponto do disco atual na linha do tempo, no tema claro.
- **Tijolo** (tijolo): coração marcado no tema claro (5,10:1).

### Neutral
Tema escuro:
- **Vinil Fosco** (vinil): fundo da página e texto do botão primário.
- **Vinil Superfície** (vinil-superficie): campos, cards, coluna de ficha, menus e diálogos.
- **Vinil Elevado** (vinil-elevado): item selecionado, hover dentro de superfícies, trilho das barras de nota.
- **Linha de Vinil** (vinil-linha): divisórias e bordas de cards.
- **Contorno de Controle** (vinil-contorno): borda de campos, botões secundários e chips (3,54:1, acima de 3:1 para componentes).
- **Tinta Suave** (vinil-tinta-suave): texto secundário (7,08:1).
- **Papel** (papel): tinta principal (16,12:1).

Tema claro:
- **Papel** (papel): fundo da página.
- **Papel Superfície** (papel-superficie), **Papel Elevado** (papel-elevado), **Linha de Papel** (papel-linha): os mesmos papéis das superfícies do escuro.
- **Contorno de Papel** (papel-contorno): bordas de controle e estrelas vazias (3,68:1).
- **Tinta Suave de Papel** (papel-tinta-suave): texto secundário (6,69:1).
- **Vinil** (vinil): tinta principal e botão primário.

Erro: **Erro Escuro** (erro-escuro, 5,36:1) e **Erro Claro** (erro-claro, 5,69:1) só para a faixa de erro e para Excluir escuta.

Sulcos e aviso: **Sulco Apagado** (sulco-apagado, no escuro) e **Sulco Apagado Claro** (sulco-apagado-claro) para os discos que faltam; **Faixa de QA** (faixa-qa, no escuro) e **Faixa de QA Clara** (faixa-qa-claro) para o fundo da faixa e da etiqueta de QA.

### Named Rules
**The Cobalt Band Rule.** O cobalto aparece como faixa inteira de cabeçalho e em poucos pontos de identidade. Nunca vira fundo de seção no corpo da página.

**The Mustard Signal Rule.** A mostarda marca só o que está ativo ou é seu: o disco atual, a sua nota, o foco. Se tudo é mostarda, nada está ativo.

**The Same Names Rule.** Os dois temas usam os mesmos nomes de token (fundo, superfície, linha, contorno, tinta, tinta suave, destaque, primário). Componentes nunca usam hex soltos; trocam de tema só pelos tokens.

## Typography

**Display Font:** Big Shoulders Display (com Arial Narrow)
**Body Font:** Schibsted Grotesk (com system-ui)
**Label/Mono Font:** JetBrains Mono, só para dados

**Character:** um condensado de cartaz de show em caixa alta, para nomes de discos, artistas, seções e números, contra um grotesco firme e legível em tudo que se lê ou se toca. O contraste entre os dois é a voz do sistema.

As fontes entram no app como pacotes locais, não por CDN: o site é estático e precisa funcionar sem rede.

### Hierarchy
- **Display** (800, clamp(3rem, 2rem + 5vw, 6rem), 0,88, caixa alta): título do disco e do artista na faixa cobalto; "Continue sua jornada". Um por tela.
- **Display compacto** (800, clamp(2.1rem, 1.4rem + 3.5vw, 4.2rem), 0,88, caixa alta): o título do Início e o do álbum, ao lado de uma coluna.
- **Headline** (700, clamp(1.75rem, 1.4rem + 1vw, 2.25rem), 1, caixa alta): títulos de seção (Discografia, Quero ouvir, Sobre o disco, Músicas mais populares).
- **Numeral** (700, 48px, 1): o ano do disco e as notas do cabeçalho do Artista. No celular, 36px.
- **Title** (600, 18px, 1,3): títulos de bloco dentro de colunas e diálogos (Ficha, Lançamentos).
- **Body** (400, 16px, 1,5): texto corrido; até 62 a 72 caracteres por linha. A biografia usa 17px e 1,6.
- **Label** (600, 15px, 1,3): rótulos de campo, nomes em listas, abas (16px).
- **Small** (400, 14px): metadados, contagens, notas de rodapé, em tinta suave.
- **Data** (400, 12px, mono, 0,02em): selo, número de catálogo e atalhos de teclado.
- **Página inicial sem conta:** a única tela com uma escala de cartaz própria, porque conta uma história em vez de servir ao uso. Abertura e números da crítica (800, clamp(3.1rem, 1.6rem + 5vw, 5.6rem)), títulos das cenas presas (700, clamp(2.6rem, 1.4rem + 3.8vw, 5rem)) e títulos das seções (700, clamp(2.2rem, 1.5rem + 2.4vw, 3.6rem)); a frase ocupa a largura da janela, até 6rem. Numa janela baixa, os títulos descem para o menor do Display compacto ou do Headline. Os números de apoio (ano, notas, meses da estante) e o botão final têm tamanhos próprios, na letra de cartaz. O texto usa a escala de cima: 18px no texto de apresentação, 16px no corpo, 14px nas notas de rodapé e 12px nos meses.
- **Logotipo** (800, 22px; 18px no celular): é uma marca, e não texto.

### Named Rules
**The Poster Scale Rule.** Big Shoulders só em títulos e números. Nunca em parágrafos, botões, rótulos ou listas.

**The Mono Is Data Rule.** A fonte mono só aparece em dados de catálogo e atalhos de teclado. Não serve de enfeite nem de rótulo de seção.

**The Comma Rule.** Notas usam vírgula decimal (4,5). Números com vírgula não usam algarismos tabulares, que separam a vírgula do número, nem frases em que um número vem seguido de vírgula ("9 discos de estúdio, de 1993 a 2016"): na fonte, o tabular alarga também a vírgula. Algarismos tabulares ficam para colunas de durações, anos e contagens; nas durações, os dois-pontos ficam fora deles, pelo mesmo motivo.

## Layout

- **Contêiner:** largura máxima de 1440px, com margem lateral de clamp(16px, 3,4vw, 48px).
- **Topo:** fixo no alto. No computador fica sempre visível; no celular (até 760px) some ao rolar para baixo e volta ao rolar para cima ([0053](docs/decisoes/0053-ajustes-finais-da-critica-de-design.md)). As telas principais ficam no topo, com nome; no celular, numa barra de 60px no pé da janela, com ícone de 32px (28px no Registrar, que preenche a caixa) e nome de 11px em peso 500. O Perfil e as Configurações ficam num menu que abre pela foto da pessoa, de 36px, no canto do topo ([0100](docs/decisoes/0100-foto-de-perfil-icones-e-avisos.md)). O que fica preso no pé (avisos, a barra de Ouvindo agora) sobe a altura dela (`--barra`). No campo, com teclado, a dica `/`, que leva à busca de qualquer tela. No computador, a busca vive no topo, num campo de até 460px encostado à direita, e o menu de resultados abre embaixo dele, alinhado pela direita, com até 520px; no celular, ela mora na página Buscar ([0093](docs/decisoes/0093-navegacao-no-celular.md)).
- **Cabeçalho em faixa** (Artista e Álbum): Voltar no alto; depois três colunas: capa (300px) ou LP do artista (336px, do topo do nome à base das notas; 320px até 1000px; [0049](docs/decisoes/0049-cabecalho-do-artista-alinhado.md) e [0054](docs/decisoes/0054-lp-e-respiro-do-cabecalho-do-artista.md)), o texto, alinhado com o topo dela pela letra, e a coluna da jornada (260px) separada por um fio vertical: no Artista, "Sua jornada", com os sulcos de 152px em cima do texto ([0046](docs/decisoes/0046-cabecalhos-e-termos-do-mockup.md)); no Álbum, a capa tem 240px até 1180px e, no celular, vai de ponta a ponta, com 87% da largura de altura, e some na cor da faixa, com Voltar e "···" por cima e o texto no centro ([0086](docs/decisoes/0086-escutar-em-qualquer-streaming.md)); a da Apple fica inteira; a coluna é o próximo disco, com a capa de 120px ([0052](docs/decisoes/0052-artista-album-e-jornada-sem-repeticao.md)). No Álbum, o ♥, "Marcar situação", o botão de listas de discos e Compartilhar ([0062](docs/decisoes/0062-imagem-para-compartilhar.md)) ficam na linha do Voltar; no celular, embaixo do título. Um título com mais de 24 letras usa `tipo-display-compacto`. Até 1180px, a capa tem 240px e o LP, 200px, e a coluna da jornada desce para baixo do texto, em linha. Sem jornada, a coluna não existe. No Álbum, a coluna não tem botão: o Escutar fica ao lado do seletor de edição; no celular, embaixo, na largura toda. No celular, o Artista não tem o LP (ver Artista, abaixo). No Álbum, também no celular, a edição e o link ficam atrás do botão "···", e a coluna da jornada some. Uma linha de texto com " · " quebra entre as partes, e o ponto nunca sobra no fim dela.
- **Álbum:** abaixo da faixa, a jornada lateral (280px, fixa abaixo do topo e com rolagem própria) e o conteúdo: Sua escuta e Faixas lado a lado (Faixas com 400px), com Suas escutas embaixo de Sua escuta. Até 1180px, uma coluna só: Sua escuta, Faixas e Suas escutas, porque o ♥ é de todo dia e o histórico, de consulta. Cada faixa tem o número, o título, a duração, o ♥ e um "···" (44px cada) com Nota e anotação ([0047](docs/decisoes/0047-nota-e-anotacao-da-faixa.md)) e Pôr numa lista, em toda largura ([0097](docs/decisoes/0097-acabamento-do-celular.md) e [0102](docs/decisoes/0102-o-mesmo-menu-da-faixa-em-toda-largura.md)); a nota e a marca da lista ficam ao lado da duração, e o começo da anotação, numa linha embaixo; até 480px, a duração desce para baixo do título; a do endereço (`?faixa=`) fica com fundo de superfície e contorno na cor do sulco atual, e abre à vista. Com mais de um disco, "Disco 1" e "Disco 2" ficam presos no alto da lista enquanto ela rola. No celular, a lista aparece inteira; no computador, até 12 faixas também, e uma maior tem rolagem própria: em duas colunas, acompanha a altura de Sua escuta e Suas escutas, com no mínimo dez faixas e meia à vista; em uma, mostra dez e meia ([0079](docs/decisoes/0079-rolagem-propria-das-faixas.md)). Sua escuta divide o lugar com a aba Crítica, que leva um cadeado até a escuta: "Você × crítica" em barras de 0 a 5 (Você na cor das estrelas, Média da crítica em tinta, com quantas fontes, e Público em cobalto, com quantos votos), as fontes com a nota na escala de cada uma e os prêmios e indicações, em linhas finas. O nome da fonte leva à crítica quando há link; as resenhas sem nota ficam numa lista à parte, Para ler. No fim, de onde vêm os dados. Com jornada, a primeira escuta mostra o próximo disco no alto do registro: um card com contorno de 2px na cor do sulco atual, a capa de 96px, "Agora vem Kid A" em Headline, Escutar, "Abrir disco" e "Ver a crítica"; sem jornada, abre a aba ([0051](docs/decisoes/0051-proximo-disco-e-discos-ja-conhecidos.md)). “Na época” fecha a aba: o contexto, e em linhas o lançamento, a formação e o que mudou desde o disco anterior. Com a crítica liberada, Sobre o disco vem no fim da página, em até três colunas de no máximo 8 linhas (Gravação, Recepção e Legado), e leva ao estudo completo, que usa o mesmo desenho do artigo da Biografia. Depois dele, sempre, Informações do disco ([0064](docs/decisoes/0064-pagina-do-album-completa.md)): a Ficha (linhas finas com o rótulo de 104px, como a do Artista) e, ao lado, Outros lugares para ouvir, uma linha por serviço, só com o nome; até 1000px, uma embaixo da outra. A jornada lateral só existe com jornada; num disco fora do modo, fica sem destaque; num disco de vários artistas, é a de quem o tem na jornada ([0056](docs/decisoes/0056-jornada-em-disco-de-varios-artistas.md)). Um botão amarelo por vez: Escutar antes de ouvir, Registrar escuta em Ouvindo e, depois da escuta, o do próximo disco. Até 1000px, a jornada vira uma fileira horizontal acima do conteúdo.
- **Diário:** chips de ano, como na Biblioteca; as escutas por mês, com o dia em numeral de 36px, a pelo menos 12px da capa de 64px (48px até 480px), o disco, as estrelas e até três linhas da resenha, e Editar à direita. Suas notas ficam ao lado (300px): dez colunas na cor das estrelas, de 0,5 a 5, com a contagem em cima; até 1000px, vêm antes da lista. Os discos já conhecidos, sem data, ficam de fora, e uma linha em tinta suave diz quantos são, com o link para a Biblioteca.
- **Lembrete de backup:** no alto do Início, uma faixa de superfície com uma frase, Exportar agora (secundário) e Depois (só texto).
- **Ouvindo agora:** sem faixa cobalto. A capa (até 360px), o título em Headline, o artista e Escutar e Sua nota (estrelas de 36px) à esquerda. No computador, a tela cabe na janela e só a lista de faixas rola, à direita; numa janela mais baixa, a capa encolhe até 120px. Até 760px de largura ou 600px de altura, a página rola inteira ([0048](docs/decisoes/0048-ouvindo-agora-em-tela-fixa.md)). As linhas têm 64px, com o título a 20px, o ♥ e o mesmo "···" do Álbum; ao lado da duração, a nota com a estrela, o lápis quando há anotação e a marca da lista. Nota e anotação abre a janela da faixa ([0047](docs/decisoes/0047-nota-e-anotacao-da-faixa.md)): 304px ao lado da lista, sem escurecer o fundo; até 760px, presa no pé da tela, com o fundo escurecido. "Registrar escuta" fica preso no pé da tela, embaixo das faixas, com "Ver a crítica" ao lado depois da escuta. No celular ([0095](docs/decisoes/0095-telas-no-celular.md)), a capa vai de ponta a ponta com 53% da largura de altura e some no fundo, com Voltar por cima em cobalto; embaixo, o título e o artista ao lado de Escutar, em contorno e sem o nome do serviço; o primário é Registrar escuta, e o Registrar da barra fica em tinta suave só nesta tela ([0097](docs/decisoes/0097-acabamento-do-celular.md)).
- **Artista:** abre sempre na Visão geral. Na faixa, embaixo do país e do tipo, o resumo dos discos de estúdio ("9 discos de estúdio, de 1993 a 2016"); abaixo dele, o bloco "Sua média" (a média de Sua nota nos discos do artista, sempre com uma casa: "4,0"), que com disco ouvido e avaliado vira três barras de 0 a 5: Você na cor do sulco atual, Crítica em tinta e Público na cor do sulco apagado, cada uma com a nota e de quantos discos veio; ao lado, uma coluna com Seguir ("Seguindo", quando marcado) em cima e "Quero conhecer" embaixo (em linha até 880px, com as três barras), que põe o artista na fileira Quero conhecer do Início. Os dois ficam cheios quando marcados. Sem nenhuma nota, "Sua média" não aparece; com jornada, "Quero conhecer" só fica se já estava marcado ([0053](docs/decisoes/0053-ajustes-finais-da-critica-de-design.md)). No celular ([0095](docs/decisoes/0095-telas-no-celular.md)), a foto vai de ponta a ponta, com 228px e o rosto no meio, e some na cor da faixa, com Voltar e "···" (40px) por cima; o nome e os resumos ficam no centro, seguidos de Seguir, Quero conhecer e "Sua média 4,0", um botão que abre as três barras embaixo; a jornada é uma linha sobre um filete, com o disco da vez, o progresso e Escutar. Sem foto, o LP de 160px com as iniciais no mesmo lugar. Nas outras abas, só Voltar (a seta), o nome em display compacto e "···".
  - **Visão geral:** o conteúdo à esquerda e a ficha à direita (300px). Os discos de estúdio em grade, com o número na carreira e o ano embaixo do título ("4 · 2000") e, embaixo, a situação com a nota; o próximo da jornada tem o contorno de 2px na cor do sulco atual e "Próximo da jornada". Na ficha, os links em dois grupos: Ouvir (Spotify, Bandcamp, SoundCloud) e Redes (site oficial e redes sociais).
  - **Discografia:** tabela com Nº, disco (capa, tipo e o ♥ do álbum encostado à direita), ano, Situação e Sua nota, com largura máxima de 64rem. O próximo da jornada tem o contorno na capa e o texto embaixo do título. O título do disco tem sublinhado em tinta suave, que só passa à cor de destaque com o mouse em cima: a mostarda fica para o ♥ e as notas. A Situação é o menu da situação; Sua nota mostra as estrelas de leitura num botão que abre um painel com as estrelas de 36px, que salva no toque e, havendo nota, o botão "Tirar nota". Num disco Ouvido, o menu explica que Ouvido vem das escutas. Menu e painel abrem em posição fixa, para não serem cortados pela tabela. Até 760px, cada linha vira duas: o disco (capa, título e ♥) em cima; o ano embaixo da capa, a situação e Sua nota ao lado, sem rolagem horizontal. Até 480px, sai a coluna Nº. A situação, Sua nota e o ♥ têm 44px de área de toque, maior que o desenho. No celular, os filtros de tipo ficam numa linha só, que rola para o lado.
  - **Sua jornada, no cabeçalho:** em todas as abas (no celular, só na Visão geral), os sulcos (152px; 56px até 1180px), o disco da vez, "Disco 3 de 9 · 2 ouvidos" e Escutar. Até 1180px, o Escutar fica à direita dele; na coluna de 260px, vai sem o ícone. "Sem link" e "não deu para buscar" ocupam a linha toda. Na aba Jornada, a coluna não tem o botão, que já está no card do disco da vez. Completa, a coluna diz "Jornada completa" e também não tem botão.
  - **Jornada na Visão geral:** sem jornada, "Comece a jornada" com a escolha do modo; com jornada, nada, porque a faixa já mostra o disco da vez ([0053](docs/decisoes/0053-ajustes-finais-da-critica-de-design.md)).
  - **Aba Jornada:** o disco da vez num card com contorno de 2px na cor do sulco atual e capa de 240px, com Escutar, "Registrar escuta" e "Abrir disco"; embaixo dele, o modo em uma linha ("Essencial, 9 discos", "Trocar", que abre os três modos ali mesmo, e "Parar jornada"), com Desfazer; a Linha do tempo, na largura toda; e, até o primeiro disco ouvido, as Primeiras impressões (cinco faixas numeradas, cada uma com o link do disco, e o álbum mais ouvido, com a capa), que também aparecem sem jornada e somem quando não há dados ([0052](docs/decisoes/0052-artista-album-e-jornada-sem-repeticao.md)). "Já conheço alguns" (secundário ao lado de "Começar jornada", e no título da Linha do tempo) abre a lista dos discos não ouvidos, com caixa, capa de 48px e, no marcado, as estrelas ([0051](docs/decisoes/0051-proximo-disco-e-discos-ja-conhecidos.md)). Sem jornada, uma coluna só, com até 64rem. No celular ([0095](docs/decisoes/0095-telas-no-celular.md)), sem o card: a capa (60% da largura, no máximo 28% da altura) com o contorno de 2px na cor do sulco atual, entre a do disco anterior e a do próximo, menores, a 55% e cortadas pelas bordas; embaixo, os nomes dos dois com as setas (e Sua nota no anterior), o título em cartaz de 44px no centro, Escutar na largura toda e, lado a lado, Registrar escuta e Abrir disco.
  - **Carreira** (Fase 4, [fase-4.md](docs/fase-4.md)): até 64rem, três seções com título em Headline. Prêmios da carreira: linhas entre filetes com o prêmio (e "Por OK Computer" em tinta suave embaixo) à esquerda e "Ganhou · 1997" ou "Indicado · 1997" à direita; dez de início e "Ver todos os N" (secundário); os de discos ainda não ouvidos viram uma linha trancada no alto, com contorno tracejado, cadeado e a contagem. Participações: a fila de chips de tipo da Discografia e linhas com o ano, a capa de 44px, o título (link) e o crédito completo embaixo; até 480px, o ano desce para a linha do crédito. Estudo do artista: o Bloco trancado até completar a jornada, com "Ir para a Jornada" e "Revelar o estudo"; aberto, Fases da carreira, Influências, Momentos de virada (as notas do usuário, com o link do disco) e Legado, com 68 caracteres por linha, e o link para a Biografia. Com cinco abas, a lista de abas rola na horizontal abaixo de 480px, sem barra, com a aberta à vista.
  - **Você completou** (F4-3): na aba Jornada, antes da Linha do tempo, "Você completou Radiohead" em Headline e três partes com título em Title. Ranking da discografia: linhas numeradas com a capa de 44px, o título, Sua nota e ↑/↓ de 44px (na ponta, apagados e sem efeito, para o foco não se perder); "Restaurar pelas notas" (secundário) só com ordem própria. Melhores de: a frase com quantas faixas e o botão secundário "Criar a lista", que vira "Abrir a lista" (secundário); sem favoritas, o botão fica apagado e a frase diz como marcar. Ramificações: cartões de contorno fino em grade (mínimo de 14rem) com o nome e a ligação ("Integrante", "Grupo de Thom Yorke"). No fim da aba, depois da Linha do tempo e de um filete, "A jornada pode continuar" em Headline, com o botão primário do próximo modo, se houver disco a mais.
  - **Biografia:** o texto com 60 caracteres por linha e o índice "Nesta página" (220px) fixo à direita, que leva o foco ao subtítulo da seção; até 1000px, o índice fica acima do texto, em linha. No fim do artigo, o crédito da Wikipedia e "Voltar ao topo", que leva o foco à aba Biografia.
- **Início:** "Continue sua jornada" no alto da coluna principal, alinhado com a coluna de novidades, com o título em 70% do display (`tipo-display-compacto`, como "Sua discoteca" e "Jornadas completas"); a jornada mexida por último primeiro, num carrossel horizontal com todas: dois cards e meio à vista (abaixo de 36rem de coluna, um card e um pedaço do próximo), para o terceiro, pela metade, mostrar que há mais. Os cards têm todos a mesma altura, com o nome do disco em até duas linhas e o botão no pé ([0108](docs/decisoes/0108-nomes-em-duas-linhas.md)). Uma seta redonda de 44px (superfície elevada, contorno) fica sobre a borda direita, na altura do meio da capa, e passa um card; quando há passagem, outra aparece à esquerda. As setas somem quando não há para onde passar, a barra de rolagem fica escondida e o carrossel encaixa em cada card. Capa de 96px e respiro de 16px no card. Com uma jornada só, o card ocupa a largura toda, com a capa de 160px. Cada card tem só o essencial: a aba cobalto com o nome do artista (link para o Artista), a capa e o título (links para o disco), o ano com a posição ("1972 · Disco 5 de 12") e um único botão, Escutar. Sulcos e contagem de ouvidos ficam no Artista e no Álbum. Depois dos cards vêm duas fileiras, cada uma com o nome do botão que marca o item ([0043](docs/decisoes/0043-quero-ouvir-e-quero-conhecer.md)): "Quero ouvir", com os discos (capa, nome e "Artista · ano"), e "Quero conhecer", com os artistas (um círculo com a foto ou, sem ela, as iniciais, o nome e "Artista"; [0076](docs/decisoes/0076-fotos-e-discos-recomendados.md)); em cada uma, o mexido por último primeiro. Uma fileira vazia não aparece. Elas usam o mesmo carrossel das jornadas, com todos os itens: cinco e meio à vista, contados pela largura da coluna (três e meio abaixo de 48rem, dois e meio abaixo de 26rem), com as setas na altura do meio das capas. Sem jornada, elas ficam antes dos passos do ritual; só com completas, depois delas. As jornadas completas vêm abaixo das fileiras, em "Jornadas completas": uma lista com linhas finas (três colunas, duas até 1180px, uma até 760px), com os sulcos de 48px, o artista (link para a aba Jornada) e "Essencial · 9 de 9 ouvidos". Sem nenhuma em andamento, elas são a tela: o título, o botão "Buscar um artista" e a lista. Sem dados (antes da busca e das jornadas), o Início mostra "Disco por disco", a pergunta "Qual artista você quer conhecer melhor?" com o botão secundário "Buscar um artista" (que só leva o foco ao campo do topo: a busca continua uma só), seis artistas em botões de contorno ([0058](docs/decisoes/0058-resenha-sem-limite-explorar-e-volta-do-login.md)), a regra da opinião primeiro com o cadeado, o disco de sulcos vazio e o ritual em três passos. No computador, o disco (260px) fica à esquerda do texto e junto dele, num bloco só; no celular, menor, acima do título. Ao lado da coluna principal, a coluna de novidades (320px), que acompanha a rolagem até o fim e para ali (F1-16, [0032](docs/decisoes/0032-inicio-em-duas-colunas.md)). Na principal: Quero ouvir; "Suas últimas resenhas", três linhas com capa de 72px, disco, artista, estrelas, data e a resenha em até quatro linhas, e o link "Ver o Diário" ao lado do título; "Recomendados para você", no mesmo carrossel das jornadas (dois e meio à vista; um e meio abaixo de 36rem de coluna), com "Porque você ouviu …" e, sem disco, a foto do artista; e as jornadas completas. Na coluna, sem botão de registrar, que fica só no topo ([0096](docs/decisoes/0096-computador-como-o-celular.md)): "Neste dia", só quando há, com até três discos ouvidos na data em outros anos; "Em alta", com a troca Brasil e Mundo na linha do título, o escolhido em mostarda com texto em vinil nos dois temas, dez discos numerados de 1 a 10, um por artista ou grupo (capa de 44px), e a fonte embaixo ([0098](docs/decisoes/0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md) e [0104](docs/decisoes/0104-em-alta-com-brasil-e-mundo.md)); e "Lançamentos dos seus artistas", com a data. Abaixo de 1000px, a coluna desce para o fim. Com escutas e sem jornada, o título é "Sua discoteca", com uma frase e "Buscar um artista". No celular ([0095](docs/decisoes/0095-telas-no-celular.md)), no lugar do carrossel, a faixa cobalto com a capa do disco da vez de ponta a ponta (como no Álbum), o título em display, a jornada (link), "1997 · Disco 3 de 9 da sua jornada" e Escutar, no centro; depois, "Suas outras jornadas" em linhas com a capa de 56px, quatro à vista. "Suas trilhas" mostra as duas mexidas por último, em duas colunas.
- **Biblioteca** ([0098](docs/decisoes/0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md)): o título em cartaz e as abas Discos, Músicas, Listas e Trilhas sobre uma linha fina, em toda largura. Em Discos, os chips de situação (Todos, Quero ouvir, Ouvindo, Ouvido, Abandonado), um de cada vez, e, depois de um fio vertical, o de Favoritos, que soma com qualquer um; embaixo, quantos discos há à vista, o seletor "Ordenar por" e a troca entre Grade e Lista. Na grade, capas de pelo menos 160px (duas colunas no celular), com o título, "Artista · ano", a situação com o ♥ à direita e Sua nota. Na lista, até 64rem, uma linha fina por disco com a capa de 48px e as mesmas informações em colunas; no celular, a situação e a nota descem para baixo do nome. Sem situação ou sem nota, o lugar fica vazio. O disco inteiro é um link para o Álbum: nada se edita aqui. Vazia, a tela diz como começar; um filtro sem discos tem o botão "Ver todos os discos".
- **Trilhas, na Biblioteca:** "Suas trilhas" em Headline com "Ver todas (3)" à direita, as mexidas por último com o progresso (duas no celular, quatro no computador), o botão secundário "Achar mais trilhas em Buscar" e, embaixo, Suas jornadas. "Ver todas" abre uma trilha por linha.
- **Músicas e Listas, na Biblioteca:** com até 72rem. Em Músicas, "12 faixas de 3 artistas" e o botão secundário "Copiar"; depois, um bloco por artista: o nome em Headline (link para o Artista) numa coluna de 16rem à esquerda e as faixas à direita; até 1000px, o nome fica acima. O nome acompanha a rolagem, preso embaixo do topo, até a última faixa do artista, e o próximo o empurra para fora ([0083](docs/decisoes/0083-nome-do-artista-acompanha-a-rolagem.md)); até 1000px, tem o fundo da tela e um filete embaixo, e no celular sobe quando o topo some. Cada faixa tem a capa de 40px, o título e o disco com o ano num link só, o ♥ e o + (44px cada). Tirar o ♥ tira a linha, e o foco vai à faixa seguinte. Vazia, a aba diz como começar. Em Listas ([0090](docs/decisoes/0090-listas-em-grade-e-edicao-na-hora.md)), uma grade só, com quatro colunas (três até 1000px, duas até 760px): o mosaico de quatro capas ou, com menos de quatro discos diferentes, a primeira inteira (vazia, o ícone em superfície elevada), o nome em peso 600 e quantos itens tem. Acima, os chips Todas, De músicas e De discos, só quando há dos dois tipos, e o primário "Nova lista" à direita (no celular, na largura toda). Ele abre um diálogo de 520px com o nome e a escolha entre Músicas e Discos, e a lista criada já abre com o painel de adicionar. O **painel de adicionar** fica à esquerda da lista a partir de 1001px, em superfície, fixo na rolagem; abaixo disso, é uma folha de 68% da altura no pé da tela (92% depois de tocar no campo, por causa do teclado). Nele, o título em Title, o primário "Pronto", o campo de busca, os chips "Suas favoritas" e "Dos seus discos" e as linhas com a capa de 44px e um botão redondo de 36px (44px de toque): o mais em contorno ou, na lista, o visto sobre a cor de destaque. Com ele aberto, o botão "Adicionar …" some. Cada linha de uma lista tem o lugar em fonte de cartaz de 20px, a capa (40px nas músicas; 56px nos discos, 44px até 480px), o nome e, à direita, a alça de duas linhas e o X (44px cada). A alça arrasta a linha e, com um toque ou pelo teclado, abre Subir, Descer, Levar ao começo e Levar ao fim. **Ranking** ([0092](docs/decisoes/0092-lista-como-ranking.md)) é um botão secundário com o pódio; ligado, fica preenchido e com o visto (`aria-pressed`). A lista passa a ter o lugar em 36px (28px até 480px) na cor da tinta, com o primeiro na cor de destaque, e a contagem começa por "Ranking ·". **Quem vê** é um botão de texto com a seta: "Publicar" enquanto só a pessoa vê, e depois "Quem você segue" ou "Todos". Abre um painel de 288px com as três opções, cada uma com uma linha de explicação e o visto na atual. A tela de cada lista tem Voltar e, na mesma linha, à direita, Apagar lista, com contorno e texto na cor de erro, que não pede confirmação porque tem Desfazer; embaixo, o mosaico de 160px (104px no celular) ao lado do nome em cartaz, com o lápis de renomear (44px) junto dele, e da contagem, e as ações numa fila (Adicionar, primário, Copiar, Ranking e Publicar); as faixas vêm na ordem da pessoa, com o artista antes do disco. Até 48rem, ou 72rem com o painel aberto.
- **Configurações** ([0087](docs/decisoes/0087-configuracoes-em-abas.md)): até 72rem, com o título em cartaz e as abas Conta, Preferências, Conexões e Backup sobre uma linha fina. O aviso de armazenamento, quando houver, fica acima das abas, numa caixa de contorno inteiro com o ícone de alerta. Em cada aba, as seções são separadas por filetes, com 40px acima e abaixo (32px no celular): o título em Headline numa coluna de 16rem à esquerda e os controles à direita, com até 60 caracteres; até 1000px, o título fica acima. O único botão primário é "Exportar backup", com o resultado num status logo abaixo.
- **Trazer as suas notas** ([0066](docs/decisoes/0066-trazer-as-notas-de-outros-sites.md)): Voltar e o título em cartaz; a tela troca de conteúdo a cada passo, e o foco vai junto. Escolher: o botão primário "Escolher o arquivo" e, embaixo, um bloco por site em Headline, com até 60 caracteres por linha. Procurando: a barra de 8px na cor do sulco atual, "40 de 312 discos" e Parar (secundário). Conferir (até 48rem): a contagem em Headline, o que ficou de fora em tinta suave, "Trazer 312 discos" (primário) e, embaixo, os grupos em Title com a contagem e "Marcar todos"; as linhas são as de "Já conheço alguns", com a capa de 48px, e à direita as estrelas de leitura, "Com resenha" ou as reproduções; 40 por vez. "Confira estes" vem primeiro, com o que o arquivo dizia. No fim, o resumo, "Ver na Biblioteca" e o Desfazer, que não some com o tempo.
- **Ritmo:** 8px de base (4, 8, 12, 16, 24, 32, 40, 48, 56, 64). Entre seções, 48 a 64px; dentro de blocos, 16 a 24px.
- **Perfil** (Fase 2, [fase-2.md](docs/fase-2.md)): o título "Seu perfil" em display e os cinco números numa linha entre filetes (Discos ouvidos, Escutas, Resenhas, Artistas completos, Faixas favoritas), com o número em fonte de cartaz e o rótulo em tinta suave embaixo; três colunas até 760px e duas até 480px. Abaixo, duas colunas a partir de 1000px (a segunda com até 360px). Na primeira: "Seus cinco discos", em cinco capas (três até 480px), com as vagas em tracejado e o botão secundário Escolher ou Editar, que abre um diálogo com a ordem (↑ e ↓ de 44px e Tirar) e os discos ouvidos com filtro, salvando a cada toque, e, embaixo das capas, quem os vê ([0065](docs/decisoes/0065-perfil-publico-listas-de-discos-e-quem-ve.md)); "Artistas favoritos", numerados, com foto ou iniciais em círculo de 56px e "Média 4,5 · 3 discos ouvidos"; e "Gêneros favoritos", os três primeiros numerados, com "Ver todos" para Seus números e a linha de progresso da leitura ([0075](docs/decisoes/0075-trilhas-e-acabamento.md)). Na segunda: "O que você ouviu", os seis últimos discos com capa de 44px e a data, e as jornadas com o progresso, com "Ver o Diário"; e "O que você quer ouvir", a contagem e seis capas, com "Ver na Biblioteca". O ícone de pessoa fica no topo, antes da engrenagem.
- **Seus números** (F3-1, [fase-3.md](docs/fase-3.md)): o título em display, a fila de chips de ano (Todos e os anos, como no Diário; abre no mais recente) e o botão secundário "Ver a retrospectiva de 2026". Depois, cartões de gráfico em duas colunas (uma até 1000px): Tempo ouvido (o número em fonte de cartaz, 60px, e a linha de progresso "5 de 8 discos"), Discos por mês (Discos por ano no Todos), Suas notas (0 a 5 em meias, com a média), Décadas, Gêneros e Seu ritmo (12 semanas, com o mês embaixo da primeira de cada um e a média na frase; não muda com o ano). Vem do Perfil, do Diário e da Retrospectiva.
- **Retrospectiva** (F3-2): o ano em display com "Sua retrospectiva" embaixo, quatro totais entre filetes (Discos ouvidos, Escutas, Tempo ouvido, Artistas novos; dois por linha até 760px) e cartões em duas colunas (uma até 1000px): Disco do ano (capa de 96px e estrelas), Artista do ano (o nome em fonte de cartaz), Mês mais ativo, Primeira e última escuta, Suas resenhas mais longas (entre aspas, com disco, artista e data), Décadas e Gêneros. No fim, "Ano anterior" e "Próximo ano" (botões secundários com a seta) e o link para Seus números do ano.
- **Gênero e década** ([0067](docs/decisoes/0067-generos-decadas-neste-dia-e-ritmo.md)): Voltar, o nome em display e uma frase que diz de onde vêm os discos. No gênero, a linha das décadas da trilha, com "27 discos" em cada uma ([0074](docs/decisoes/0074-telas-do-dia-a-dia.md)), o cartão da trilha (se existe), as etiquetas dos gêneros próximos e os discos por década; na década, os gêneros em chips de filtro, a mesma linha com os anos que têm disco no filtro e os discos por ano ([0082](docs/decisoes/0082-tres-achados-da-critica-final.md)), com as décadas vizinhas no fim. Cada trecho tem o título em Headline sobre uma linha fina e a grade da Biblioteca, com a situação e a nota embaixo da capa.
- **Buscar** ([0093](docs/decisoes/0093-navegacao-no-celular.md) e [0098](docs/decisoes/0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md), em `/explorar`): o título em cartaz e, no celular, o campo de 48px, preso no alto ao rolar. Aberto, ele ocupa a tela, com o X à direita, e antes da primeira letra mostra as buscas recentes. No computador, o campo é o do topo, e no lugar dele há uma frase. Embaixo, quatro portas em duas colunas (quatro no computador) (Novidades, Em alta, Gêneros e Décadas): 84px em superfície elevada, o nome em Title e uma capa inclinada no canto; a Comunidade numa faixa de 56px na largura toda, com os avisos novos. Depois, as trilhas não começadas em duas colunas (tantas quantas couberem no computador) (o mosaico de quatro capas e, embaixo, o nome), "Neste dia" ([0067](docs/decisoes/0067-generos-decadas-neste-dia-e-ritmo.md)), no carrossel das Novidades, com o ano e "há 53 anos", Gêneros (24, ou 8 no celular, e o botão secundário "Ver os N gêneros") e Décadas, em etiquetas: links de 44px com contorno, o nome em semibold e a primeira letra maiúscula.
- **Resultados da busca** ([0103](docs/decisoes/0103-busca-com-pagina-de-resultados.md), em `/buscar`): o título "Resultados para “…”" em Headline (no celular, o campo de 48px preso no alto, com o texto) e os chips de filtro. Em Tudo, duas colunas (5 e 7 partes; uma abaixo de 900px): "Melhor resultado", um cartão de superfície com a imagem de 128px (96px no celular), o nome em Headline, o tipo, os discos ouvidos do artista e o único botão primário da página (na largura toda no celular); e "Músicas", quatro linhas de 60px com o ♥. Embaixo, um carrossel para cada tipo (Discos, Artistas, Trilhas e jornadas, Listas, Pessoas): seis itens à vista, quatro e meio abaixo de 60rem e dois e meio abaixo de 40rem, com "Ver todos" à direita do título quando há mais de quatro. Seção vazia não aparece. Num filtro, uma grade com todos (duas colunas no celular) ou, nas músicas, duas colunas de linhas.
- **Trilhas de gênero** (Fase 5, [fase-5.md](docs/fase-5.md)): a lista com o título em cartaz, os grupos Suas trilhas, Do Brasil e Do mundo em Headline, e cartões de contorno fino em duas colunas (uma até 760px), cada um com o mosaico de quatro capas (112px; 88px até 480px), o nome em Title, a descrição, o resumo e o progresso. A página da trilha abre na faixa cobalto, como o Artista: Voltar, o nome em display, a descrição, o resumo e, à direita, os sulcos de 88px com "3 de 18 ouvidos" e o botão primário "Começar a trilha"; embaixo, a linha das décadas em botões de contorno ("Anos 80", "2 de 5", com o visto quando completa), que rola sem barra no celular. Até 64rem: o disco da vez num card com contorno de 2px na cor do sulco atual e capa de 200px, com a fonte, Escutar, Registrar escuta e Aprofundar (na década dele, só uma linha com o título, "Disco da vez", o ano e o menu com Tirar da trilha); uma seção por década, com o nome em Headline e "2 de 5 ouvidos", e os discos em linhas com a capa de 96px (64px até 480px), o título em Title (link), o artista e "1991 · Grunge", a linha de por que importa, "Fonte: …" em texto pequeno e as ações: Registrar escuta, ou o visto "Ouvido", e o menu "···" de 44px com Aprofundar e Tirar da trilha ([0075](docs/decisoes/0075-trilhas-e-acabamento.md)). No fim, os tirados com Restaurar, as fontes e "Parar a trilha". No Início, a seção "Trilhas de gênero" com dois cartões compactos, sem a descrição. No celular ([0095](docs/decisoes/0095-telas-no-celular.md)), a página da trilha abre com oito capas em mosaico (quatro por linha), de ponta a ponta, com Voltar por cima; o nome, a descrição e "3 de 18 ouvidos" no centro, sem os sulcos; e o disco da vez sem caixa, com a capa de 120px, Escutar e Registrar escuta na largura toda e, depois, por que ele está ali.
- **Novidades** (Fase 6, [fase-6.md](docs/fase-6.md)): o título em display e uma frase; cada seção com o título em Headline, a frase da fonte em texto suave e, quando há recortes, a linha de chips (sem contagem); sem artistas ainda, Lançamentos e Por vir abrem em Brasil. Os álbuns ficam no carrossel das Recomendações: quatro e meio à vista, dois e meio abaixo de 48rem e um e meio abaixo de 28rem, com a posição num selo pequeno no canto da capa no Em alta. Os seguidos ficam numa lista de linhas com o nome (link) e "Deixar de seguir" em botão secundário; os artistas das jornadas ficam em botões "Seguir ‹artista›". Na página do artista, "Seguir" é um botão secundário com o mais; seguindo, fica preenchido e com o visto (`aria-pressed`), como o Quero ouvir.
- **App instalável e avisos** (Fase 7, [fase-7.md](docs/fase-7.md)): as faixas do topo (sem internet, versão nova) seguem a faixa do QA, com a linha embaixo, o ícone de traço em tinta suave e o texto pequeno: versão nova em superfície; sem internet em superfície elevada, numa linha só (13px até 360px); "Atualizar agora" é um botão com o sublinhado mostarda. O ícone do app é o favicon: o selo de sulcos em creme e mostarda sobre cobalto, com uma versão de fundo cheio para os ícones recortados. O selo de discos novos fica ao lado de "Ver as novidades": uma pílula de contorno com o texto em semibold ("1 disco novo"), nunca só cor. Nas Novidades, "Saiu desde sua última visita" usa o mesmo carrossel das outras seções, com a data em texto suave.
- **Conta** (Fase 8, [fase-8.md](docs/fase-8.md)): sem conta, o catálogo abre com Início, Buscar, Trilhas e Novidades no menu e o botão primário Entrar no canto do topo; guardar algo abre o Entrar num diálogo, com o motivo no título ("Crie a conta para guardar sua nota") e "Agora não" no fim. Nas telas pessoais, o Entrar ocupa o conteúdo, com o topo do app ([0060](docs/decisoes/0060-catalogo-aberto-sem-conta.md)). À esquerda, "Entrar" em cartaz, a frase em Label e a regra dos dados com o cadeado; à direita (abaixo de 900px, embaixo), um cartão de superfície com 26rem: "Entrar com o Google" (secundário, largura total), a linha "ou com o e-mail", o campo e o primário "Receber o código". O código é um campo com letras afastadas. Erros ficam embaixo do campo, com o ícone de alerta e o texto em semibold. As boas-vindas são três páginas de até 44rem, com o título em cartaz e, embaixo de uma linha fina, "1 de 3", Voltar (fantasma) e Continuar (primário, à direita); a última é "Disco por disco", com "Ir para o Início". Em Configurações, "Sua conta" vem primeiro: a foto redonda de 48px (ou as iniciais), o nome e o e-mail, a situação da sincronização em texto suave e os botões Sincronizar agora e Sair, com "Apagar a conta" em texto na cor de erro. No Perfil, a foto de 40px e o nome abaixo do título.
- **Início sem conta** ([0069](docs/decisoes/0069-pagina-inicial-sem-conta.md), encurtado na [0073](docs/decisoes/0073-pagina-inicial-mais-curta.md)): uma página que conta a história com a rolagem, em perto de 12 telas, sempre no tema escuro, com a abertura, a crítica e o fechamento em cobalto. O topo tem 72px e é dela: Explorar, Trilhas e Novidades, com o mesmo sentido do resto do app, a busca (que cresce de 340 para 460px, escurece o resto e sugere quatro artistas e três álbuns), Entrar e Criar conta; até 900px, a busca e o menu viram botões de 44px. Quatro trechos ficam presos à janela enquanto a página rola (a frase, o disco, a estante com o ano e a comunidade), cada um com "Pular esta parte" no canto e, nos que têm passos, os pontos. Na crítica, a nota ocupa a linha toda e os outros três fatos a dividem em colunas (uma até 900px). As lombadas da estante têm nove cores escuras próprias, no lugar das capas, com o texto em papel. Com menos movimento, nada fica preso: tudo aparece em sequência, pronto.
- **Abertura do app instalado** ([0105](docs/decisoes/0105-abertura-do-app-instalado.md)): só no celular, sempre no escuro. A marca se forma em 3,5 s (o disco rola, se abre, a bola cai, as palavras sobem), o cobalto sai da bola, cobre a tela e recua até uma faixa atrás do aparelho desenhado, com a captura do app dentro. Título em Big Shoulders de 36px, texto em tinta suave, os pontos (o atual, uma pílula mostarda), Criar conta grátis e Entrar. Na última tela a faixa encurta até o meio do campo de busca; os artistas vêm em três colunas, o escolhido com contorno e visto em mostarda, e viram fichas em papel. As jornadas vêm uma embaixo da outra, cada uma com as capas de 104px numa fileira que rola. Com menos movimento, nada anda sozinho.
- **Pontos de quebra:** 1180px (colunas laterais descem), 1000px (jornada lateral vira fileira), 760px (celular), 480px (listas sem coluna de números).
- **Listas que rolam por dentro:** faixas (10 à vista), resenhas da jornada, histórico de escutas e linha do tempo. A página não cresce por causa delas.

## Elevation & Depth

O sistema é plano. A profundidade vem de camadas de tom: fundo, superfície e superfície elevada, mais a linha divisória. Sombra existe só em quatro casos, sempre suave e difusa, para o que flutua sobre a página.

### Shadow Vocabulary
- **LP** (`box-shadow: 0 10px 30px -12px rgba(0,0,0,.6)`): a foto do artista em forma de disco.
- **Menu** (`box-shadow: 0 18px 40px -16px var(--sh)`): menu de resultados da busca.
- **Aviso** (`box-shadow: 0 14px 32px -10px var(--sh)`): aviso com Desfazer.
- **Diálogo** (`box-shadow: 0 24px 60px -20px var(--sh)`): diálogos, com fundo escurecido atrás.

### Named Rules
**The Flat Card Rule.** Cards, colunas e tabelas não têm sombra. Separam-se por tom e por linha.

## Shapes

Cantos levemente arredondados e consistentes: 6px em botões, campos, cards, menus e diálogos; 4px em etiquetas de situação, abas pequenas e o selo "Disco 5 de 12"; pílula (999px) só nos chips de filtro. O círculo é a forma da marca: LP do artista, sulcos, avatares, pontos da linha do tempo e as marcas de situação. As capas têm 2px de canto e corte quadrado, numa grade rígida. Linhas de 1px; tracejado só para o que está trancado ou vazio.

## Components

### Buttons
- **Shape:** cantos de 6px; altura de 44px (36px no tamanho pequeno).
- **Primary:** no escuro, mostarda com texto vinil; no claro, vinil com texto papel. Dentro da faixa cobalto, sempre mostarda; na faixa mostarda da jornada completa, vinil com texto mostarda. Um por área: Escutar, Registrar escuta, Salvar escuta.
- **Hover / Focus:** o primário clareia (mostarda acesa) ou acende (vinil para contorno). Foco sempre visível: contorno de 2px na cor de destaque, afastado 2px.
- **Secondary:** transparente, contorno de controle; no hover, a borda vira tinta e o fundo vira superfície.
- **Registrar escuta:** ao lado do Escutar, contorno e texto na cor de destaque ([0096](docs/decisoes/0096-computador-como-o-celular.md)).
- **Ghost:** só texto, para ações de menor peso (Depois, Editar, Voltar ao padrão).
- **Icon:** 40px, sem borda; ícones de 20px com traço de 1,6. Coração marcado fica preenchido na cor de coração. Todo botão de ícone tem nome acessível.

### Chips
- **Style:** pílula, contorno de controle, texto em tinta suave, com a contagem ao lado.
- **State:** marcado fica preenchido em tinta com texto no fundo e mostra um visto. Usados no filtro de tipos da discografia: os tipos marcados se somam, e o padrão é só Álbuns de estúdio. Na Biblioteca, as situações se trocam em vez de somar, e tocar na marcada volta a Todos. No celular, os chips ficam numa linha só, que rola para o lado.

### Cards / Containers
- **Corner Style:** 6px.
- **Background:** superfície, ou fundo com contorno.
- **Shadow Strategy:** nenhuma (The Flat Card Rule).
- **Border:** linha de 1px; o disco atual ganha 2px de mostarda.
- **Internal Padding:** 20 a 24px.
- **Nomes:** até duas linhas, com reticências, em todo cartão, carrossel, grade e linha de lista; a linha de apoio também. Em cartaz, use `cartaz-em-duas-linhas`, que abre a entrelinha para 1,15 e guarda os acentos. O título no alto da página fica inteiro ([0108](docs/decisoes/0108-nomes-em-duas-linhas.md)).
- **Card de jornada do Início:** uma aba cobalto em cima com o nome do artista (que leva à página dele); embaixo, a capa de 120px (88px no celular), o disco, o ano com a posição e Escutar, sempre no pé do card.

### Inputs / Fields
- **Style:** fundo de superfície, contorno de controle, 6px, 40px de altura (seletores, 44px, com seta de 20px à direita).
- **Focus:** a borda passa à cor de destaque, além do contorno de foco.
- **Escutar** ([0086](docs/decisoes/0086-escutar-em-qualquer-streaming.md) e [0091](docs/decisoes/0091-escutar-no-app-todo.md)): um botão primário, igual em toda tela. Sem serviço lembrado, diz "Escutar" e abre a lista; depois, "Escutar no Deezer", com a seta ao lado (44px; 52px no celular), a 2px, que abre a lista. 44px de altura, 48px no celular, onde ocupa a largura toda. Num lugar estreito, quebra só antes do serviço. A lista fica presa no pé da tela no celular e no centro no computador (420px), com o Spotify numa linha separada dos outros.
- **Seletor de edição:** no cabeçalho do Álbum, um seletor padrão que mostra a edição inteira, com Escutar ao lado (embaixo, no celular); dentro da faixa, com fundo cobalto fundo e borda cobalto claro. Tem o rótulo "Edição" à esquerda, agrupa as opções (Originais, Remasters, Reedições, Edições especiais) e marca com "sem link" as que o botão não teria como abrir.
- **Erro num campo da faixa:** borda de 2px em tinta e, embaixo, o ícone de alerta com a mensagem em peso 600. A cor de erro não tem contraste sobre o cobalto.

### Navigation
- **Topo:** logotipo, busca, Início (a partir de 1000px; abaixo disso, o logotipo leva ao Início), Buscar, Diário e Biblioteca, os mesmos nomes da barra do celular ([0098](docs/decisoes/0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md)), Registrar (botão primário; até 900px, com o nome embaixo do ícone) e, no canto, a foto da pessoa em círculo de 36px (sem foto, a primeira letra do nome), que abre um menu com Perfil e Configurações e ganha um anel na cor de destaque nessas telas; no celular, a foto fica na linha do logotipo ([0096](docs/decisoes/0096-computador-como-o-celular.md), [0100](docs/decisoes/0100-foto-de-perfil-icones-e-avisos.md)). No celular, a barra do pé tem Início, Buscar, Registrar, Diário e Biblioteca (sem conta, Trilhas e Novidades no lugar das duas últimas). Registrar é um botão no centro, na cor de destaque, com o disco com um + no selo, o símbolo de registrar uma escuta em todo o app ([0093](docs/decisoes/0093-navegacao-no-celular.md)). Link ativo em tinta com sublinhado de 2px na cor de destaque. Os avisos novos da Comunidade viram um número em mostarda em Buscar: depois do nome no topo e no canto da lupa na barra do celular, com "9+" a partir de dez ([0074](docs/decisoes/0074-telas-do-dia-a-dia.md)). Biblioteca fica ativo nas quatro abas dela. Cada parte entra com a sua tela: a busca entrou na F1-5; os links entram com as suas telas. No QA, uma etiqueta "QA" fica ao lado do logotipo, porque a faixa de aviso some ao rolar, e o título da aba começa com "QA ·".
- **Logotipo:** três sulcos em semicírculo sobre "Disco·Teca", em Big Shoulders 800 a 22px (18px no celular), com o ponto no eixo dos sulcos em mostarda (ocre no claro). É marca, não texto: fica fora da escala tipográfica. O favicon é o mesmo desenho reduzido para 16px: dois sulcos grossos e o ponto sobre um quadrado cobalto.
- **Abas:** texto de 16px em peso 600, sublinhado de 2px na ativa; dentro da faixa, as inativas em cobalto claro. Até 480px, 15px, e até 340px, 14px, com menos espaço, para as quatro do Artista caberem numa linha. Teclado: setas, Home e End.
- **Voltar:** no alto de Artista, Álbum, Novidades, Comunidade, Trilhas, Pessoa e das outras telas de dentro, com o nome da tela de destino. Volta pelo caminho percorrido; quem entra direto por um link volta à tela de cima (Álbum → Artista → Início; Pessoa → Comunidade; Novidades, Comunidade e Trilhas → Buscar).
- **Botões de alternar:** um par em pílula sobre superfície (Suas notas e resenhas / Da comunidade; Grade / Lista, com ícone, que no celular fica sozinho). O ativo tem contorno de controle e o fundo da página.

### Capa
Imagem quadrada com 2px de canto. Sem imagem, a capa gerada: gradiente a 145° entre duas cores do disco, escuras o bastante para as iniciais terem 4,5:1, e as iniciais em Big Shoulders 800, no canto inferior esquerdo. A capa gerada carrega o nome do disco como texto alternativo.

### Foto do artista como LP
A foto vira o selo de um vinil: anel preto fino (6%) com os sulcos em volta, sem furo, que cairia no rosto (0046), sombra LP. O rosto fica no meio do círculo, com os ombros, aqui e em toda foto de artista; numa banda, entram os rostos que cabem inteiros. Sem rosto achado, vale a parte de cima da foto ([0081](docs/decisoes/0081-rosto-no-meio-da-foto.md)).

### Sulcos da jornada
Um anel por disco do artista, de fora para dentro: ouvidos em tinta, o atual em mostarda (ocre no claro), os que faltam apagados. O centro é um selo cobalto (mostarda dentro da faixa), com o furo na cor do que está atrás. Quando os discos são mais do que os anéis que cabem, cada anel reúne discos vizinhos: fica atual se contém o disco da vez e ouvido se a maioria foi ouvida. Sem jornada, o disco aparece com todos os sulcos apagados e sem rótulo, como marca do estado vazio do Início. Leva rótulo acessível ("Jornada: disco 5 de 12, 4 ouvidos").

### Jornada criada pela pessoa
Criar são três passos, em abas com um fio de 3px em cima: mostarda no atual, tinta nos já vistos, linha nos que faltam. No da ordem, uma grade de capas (quatro colunas, três até 1000px, duas até 760px) com o número do lugar num quadrado mostarda de 52px, que é um campo, e a marca de seis pontos no canto oposto. A capa presa ao dedo ganha um contorno de 3px na cor de destaque; as outras deslizam em 260ms, menos para quem pede menos movimento. Com o dedo, é preciso segurar por 220ms, para a página continuar rolando. Na página da jornada, a faixa cobalto traz o texto e o próximo disco lado a lado; embaixo, O caminho: círculos de 44px numerados, ligados por um fio de 2px (de cima para baixo no celular; em fileiras de quatro a partir de 1000px, com o fio saindo pela direita e voltando pela esquerda). O ouvido tem o círculo em tinta e o próximo, em mostarda, sempre com a palavra embaixo ([0089](docs/decisoes/0089-jornadas-proprias.md)). As de outras pessoas, no fim da aba Jornada do artista, usam o cartão de "Suas jornadas": o mosaico de quatro capas, o nome em Title, "8 discos · Jornada de Bia" e a ordem em peso 600, em duas colunas (uma até 760px) ([0110](docs/decisoes/0110-jornadas-para-todos.md)).

### Escolha do modo
Os três modos da jornada em lista de opções, com linhas finas: o nome em peso 600, o que entra em tinta suave e o total de discos à direita. A escolhida tem fundo de superfície. Um modo sem discos fica desativado.

### Estrelas em meias
Cinco estrelas, de 0,5 a 5 em meias. Somente leitura em listas (18px). Interativas (36px) em Sua nota e no diálogo de escuta: a metade esquerda dá meia estrela, e no teclado as setas sobem e descem de meia em meia, e abaixo de 0,5 fica sem nota. "Tirar nota" só aparece quando há nota; tocar de novo na nota marcada também a tira. No Álbum e no Artista, a nota salva no toque, com aviso e Desfazer.

### Situação
Quatro opções, nenhuma obrigatória: Quero ouvir (círculo vazado), Ouvindo (meio cheio), Ouvido (cheio), Abandonado (cortado); sem situação, círculo tracejado. A marca vem sempre com o texto. Muda-se por um menu; "Sem situação" a tira, e Ouvido pela primeira vez abre o registro da escuta. Num disco Ouvido, o menu registra a reescuta ou edita a última escuta, e explica que Ouvido vem das escutas.

No cabeçalho do Álbum, a situação fica ao lado do coração, a marca e o texto (15px) com contorno fino; é o único lugar da página que a muda ([0052](docs/decisoes/0052-artista-album-e-jornada-sem-repeticao.md)). Os dois alinham pelo topo com a capa. Em listas e tabelas, a etiqueta é a pequena (texto de 14px; 12px até 380px).

### Escutas
"Sua nota" é a opinião de agora, salva no toque. Até a primeira reescuta o disco tem uma nota só: o diálogo também a chama "Sua nota" e já a traz preenchida, o histórico não a repete e nada precisa de explicação; com a reescuta, o diálogo diz "Nota desta escuta", e cada dia mostra a sua ([0082](docs/decisoes/0082-tres-achados-da-critica-final.md)). Cada escuta (o dia, nunca futuro; a nota daquele dia; resenha sem limite de tamanho) passa por um diálogo (a caixa da resenha cresce com o texto, e "Ampliar a caixa" a deixa sozinha no diálogo; uma resenha longa aparece em seis linhas, com "Ler mais"), que abre com o foco na nota e o dia em "Hoje", com Trocar, e só grava em Salvar escuta; Editar reabre o mesmo diálogo, que também exclui. A caixa "Já conhecia, não sei o dia" guarda a escuta sem data; no histórico, "Sem data" e "Já conhecia". O diálogo tem o símbolo ao lado do título, o X, a capa de 56px do disco e "Trocar", e Salvar escuta ocupa a linha; antes dele, a escolha do disco tem o campo e "Na sua vez", com até quatro sugestões ([0093](docs/decisoes/0093-navegacao-no-celular.md) e [0096](docs/decisoes/0096-computador-como-o-celular.md)). No celular, os dois sobem do pé na largura toda. O histórico mostra a mais recente primeiro, com Primeira escuta e Reescuta.

### Bloco trancado
Contorno tracejado, cadeado na cor de destaque, título dizendo quando abre e uma frase de motivo; a Crítica tem "Revelar agora" e o Estudo do artista, "Revelar o estudo", os dois com confirmação e, depois, Desfazer. O conteúdo trancado não fica no DOM.

### Linha do tempo
Capas em ordem de lançamento, ponto e ano embaixo, o disco atual centralizado e destacado em mostarda; completa, a fileira abre no fim. Anos sem disco aparecem como "+N anos", e os discos ainda não ouvidos têm a capa apagada. Embaixo do título, o tipo (fora os de estúdio) e o estado: Ouvido, "Disco 3 de 9", Abandonado ou Ainda não lançado. Quando a fileira não cabe, ela funciona como o carrossel (veja Carrossel): setas sobre as bordas, na altura do meio das capas, só quando há para onde passar, e sem barra de rolagem; pelo teclado, "Pular a linha do tempo" vem antes das setas e aparece ao receber o foco. Na jornada lateral, cada linha tem o ano, a capa de 40px, o título e o estado: "Você está aqui" no disco da página (contorno neutro e fundo de superfície), "Próximo da jornada" (contorno na cor do sulco atual), a situação ou, nos ouvidos, Sua nota. Um pontilhado vertical liga os anos sem disco, e ela abre com o disco da página à vista. Até 1000px, a fileira horizontal da jornada lateral também ganha as setas do carrossel e esconde a barra; no celular, sem setas, cada disco encosta na esquerda, e do seguinte aparecem o ano e a capa (em 320px, só o ano).

### Gráfico
Uma série por gráfico, na cor de destaque (cobalto no claro, mostarda no escuro), num cartão de superfície com título e uma frase de resumo. Colunas e barras têm no máximo 24px de espessura, ponta arredondada de 4px e base reta, e 2px de espaço entre colunas vizinhas. A linha de base é um filete de 1px. Só o maior valor leva o número na ponta das colunas; nas barras horizontais, o número fica na ponta de cada uma. Ao passar o mouse, a coluna clareia e uma dica (superfície elevada, valor em negrito em cima, nome embaixo) mostra o valor. "Ver como tabela" abre a tabela equivalente, e os gráficos em si ficam escondidos dos leitores de tela. Sem legenda (uma série só) e sem segundo eixo.

### Carrossel
Toda lista horizontal (jornadas, Quero ouvir e Recomendados no Início, a Linha do tempo e a jornada lateral no celular) é um carrossel: a fileira encaixa em cada item, sem barra de rolagem, e o último item à vista fica cortado pela metade para mostrar que há mais. Setas redondas de 44px (superfície elevada, contorno) ficam sobre as bordas, a 8px delas, na altura do meio da capa do primeiro item; cada uma passa um item e só aparece quando há para onde passar. No celular não há setas: o dedo desliza a fileira ([0097](docs/decisoes/0097-acabamento-do-celular.md)). Sem animação para quem pede menos movimento. Chips de filtro, a grade da Visão geral e a tabela da Discografia não são carrosséis.

### Folha de compartilhar
No celular, presa no pé da tela, com a alça de 36px, que fecha com um toque ou puxada para baixo; no computador, um diálogo de 460px com o título e o X ([0094](docs/decisoes/0094-folha-de-compartilhar.md)). De cima para baixo: os modelos da imagem (Capa, Nota, Resenha) em 9:16, com 360px de altura ou 44% da tela, o escolhido no centro e os vizinhos pela metade da opacidade; os nomes deles, com o escolhido em tinta e sublinhado na cor de destaque; as amostras da cor do fundo, círculos de 32px em 44px de toque, com um anel de destaque na escolhida; e, depois de um filete, os destinos, botões redondos de 52px com o nome embaixo, o principal preenchido. Aqui o carrossel não tem setas, porque os nomes fazem o papel delas.

### Menu de listas
O + de uma faixa abre um menu em posição fixa, como o da situação: uma linha por lista, com a marca de seleção nas que já têm a faixa. Tocar marca ou desmarca sem fechar o menu, com aviso e Desfazer. No fim, separada por uma linha fina, "Nova lista" abre o campo do nome ali mesmo. O menu começa com o título da faixa, porque no celular ele cobre as linhas vizinhas. O + fica em tinta suave; com a faixa em alguma lista, vira um círculo cheio com a marca de seleção, na cor de destaque: a forma muda, e não só a cor. No campo do nome, a mensagem de erro fica entre o rótulo e o campo.

### Carregamento
O que já se sabe aparece na hora; o resto tem o lugar guardado ([0055](docs/decisoes/0055-abrir-na-hora-e-carregamento.md)). **Esqueleto:** blocos em superfície elevada, com 3px de canto e do tamanho do campo, por onde passa um degradê de 16% de tinta, da esquerda para a direita, a cada 1,5s. A capa e a foto do artista também o mostram, no formato delas, até a imagem chegar. **A espera:** entre duas capas de 72px (cobalto e papel, com os sulcos do logotipo), um LP de selo mostarda sai de uma, para girando no meio e entra na outra; embaixo, em 14px peso 600, o que está carregando e, a cada 2,4s, outra frase ("Folheando as capas…"). Entra depois de 0,5s; uma por tela, e em listas pequenas só os esqueletos. O leitor de tela ouve só o primeiro texto. Sem animação para quem pede menos movimento: o LP fica parado entre as capas.

### Linha de resultado de busca
Capa ou foto de 44px, nome em peso 600, metadado em tinta suave e, à direita, a situação ou o progresso. A linha ativa tem fundo elevado e contorno na cor de destaque. O menu é uma lista só, de todos os tipos, os que mais importam primeiro ([0103](docs/decisoes/0103-busca-com-pagina-de-resultados.md)): o metadado começa pelo tipo ("Disco • 1997 • Radiohead"), a trilha, a jornada e a lista mostram o mosaico de capas, a pessoa e o artista, um círculo, e a música que já tem o ♥ o mostra à direita. Até oito linhas e, depois de um filete, a lupa com "Ver tudo sobre “radiohead”". Setas navegam, Enter abre a linha escolhida ou, sem nenhuma, a página de resultados, e Esc fecha. Antes da primeira letra, no Início sem conta, sugestões em dois grupos; na página Buscar, as buscas recentes ou, na primeira vez, seis artistas para começar ([0097](docs/decisoes/0097-acabamento-do-celular.md)). Enquanto a fonte responde, uma linha em texto pequeno e tinta suave ("Buscando…", depois de 6 s "Está demorando…") fica acima das linhas de esqueleto. Depois de uma falha, a faixa de erro tem "Tentar de novo" ([0098](docs/decisoes/0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md)).

### Faixa de aviso
Largura total, borda inteira de 1px, ícone e texto, ações à direita. Variantes: QA (borda cobalto, "ambiente de testes"), aviso de backup e alerta de armazenamento em Configurações (borda e ícone na cor do sulco atual: ocre no claro, mostarda no escuro) e erro (borda de erro).

**Convite para instalar** ([0099](docs/decisoes/0099-aplicativo-instalado.md)): no Início do celular, depois da segunda escuta, com o mesmo contorno do aviso de backup, um título em peso 600, uma linha e dois botões, o secundário e "Agora não". Sem amarelo, que é do Escutar. Nas boas-vindas do primeiro login, o mesmo cartão, sem o "Agora não", com a linha que diz onde achá-lo depois. No Android sem o pedido de instalação, como o Firefox, o botão baixa o .apk ([0101](docs/decisoes/0101-apk-para-outros-navegadores.md)). **Sem internet:** a nuvem cortada e uma frase numa linha só, "Sem internet: conecte-se para…", em tinta suave na busca, acima dos resultados salvos, e em Label no lugar de uma tela que não abriu. **Dados que não abrem** ([0109](docs/decisoes/0109-banco-que-nao-responde.md)): acima da tela, depois de 3 segundos, o ícone de alerta na cor de erro, o que houve em peso 600, o que fazer em tinta suave e o botão secundário "Tentar de novo".

### Aviso com Desfazer
No canto inferior esquerdo, invertido (fundo em tinta, texto no fundo), por 6 segundos (10 ao apagar uma lista); o tempo pausa com o mouse ou o foco. No celular, se ele cair sobre Sua nota, a página rola uma vez até os dois ficarem à vista ([0084](docs/decisoes/0084-acabamento-da-critica-final.md)). Cabem dois avisos, o mais novo embaixo, cada um com o seu tempo; um terceiro tira o mais antigo, e um aviso sobre a mesma coisa (outra nota do mesmo disco) substitui o anterior. O ♥ de faixa também tem um aviso por vez: marcar várias em seguida não pode cobrir a lista, e tocar de novo no ♥ já desfaz. Se o navegador recusar guardar os dados, o primeiro registro mostra uma única vez um aviso de 15 segundos com o link "Fazer backup". Ctrl+Z (⌘Z no Mac) desfaz o mais recente, menos num campo de texto ou com um diálogo aberto (num botão de opção, vale); o atalho aparece ao lado do botão, e no celular não. Desfazer sublinhado em cobalto (escuro) ou mostarda (claro). No celular, ocupa a largura toda, e o fim da página tem 176px de respiro para a última linha poder subir acima de dois avisos.

### Publicação da comunidade
Fase 9. Uma linha da lista, separada por um filete, sem cartão: o avatar redondo de 40px (a foto ou as iniciais), o nome em peso 600 levando à pessoa, e "@arroba · resenha de 3 dez" em tinta suave. A resenha segue o desenho do histórico de escutas: capa de 64px, disco e artista, estrelas e o texto. A lista mostra até três capas sobrepostas (anel na cor do fundo), o nome e o número de faixas. Embaixo, o coração com o número (na cor do coração quando curtido; desligado no que é seu) e "Mais", que abre Denunciar e Bloquear. Publicar é um botão fantasma ao lado de Editar (na escuta) ou de Renomear (na lista); publicado, ele diz "Na comunidade" em tinta cheia e aria-pressed. O @ é escolhido num diálogo, com o "@" fixo dentro do campo. No Início, o bloco Comunidade usa linhas compactas (avatar de 32px, "@bia ouviu Clube da Esquina") e um selo redondo com os avisos novos, em tinta primária.

### Conversa do disco
Decisão [0068](docs/decisoes/0068-conversar.md). Na aba Comunidade do Álbum, depois das resenhas: o campo com o rótulo acima e o botão primário, e os comentários separados por filete. Cada um tem o avatar de 40px à esquerda, o nome em peso 600, "@arroba · 22 dez" em tinta suave, o texto e as ações fantasma (o coração com o número, Responder, Mais, ou Apagar no que é seu). As respostas recuam 52px (24px no celular), com avatar de 32px e sem linha lateral. O apagado deixa "Este comentário foi apagado." em tinta suave. Quem chega por um aviso cai no comentário, com o anel de foco.

### Avisos e gosto em comum
Os Avisos são linhas com filete: o avatar, a frase com a pessoa e o alvo em peso 600, o trecho em até duas linhas, a data e o selo "Novo" em tinta primária. A linha toda leva ao que o aviso fala. O gosto em comum, na página da pessoa, é a porcentagem em cartaz, a frase que a explica e duas colunas (Onde concordam, Onde discordam), com a capa de 48px e as duas notas. Uma resenha em destaque de um disco não ouvido mostra o cadeado e uma frase no lugar da nota e do texto.

## Do's and Don'ts

### Do:
- **Do** use os tokens de tema em todo componente, para que o claro e o escuro funcionem sem exceções.
- **Do** mantenha a mostarda sobre o cobalto só em texto de 24px ou mais, estrelas e foco (4,05:1).
- **Do** dê a todo texto ao menos 4,5:1 e a todo contorno de controle ao menos 3:1, nos dois temas.
- **Do** mostre a ordem de lançamento em toda lista de discos, com os anos pulados marcados.
- **Do** use a capa gerada quando a capa faltar, nunca um espaço vazio.
- **Do** respeite `prefers-reduced-motion`: a virada de conteúdo revelado (0,6s) e os deslizes do aviso somem.
- **Do** use uma única curva de movimento, `cubic-bezier(.16,1,.3,1)`, entre 0,15s e 0,35s em estados, e 0,6s só para revelar conteúdo. A espera e os esqueletos, que se repetem, ficam fora da regra.

### Don't:
- **Don't** use o tema escuro de streaming com verde de destaque, nem as cores e marcas do Musicboard ou do Letterboxd.
- **Don't** borre o que está trancado nem deixe o texto escondido no DOM; use o bloco trancado.
- **Don't** ponha mais de um botão primário na mesma área.
- **Don't** use Big Shoulders em parágrafos, botões ou rótulos.
- **Don't** use rótulos em mono e caixa alta acima de títulos.
- **Don't** dê sombra a cards, colunas ou tabelas.
- **Don't** use o cobalto como fundo de seção no corpo da página.
