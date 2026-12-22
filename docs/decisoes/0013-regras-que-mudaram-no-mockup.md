# 0013 — Regras que mudaram no mockup

8 dez 2026 · aceita

Ao desenhar o mockup da direção visual ([0012](0012-mockup-da-direcao-visual.md)), algumas regras da `fase-1.md` e da [0009](0009-status-e-marcadores.md) mudaram. Esta nota as reúne. O princípio da bio já foi atualizado no `CLAUDE.md` e no `PRODUCT.md`; as histórias da `fase-1.md` são atualizadas em cada entrega afetada, antes de implementá-la.

**Decisão:**

- **Situação no lugar de status e marcadores.** Um valor por álbum: Quero ouvir, Ouvindo, Ouvido ou Abandonado. Abandonado deixa de ser marcador e vira situação. Prioridade e Arquivado saem. Favorito vira o coração no cabeçalho do Álbum. Afeta as histórias 29, 70, 71, 73 e 79, a tabela `biblioteca` e o cálculo do próximo disco (F1-7, F1-8, F1-10). Ouvido continua calculado: um álbum com escuta é Ouvido, mesmo que a situação guardada seja Abandonado (decidido na F1-3, como na [0009](0009-status-e-marcadores.md)).
- **Ouvido abre o registro da escuta.** Marcar Ouvido pela primeira vez abre o diálogo da escuta (data, nota, resenha), que só grava em "Salvar escuta". Continua sem marcação automática.
- **Sua nota separada das escutas.** "Sua nota" é a opinião de agora e salva no toque; cada escuta tem sua própria data, nota e resenha, e pode ser editada ou apagada com Desfazer.
- **Reescutas já na Fase 1.** "Registrar reescuta" no Álbum, com o histórico de escutas.
- **Bio do artista na aba Biografia, sem trava.** A Visão geral mostra a ficha; a bio completa fica numa aba própria, que só abre se o usuário escolher. Muda o princípio "a bio do artista fica oculta até a primeira escuta" (CLAUDE.md, histórias 20 e 53, F1-6 e F1-11).
- **Notas do artista e do público.** O Álbum compara a sua nota com a da crítica e a do público (ListenBrainz), depois da escuta.
- **"Ouvindo agora" sai do Álbum.** O botão principal é Ouvir no Spotify; a tela Ouvindo agora (F1-13) fica para rever.
- **Início por fase.** Fase 1: Continue sua jornada, Quero ouvir e as suas resenhas. Fase 6: Talvez você goste, Saia da caixa, Lançamentos e Em alta. Fase 9: resenhas da comunidade.

**Descartado:** manter Prioridade e Arquivado como marcadores; manter a bio trancada até a primeira escuta; o botão "Ouvindo agora" no Álbum.
