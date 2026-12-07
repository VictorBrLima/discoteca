# 0010 — Decisões da revisão da Fase 1

6 dez 2026 · aceita

Tomadas na revisão de `fase-1.md` pelo `/egm:egm-review`, nas Etapas 7 e 9 (relatórios em `docs/revisoes/fase-1/`).

- **Disco original:** é o primeiro lançamento de cada álbum de estúdio, sem versões deluxe, ao vivo ou remaster. Substitui o termo “disco oficial”, que se confundia com o status “Official” do MusicBrainz. É o padrão da discografia e da aba Álbuns da busca.
- **Opinião primeiro vale para tudo:** além de notas da crítica, prêmios, estudo e “Na época”, a bio do artista também fica oculta, até a primeira escuta de um disco dele. Cada item se revela por um pop-up de confirmação, e a configuração “Sempre mostrar a crítica” libera tudo.
- **Jornada:** discos Abandonados ou Arquivados são pulados na escolha do próximo disco e continuam no total do modo.
- **Músicas na busca:** regravações do próprio artista aparecem depois das originais; ao vivo, remix, demo e regravações de outros artistas ficam escondidos.
- **♥ entre edições:** o ♥ fica na gravação clicada e aparece em qualquer edição com a mesma gravação; sem ela, casa pelo título normalizado. Minhas Músicas mostra todos os ♥, inclusive de faixas bônus.
- **Dados:** cada registro guarda um retrato para exibição, que entra no backup. Registros que se repetem têm UUID; os que existem um por item usam o ID do MusicBrainz como chave; todos têm datas de criação e alteração. Marcas de exclusão ficam para a Fase 8.
- **Backup:** a exportação passa para a F1-7, com pedido de armazenamento persistente; a importação e o lembrete ficam na F1-14.
- **Aba Músicas da busca:** passa para depois do marco, como F1-15; suas regras são decididas no planejamento dessa entrega.
- **Reedição:** a F1-3 migra a regra atual com testes; a correção da pendência #2 entra antes da F1-9, a primeira entrega que mostra o aviso de link.
- **Numeração:** entregas da Fase 1 são F1-1 a F1-15; “#n” é sempre issue do GitHub.

**Descartado:** aceitar que a bio vaze a opinião da crítica; Metacritic e sites parecidos como fonte de notas (sem API pública aberta).
