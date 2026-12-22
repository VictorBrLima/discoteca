# 0032 — Início em duas colunas

21 dez 2026 · aceita

Com as entregas F1-1 a F1-15 no QA, o Início de quem já usa o app mostrava só "Continue sua jornada" e o Quero ouvir; com escutas e sem jornada, repetia a apresentação de quem nunca usou. A [0013](0013-regras-que-mudaram-no-mockup.md) já previa as suas resenhas no Início da Fase 1. O dono pediu o Início do mockup, no estilo do Musicboard: jornadas em cima e duas colunas embaixo.

**Decisão:**

- **Uma entrega nova, a F1-16.** Ela fecha a Fase 1 ([#48](https://github.com/VictorBrLima/discoteca/issues/48)).
- **Em cima, a seleção de jornadas.** Fica o "Continue sua jornada". Sem jornada em andamento, o título é "Jornadas completas" ou, com escutas e sem jornada, "Sua discoteca", com o botão "Buscar um artista".
- **À esquerda:** Quero ouvir, Suas últimas resenhas (as três mais novas, com o caminho para o Diário), Recomendados para você e as jornadas completas.
- **À direita, uma coluna de 320px:** o botão "Registrar uma escuta", Em alta na semana e Lançamentos dos seus artistas. Ela rola com a página até o fim dela aparecer e então para, até o fim do Início. Abaixo de 1000px, a coluna desce para o fim e o botão sobe para logo depois das jornadas.
- **Registrar uma escuta:** um diálogo com um campo que acha o álbum pela mesma busca do topo. Ao escolher, abre o registro de escuta de sempre (reescuta, se o disco já foi ouvido), sem sair do Início.
- **Recomendados, versão simples:** até três artistas de referência, tirados das 20 escutas mais novas (primeiro os de nota 4 ou mais; sem nota alta, os ouvidos por último). Os parecidos de cada um vêm do ListenBrainz Labs, sem os artistas que a pessoa já tem em escutas, jornadas e Quero ouvir. São seis, um de cada referência por vez, cada um com o álbum mais ouvido no ListenBrainz e "Porque você ouviu …".
- **Em alta na semana:** os cinco álbuns e os cinco artistas mais ouvidos da semana no ListenBrainz, só os que têm id no MusicBrainz. O cache vale 12 horas.
- **Lançamentos dos seus artistas:** os álbuns dos últimos 120 dias de até 25 artistas (das jornadas e das escutas), pela busca do MusicBrainz, até 100 resultados. Ficam de fora ao vivo, coletâneas e remixes, que também são Album no MusicBrainz; os cinco mais novos aparecem. Um álbum cadastrado só com o ano não entra na janela de datas.
- **Sem nada registrado, continua "Disco por disco".** Na Fase 8, essa apresentação vira a última página das boas-vindas depois do cadastro, que entra no Roteiro.
- **Topo:** o link "Início" aparece a partir de 1000px. Abaixo disso ele tiraria espaço da busca, e o logotipo leva ao Início.

**Medido em 21 dez 2026:**

- **Lançamentos globais:** dos 2.433 álbuns do último mês no ListenBrainz ("fresh releases"), só 16 tinham escuta, o primeiro de uma banda pouco ouvida. A lista inteira pesa mais de 1 MB. Por isso os lançamentos são os dos seus artistas.
- **Em alta:** o ranking da semana vem dominado pelo k-pop, como na aba Músicas ([0031](0031-aba-musicas.md)). Itens sem id no MusicBrainz ficam de fora.

**Fica para depois:**

- Fase 6: seguir artistas, Por vir, lançamentos e Em alta por país, "Talvez você goste" e "Saia da caixa".
- Fase 9: a timeline. O título dela vai no alto da coluna e leva à página da timeline, como no Musicboard; o botão de registrar fica acima dela.

**Consequências:**

- **Dados das listas:** o Início passa a pedir dados ao ListenBrainz, ao ListenBrainz Labs e ao MusicBrainz, sempre por `cliente.obter`, com cache. Sem rede, cada bloco diz que não deu e o resto continua.
- **Resultado novo a cada visita:** Em alta muda a cada 12 horas, e as recomendações mudam conforme as notas.
