# 0015 — Regras da F1-3 que divergem do protótipo

8 dez 2026 · aceita

A `fase-1.md` manda migrar as regras de domínio do protótipo. Na F1-3, cinco pontos ficaram diferentes de propósito. Esta nota é a decisão de onde a migração desvia e por quê.

**Decisão:**

- **Link do Spotify mais rígido** (`normalizarLinkSpotify`). O link precisa começar no endereço do Spotify (`open.spotify.com`, com ou sem `https://`) e o ID precisa ter exatamente 22 caracteres. O `cleanSpotify` aceitava `exemplo.com/open.spotify.com/album/…` e cortava um ID de 23 caracteres para 22, gerando o link de outro álbum. O link de compartilhar do Spotify não usa `www` nem traz texto antes, então colar o link copiado continua funcionando.
- **Com dois links do Spotify na mesma edição, vale o primeiro** (`linkDaEdicao`). O protótipo ficava com o último porque sobrescrevia. A ordem do MusicBrainz é estável, e no OK Computer o primeiro é o álbum mais conhecido.
- **Nota da crítica que dá `NaN` ou fica fora de 0 a 100 é descartada** (`notaDe0a100`). O `normScore` devolvia `NaN` para "1.2.3/5" e 120 para "6/5", e os dois entravam na média.
- **As cores do gradiente da capa gerada ficam no componente.** A F1-3 migra as iniciais e a matiz (`initials`, `hue`), com os mesmos valores do protótipo. O `cover` também definia as cores (`hsl(h 45% 30%)` → `hsl(h+50 50% 45%)`), mas cor é visual e segue o `DESIGN.md`.
- **Um álbum com escuta é Ouvido mesmo na situação Abandonado.** Registrado na [0013](0013-regras-que-mudaram-no-mockup.md).

**Descartado:** copiar as expressões e as cores do protótipo sem mudança. As três primeiras aceitariam dados errados em silêncio; a quarta prenderia a capa a um visual anterior ao `DESIGN.md`.
