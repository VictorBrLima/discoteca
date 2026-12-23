# 0033 — Fases 2 a 4 em modo automático

Data: 2026-12-23

## Contexto

Depois da primeira promoção para o `main`, o dono pediu as Fases 2, 3 e 4 de uma vez. O roteiro prevê, para cada fase, entrevista, especificação, revisão e tickets. O dono escolheu:
- o modo automático, com as decisões recomendadas;
- a Fase 3 agora, mesmo com poucos dados;
- o Wikidata e a Wikipedia como fontes da Fase 4;
- tudo publicado no QA, com a promoção só quando ele pedir.

## Decisões

1. **Especificações curtas, uma por fase**: [fase-2.md](../fase-2.md), [fase-3.md](../fase-3.md) e [fase-4.md](../fase-4.md). Elas valem sobre a visão original em [especificacao.md](../especificacao.md), e a Fase 1 continua a base.
2. **Sem dado novo onde der.** Gêneros e integrantes vêm da consulta `artista` que já existe e está em cache. As durações vêm da consulta de faixas do Álbum. A vitrine do Perfil fica em `configuracoes`.
3. **Uma única mudança de esquema**: a tabela `rankings` (versão 2), porque o ranking editável é o único dado novo que não cabe nas tabelas atuais.
4. **Perfil num ícone do topo**, ao lado da engrenagem, para não apertar os links de texto entre 1000 e 1180px.
5. **Uma aba nova no Artista (Carreira)**, e não três. Prêmios, Participações e Estudo dividem um painel. O que nasce das notas do usuário (ranking, Melhores de, ramificações) fica na Jornada, onde a conclusão acontece.
6. **"Playlist Melhores de" vira uma lista de Minhas Músicas** até a Fase 10 trazer o Spotify conectado.
7. **Momentos de virada vêm das notas do usuário**, não de um texto, porque o artigo não marca viradas de forma confiável e as notas dão uma leitura própria.
8. **Uma issue por fase**, com a lista das entregas, e uma revisão de código por fase, para gastar menos.

## Consequências

Os gráficos da Fase 3 dependem das durações em cache. Na primeira visita, quem tem muitos discos espera a fila de 1 req/s, com progresso à vista. As participações dependem do MusicBrainz estar respondendo: quando ele recusa, a seção mostra o erro com "Tentar de novo", como as outras.
