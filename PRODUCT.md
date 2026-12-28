# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Quem leva música a sério e quer conhecer a obra de um artista com método, disco por disco. Na Fase 1, o dono do app e alguns amigos que gostam de música: o app precisa se explicar sozinho para quem chega por um link, sem tutorial.

O uso se divide entre dois aparelhos, por igual: no computador, buscar, ler e explorar a discografia, com o Spotify aberto em outra janela; no celular, registrar a escuta (nota, resenha curta, faixas favoritas) enquanto ou logo depois de ouvir.

## Product Purpose

Diário de escuta guiado. O usuário percorre a obra de um artista na ordem de lançamento original, avalia cada disco e guarda as faixas que marcaram. O Spotify serve só para ouvir; notas, resenhas, favoritas e progresso ficam na Discoteca. A visão de longo prazo é ser o hub de quem gosta de música, entregue em fases (Roteiro em `docs/fase-1.md`).

Sucesso na Fase 1 (marco da F1-9): buscar um artista, começar a jornada, abrir o próximo disco no Spotify, marcar como ouvido com nota, ver o próximo disco, exportar um backup e reabrir o app no dia seguinte com tudo lá.

## Positioning

A Discoteca conduz a escuta: diz qual é o próximo disco e quanto falta, na ordem original, sem remasters e coletâneas misturados. E protege a opinião própria: notas da crítica, prêmios, estudo e o bloco "Na época" ficam ocultos até o usuário ouvir o disco. Os vizinhos (Musicboard, Letterboxd, Spotify) mostram a média dos outros antes de você formar a sua, ou não guardam o que você achou.

## Operating Context

- Ritual do disco: abrir o próximo disco da jornada, tocar no Spotify por um link direto para a edição exibida, ouvir (modo "Ouvindo agora", com a tela acesa), marcar como ouvido, dar nota de 0,5 a 5 em meias estrelas e escrever uma resenha curta; só então o contexto da época e o estudo do disco se revelam.
- Telas da Fase 1: Início (busca, "Continue sua jornada", Quero ouvir), Artista (Jornada, Discografia, Visão geral), Álbum, Biblioteca, Ouvindo agora, Minhas Músicas, Listas, Diário, Configurações.
- Dados de fora: MusicBrainz (discografia, capas pelo Cover Art Archive), Wikidata e Wikipedia (crítica, prêmios, estudo), Spotify só como link.

## Capabilities and Constraints

- Site estático (React, Vite, Tailwind 4), publicado no GitHub Pages em três ambientes: Dev, QA (`/discoteca/qa/`, com faixa de aviso) e PRD (`/discoteca/`).
- Dados do usuário só no navegador (IndexedDB), com backup exportável em JSON; sem conta e sem servidor na Fase 1.
- Toda a interface em português do Brasil.
- Termos fixos: situação Quero ouvir, Ouvindo, Ouvido, Abandonado; Favorito (o coração); "Sua nota"; "Registrar escuta"; "Jornada"; "Ouvindo agora"; "Minhas Músicas"; "Revelar".
- Capas podem faltar: o app gera uma capa com gradiente e as iniciais.
- Nenhuma marcação automática: o usuário marca o que ouviu; o app só registra.
- Especificação completa: `docs/fase-1.md`; decisões em `docs/decisoes/`.

## Brand Commitments

- Nome: Discoteca.
- Referências de estrutura e sensação, nunca de marca ou cores: o Musicboard para as páginas de artista e de álbum; o Letterboxd para o Início, o Diário e a forma de avaliar (estrelas grandes, resenha curta).
- O protótipo em `prototipo/` não é referência visual.

## Evidence on Hand

Nenhum depoimento nem número de uso existe. O logotipo Disco·Teca está no DESIGN.md e em `src/componentes/Logotipo.tsx`. Capas e fotos vêm das APIs públicas em tempo de uso; não há acervo próprio de imagens.

## Product Principles

- **Ordem de lançamento original, sempre.** Remasters e reedições ficam dentro do disco original e nunca alteram a linha do tempo.
- **Opinião própria primeiro.** O que é dos outros (crítica, prêmios, estudo) aparece depois da sua escuta, salvo se você revelar; a bio do artista fica numa aba própria, aberta só por escolha.
- **Um toque leva ao álbum certo, no streaming de cada um.** Link direto, nunca uma busca.
- **Os dados são do usuário.** Ficam no navegador, com backup; conta é opcional e futura.
- **O app registra, não decide.** Nada de marcação automática.

## Accessibility & Inclusion

WCAG 2.2 AA: contraste de 4,5:1 no texto, foco sempre visível, tudo operável pelo teclado, capas com texto alternativo (história 90). Respeitar `prefers-reduced-motion`.
