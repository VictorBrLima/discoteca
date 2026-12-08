---
version: 1
slug: "impeccable-mockups-discoteca-selo-do-vinil-html"
primary_target: ".impeccable/mockups/discoteca-selo-do-vinil.html"
related_targets: ["src/componentes/Layout.tsx","src/telas/Inicio.tsx"]
---

# Direção visual da Discoteca: Selo do vinil

Escopo: direção visual do app inteiro (issue #6), provada num mockup com Início, Artista (Visão geral, Discografia, Jornada, Biografia), Álbum antes e depois da escuta e uma folha de componentes. Modo: Operate. Público e restrições em PRODUCT.md; tokens e regras em DESIGN.md. O mockup fica só no artefato (https://claude.ai/artifact/8555E86VDSKkhWQyx3cmPn), fora do repositório.

## Direction contract

THESIS: A sua escuta vem antes da opinião dos outros. Cada disco tem a sua parte (Sua escuta: Sua nota, escutas com data, resenha, faixas que marcaram) e a dos outros (Crítica, Sobre o disco), que só abre depois da escuta ou da nota. A jornada é sempre visível: a discografia em ordem, disco por disco, com o disco atual em destaque. Recusa o tema escuro de streaming com um verde de destaque e a grade genérica de cards de catálogo.

OWN-WORLD: vinil fosco #16130f (escuro) ou papel #f2efe8 (claro), com os mesmos nomes de token; o tema segue o aparelho e a troca fica no topo. Faixa de selo cobalto #2f45b5, igual nos dois temas, como cabeçalho inteiro de Artista e Álbum. Mostarda #e3b23c para o que está ativo (no claro, texto e foco passam ao cobalto). Big Shoulders Display em escala de cartaz para títulos e números; Schibsted Grotesk no corpo; mono só para dados de catálogo. Situação como marca impressa (vazado, meio, cheio, cortado). Progresso como sulcos: um anel por disco do artista. Foto do artista como LP. Profundidade por tom, sem sombra em cards.

STORY: o ouvinte abre o Início e continua a jornada pelo card do artista; no Álbum, vê onde está pela jornada lateral, abre o disco certo no Spotify com um toque, marca Ouvido, registra a escuta (data, nota, resenha) num diálogo que só grava em Salvar, e só então a Crítica e Sobre o disco abrem. Quem chega por um link entende sem tutorial e volta pelo botão Voltar.

FIRST VIEWPORT: Álbum. Topo fixo (marca, busca única, Início, Biblioteca, Diário, Minhas Músicas, tema). Faixa cobalto de largura total: Voltar; capa; coração e situação na mesma altura, alinhados com a capa; título em escala de cartaz; artista; ano, faixas e duração; seletor de edição; à direita, a coluna Sua jornada (sulcos, artista, disco 5 de 12, Ouvir no Spotify) separada por um fio. Abaixo, a jornada lateral (anos, capas, situação, "+N anos" pontilhado) e o conteúdo: situação em linha, Sua escuta e Crítica ao lado das Faixas, depois Sobre o disco. A ação principal é Ouvir no Spotify.

FORM: candidato 3 de 7 da lista própria; seed:69ff02768b860377. Ganhos: escala tipográfica de cartaz (Metro), estados como marcas impressas, grade rígida de capas (Crouwel), a fila explícita da jornada com o disco atual em foco, os cards com aba do Início e a jornada lateral do Álbum. As outras direções testadas foram descartadas; o Selo do vinil é a única referência.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Decisões tomadas

- Tema: segue o aparelho; os dois temas estão desenhados e conferidos. O botão de troca entra com a tela de Configurações; na Etapa B, só o tema do aparelho.
- Cards de Continue sua jornada: só aba do artista, capa e título (links para o disco), ano com a posição e Ouvir no Spotify.
- O mockup abre no Início.
- Revelar antes da escuta: a Crítica tem "Revelar agora", com diálogo de confirmação; vale só para aquele disco.
- Escutas: Sua nota é a opinião de agora e salva no toque; cada escuta passa por um diálogo e só grava em Salvar escuta. Ouvido pela primeira vez abre esse diálogo.
- Início: busca só no topo; Continue sua jornada, Quero ouvir e as suas resenhas na Fase 1; Talvez você goste, Saia da caixa, Lançamentos e Em alta são da Fase 6; resenhas da comunidade, da Fase 9.

## Decisões em aberto

- Notas de decisão a registrar: 0012 (o mockup como artefato) e as mudanças de regra (Abandonado como situação, Ouvido abrindo o registro, Sua nota separada das escutas, bio sem trava na aba Biografia, reescutas na Fase 1).
- Tirar do mockup, na Etapa B, o rótulo em mono e caixa alta acima de títulos ("Você está aqui na jornada"): vetado pelo DESIGN.md.
