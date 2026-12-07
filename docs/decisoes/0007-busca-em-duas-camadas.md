# 0007 — Busca em duas camadas

6 dez 2026 · aceita

A busca precisa parecer instantânea: sem mínimo de letras e sem espera visível. O MusicBrainz sozinho não sustenta isso: medido em 6 dez 2026, cada busca levou de 0,5 s a 1,2 s, metade das tentativas voltou “servidor ocupado” (503), e o limite é de 1 req/s.

**Decisão:**

- **Camada local, desde a primeira letra:** índice embutido com cerca de 1000 artistas, 1000 álbuns e 1000 músicas mais ouvidos (gerado por script a partir dos rankings do ListenBrainz, ~150–300 KB), somado aos dados do usuário (jornadas, escutas, ♥, buscas anteriores). Tolerante a erros de digitação e acentos.
- **Camada MusicBrainz, logo depois:** pausa de ~0,2 s, só a aba ativa, só o texto mais recente (buscas antigas descartadas da fila). Resultados entram abaixo dos locais, sem deslocá-los.
- **Abas** Artistas (padrão) | Álbuns | Músicas. Os itens do usuário vêm primeiro.
- **Músicas:** uma linha por música, com subtítulo “álbum original • artista”; versões originais antes, ordenadas por popularidade do ListenBrainz (consulta em lote, sem chave); ao vivo, remix, demo e regravações escondidos. Clicar abre o álbum original com a faixa destacada.

O índice embutido é uma entrega própria (F1-4), separada da tela de busca (F1-5). Na revisão da Fase 1 ([0010](0010-decisoes-da-revisao-da-fase-1.md)), a aba Músicas passou para depois do marco, como F1-15; a Fase 1 tem 15 entregas.

**Descartado:** mínimo de 3 letras com espera de meio segundo (pouco fluido); buscar os três tipos no MusicBrainz a cada pausa (3 s de fila); selo de faixa explícita (o MusicBrainz não tem o dado).

**A verificar na F1-4:** os rankings gerais de artistas e de músicas do ListenBrainz devolveram uma página anti-robô quando chamados pela linha de comando (o de álbuns funcionou); o script do índice precisa confirmar o acesso.
