# Discoteca — especificação do app

Dec 6, 2026 · @izabelle

## Visão geral

A Discoteca é um diário de escuta guiado: você percorre a obra de um artista, ou a história de um gênero, na ordem em que foi lançada, avalia cada disco e guarda as faixas que marcaram. O Spotify serve só para ouvir; tudo o que é seu (notas, resenhas, favoritas, progresso) fica na Discoteca.

Princípios que guiam as decisões:

- **Ordem de lançamento original, sempre.** Remasters e reedições ficam agrupados dentro do disco original e nunca bagunçam a linha do tempo.
- **Discos oficiais por padrão.** Singles, coletâneas, ao vivo e remixes aparecem só quando você liga o filtro.
- **Um toque leva ao álbum certo no Spotify.** Link direto para a edição original, nunca uma busca.
- **Seus dados são seus.** Backup exportável e nenhuma dependência de rede social.
- **Nada de marcação automática.** Você marca o que ouviu; o app só registra.

O que diferencia a Discoteca do Musicboard e do Letterboxd: a jornada cronológica com progresso, as jornadas por gênero, a comparação da sua nota com a crítica e os prêmios de cada disco.

## Funcionalidades por tela

O app tem sete telas, e as de Artista e Álbum se dividem em abas. Boa parte já existe no protótipo discoteca.html; o que é **novo** está marcado.

| Tela | O que tem | Situação |
| --- | --- | --- |
| Início | Busca de artistas; **Em alta** (artistas e discos mais ouvidos da semana, no Brasil e no mundo); **Lançamentos** (discos novos da semana e dos artistas das suas jornadas); **Recomendações** a partir dos artistas que você avaliou bem; jornadas em andamento; Quero ouvir; trilhas de gênero em destaque | Protótipo + novos |
| Artista › Visão geral | Ficha (origem, início, integrantes atuais e ex, gêneros, bio); estatísticas; **Primeiras impressões** (5 faixas mais ouvidas e álbum mais popular); jornada com “próximo álbum”; artistas relacionados | Protótipo + novo |
| Artista › Discografia | Linha do tempo com capas, selos de tipo e filtros; visão alternativa em blocos por tipo | Protótipo + novo |
| Artista › Participações | **Feats:** faixas e discos de outros artistas em que ele aparece, em ordem cronológica | Novo |
| Artista › Prêmios | **Prêmios e indicações da carreira** (Grammy, Brit Awards, Hall da Fama…) e de cada disco | Novo |
| Artista › Estudo | Liberado ao completar a jornada: fases da carreira, influências, contexto e legado | Novo |
| Álbum | Capa, data original, tipo; ouvido, curtir, Quero ouvir; **seletor de edição** (Original, Remaster, Edição especial) que troca o link do Spotify e as faixas; nota em meia estrela; resenha; você × crítica; prêmios; faixas com ♥ | Protótipo + novo |
| Álbum › Estudo | Liberado depois da sua nota: o que o artista buscou com o disco, contexto da época, gravação, recepção e impacto | Novo |
| Álbum › Faixas | Nota por faixa opcional (0,5 a 5); distribuição das suas notas de faixa; faixas mais populares (Last.fm) como guia | Novo |
| Minhas Músicas | Toda faixa curtida (♥) entra aqui e, ao mesmo tempo, nas suas **Músicas Curtidas do Spotify**; descurtir remove dos dois. Ordem cronológica por artista ou por nota da faixa; copiar lista | Protótipo + novo |
| Faixa › botão + | O **+** ao lado de cada faixa abre suas listas: escolha uma (ex.: “Melhores do Rock”) ou crie uma nova na hora. Uma faixa pode estar em várias listas | Novo |
| Listas | Listas de faixas ou de álbuns (“Melhores do Rock”, “Ranking da discografia do Radiohead”), ordenáveis, com comentário por item. Dentro da lista, o botão **Criar playlist no Spotify**; depois de criada, ele vira **Atualizar playlist** e sincroniza as mudanças | Novo |
| Diário | Registro por data com nota e trecho da resenha; retrospectiva por ano; distribuição das notas | Protótipo |
| Perfil | 5 álbuns favoritos; estatísticas (horas ouvidas, décadas e gêneros mais ouvidos, artistas completos); backup | Novo |

## Jornada por artista

O melhor método é um disco por vez, em ordem, com a sua nota dada antes de ver a da crítica. Assim você ouve a evolução do artista como ela aconteceu e forma opinião própria.

Ao começar um artista, você escolhe o tamanho da jornada:

| Modo | O que entra | Para quem |
| --- | --- | --- |
| Essencial | Só álbuns de estúdio | Primeiro contato ou discografias longas |
| Completo | Estúdio + EPs + ao vivo oficiais | Artista que você já gosta |
| Arqueólogo | Tudo, inclusive singles, demos e raridades | Fã completista |

**Primeiras impressões.** Acima da jornada ficam as 5 faixas mais ouvidas e o álbum mais popular do artista, como no Spotify. Servem de degustação antes de encarar a discografia inteira e ajudam a descobrir se o estilo te agrada.

Cada disco segue o mesmo ritual, acompanhado pelo modo “Ouvindo agora”:

1. **Contexto em 30 segundos.** Ano, formação naquele momento e o que mudou desde o disco anterior.
2. **Escuta inteira, sem pular.** A lista de faixas fica aberta: você marca com ♥ as faixas que mais gostou enquanto ouve e, se quiser, dá nota a elas.
3. **Nota ao terminar.** A nota da crítica fica escondida até você avaliar, para não influenciar.
4. **Revelação.** Sua nota × crítica, prêmios e o próximo disco da jornada.
5. **Estudo do disco.** Um texto para ler depois de ouvir: o que o artista queria com o álbum, o contexto da época, como foi gravado, como foi recebido e o impacto que teve.

Ao completar a discografia, o app libera o **Estudo do artista** (fases da carreira, influências, momentos de virada e legado) e gera três coisas a partir das suas notas: o ranking da discografia (como lista editável), a playlist “Melhores de \[artista\]” com as faixas ♥ e uma sugestão de ramificações (carreiras solo e projetos paralelos, como Thom Yorke e The Smile no caso do Radiohead).

Os estudos usam o mesmo formato da jornada por gênero, então cada artista completo funciona como um capítulo de estudo sobre música.

## Jornada por gênero

Cada gênero vira uma trilha curada: décadas em ordem, os subgêneros que surgiram em cada uma e de 1 a 3 discos-chave por artista, cada um com uma linha explicando por que importa. A subjetividade fica controlada de três formas: a trilha cita de onde veio cada escolha, você pode editar, adicionar e remover itens, e cada disco é uma porta de entrada para a jornada completa daquele artista.

Como uma trilha funciona:

- **Estrutura:** gênero › década › subgênero › artista › disco-chave, com progresso por década e no total.
- **Ramificação:** gostou de um disco? “Aprofundar” abre a jornada daquele artista sem perder o lugar na trilha.
- **Curadoria:** as trilhas são arquivos de dados editáveis, montados a partir de artigos da Wikipedia sobre cada gênero, rankings como os 500 maiores álbuns da Rolling Stone e os mais bem avaliados por ano no AOTY e no RYM.
- **Trilhas iniciais sugeridas:** Hard Rock, Rock alternativo, Metal, Hip-hop, Rap Nacional, Eletrônica, Jazz, MPB, Pop Nacional, Funk Brasileiro e Rock brasileiro.

As trilhas brasileiras (Rap Nacional, Funk Brasileiro, Pop Nacional, MPB e Rock brasileiro) têm menos dados no MusicBrainz e no Wikidata, então dependem mais de curadoria manual e de fontes em português. Vale começar por uma trilha internacional, como Hard Rock ou Rock alternativo, para validar o formato, e depois fazer uma brasileira.

Exemplo de trilha, Rock alternativo (rascunho para validar o formato):

| Década | Subgênero | Disco-chave |
| --- | --- | --- |
| 1980 | College rock | R.E.M. — Murmur (1983) |
| 1980 | Indie britânico | The Smiths — The Queen Is Dead (1986) |
| 1980 | Noise rock | Sonic Youth — Daydream Nation (1988) |
| 1980 | Rock alternativo | Pixies — Doolittle (1989) |
| 1990 | Grunge | Nirvana — Nevermind (1991) |
| 1990 | Shoegaze | My Bloody Valentine — Loveless (1991) |
| 1990 | Britpop | Blur — Parklife (1994) |
| 1990 | Art rock | Radiohead — OK Computer (1997) |
| 2000 | Garage revival | The Strokes — Is This It (2001) |
| 2000 | Post-punk revival | Interpol — Turn On the Bright Lights (2002) |
| 2000 | Indie rock | Arcade Fire — Funeral (2004) |
| 2010 | Indie rock | Arctic Monkeys — AM (2013) |
| 2010 | Psicodelia | Tame Impala — Currents (2015) |
| 2020 | Post-punk | Fontaines D.C. — A Hero’s Death (2020) |
| 2020 | Indie rock | boygenius — the record (2023) |

No app, cada linha vira um cartão com capa, a linha de contexto e o botão do Spotify; a trilha mostra as décadas como uma linha do tempo horizontal.

## Melhorias de qualidade de vida

As de maior impacto são o modo Ouvindo agora, o app instalável no celular e o “continuar de onde parei”; o resto pode entrar aos poucos.

**Durante a escuta**

- **Ouvindo agora:** tela focada no disco atual, faixas grandes, ♥ e nota por faixa com um toque, tela sempre acesa.
- **Continuar de onde parei:** o próximo disco de cada jornada aberta fica no topo do Início.
- **Tempo restante:** duração de cada disco e quanto falta na jornada (“faltam 6 discos, cerca de 5 h”).
- **Abrir direto no app do Spotify** no celular, em vez do navegador.

**Registro**

- **Desfazer:** todo “ouvido”, ♥ ou nota mostra um aviso com Desfazer por alguns segundos.
- **Data retroativa:** marcar que ouviu ontem ou na semana passada.
- **Re-escutas:** ouvir de novo gera uma nova entrada no diário, e a nota pode mudar com o tempo.
- **Tags pessoais:** marcadores livres como “pra pedalar” ou “domingo de manhã”, que viram filtros e playlists.
- **Fila do Quero ouvir:** ordem arrastável e prioridade.

**Dados**

- **Funciona offline:** discografias já carregadas ficam salvas no aparelho.
- **Alerta de lançamentos:** aviso quando um artista das suas jornadas lança disco novo.
- **Importar e exportar:** backup completo em JSON e planilha CSV; importar notas do AOTY, que exporta suas avaliações em CSV.
- **Busca nas suas resenhas** e no diário.

**Interface**

- **Instalável no celular (PWA):** ícone na tela inicial, abre em tela cheia, sem loja de apps.
- **Cores da capa:** o fundo da ficha do álbum assume a cor dominante da capa.
- **Modo compacto** da discografia para artistas com dezenas de lançamentos.
- **Atalhos de teclado no PC:** espaço marca ouvido, números de 1 a 5 dão nota.
- **Cartão para compartilhar:** gera uma imagem com capa, nota e trecho da resenha, ou com o ranking da discografia.

## Fontes de dados e arquitetura

O MusicBrainz é a espinha dorsal, porque separa disco original de reedição e guarda o link do Spotify de cada edição; as outras fontes completam o que ele não tem.

| Fonte | Fornece | Limitação |
| --- | --- | --- |
| MusicBrainz | Discografia, tipos, datas originais, edições, faixas, integrantes, participações (feats), link do Spotify | 1 requisição por segundo; alguns discos sem link do Spotify |
| Cover Art Archive | Capas | Discos obscuros podem vir sem capa |
| Wikidata | Prêmios e indicações (carreira e disco), notas da crítica, influências | Cobertura fraca fora dos discos conhecidos e no cenário brasileiro |
| Wikipedia | Bio do artista e base dos estudos (contexto, gravação, recepção, legado) | Prefere português, cai para inglês |
| Last.fm | Em alta (Brasil e mundo), faixas mais ouvidas, artistas relacionados e recomendações | Precisa de chave gratuita |
| ListenBrainz | Lançamentos da semana | Cobertura menor que a dos grandes serviços |
| Spotify | Ouvir; criar e atualizar playlists (listas e Curtidas da Discoteca) | Exige login com sua conta e Spotify Premium; desde fevereiro de 2026, apps em Modo de Desenvolvimento têm até 5 usuários e menos endpoints |
| Claude (opcional) | Não usado por enquanto: os estudos vêm direto da Wikipedia | Custo por uso da API; os estudos ficam salvos para não gerar de novo |

**Onde o app roda:** um site estático no GitHub Pages da conta VictorBrLima, instalável no celular como PWA. Não há servidor nem custo.

**Onde ficam seus dados:** no navegador (IndexedDB), com backup exportável. O limite é que PC e celular não se sincronizam sozinhos; para isso, uma fase futura adiciona um banco gratuito na nuvem (como o Supabase) com login.

**Playlist no Spotify:** o login usa o fluxo PKCE, que roda direto no navegador com o Client ID do seu app de desenvolvedor, sem expor segredo. O código do SpotifyUpdate2Playlists pode ser reaproveitado na lógica de criar e atualizar playlists.

## Fases de desenvolvimento

A ordem prioriza o que você vai usar todo dia: primeiro a jornada por artista redonda, depois a coleção, os gêneros e, por último, o que depende de login e nuvem.

&#91;embedded content: fases de desenvolvimento · 4 entregas\]

Cada fase termina com o app publicado e usável; a Fase 1 parte do protótipo discoteca.html que já existe.

Em 2026-12-06 a Fase 1 foi dividida em Fase 1 (substituir o protótipo) e Fase 1.5 (crítica, estudos, Ouvindo agora, Diário e PWA); ver [docs/decisoes/0004-fases.md](decisoes/0004-fases.md).

**Pontos em aberto**

- [x] A sincronização entre PC e celular é importante já na Fase 1? Pode ser feita por último e começamos pelo computador.
- [x] Nota por faixa obrigatória ou opcional durante a escuta? Opcional

* [x] Os estudos de disco e de artista usam só o texto da Wikipedia
* [x] Framework: React, decidido por ser o mais usado no mercado.

## Organização no Claude Code

O projeto já passou do tamanho de um único arquivo HTML, então o próximo passo é um repositório no GitHub (VictorBrLima/discoteca) trabalhado com o Claude Code. Este documento vira a referência que o Claude Code lê antes de cada tarefa.

**Tecnologia:** Vite + TypeScript, React, Dexie para o IndexedDB, Vitest para testes e publicação automática no GitHub Pages por GitHub Actions.

**Estrutura de pastas**

```text
discoteca/
  CLAUDE.md            resumo do projeto, regras e comandos
  docs/
    especificacao.md   este documento exportado
    decisoes.md        registro curto de cada decisão tomada
  src/
    api/               musicbrainz, wikidata, wikipedia, lastfm, listenbrainz, spotify
    db/                jornadas, notas, favoritas, listas, estudos
    telas/             inicio, artista, album, favoritas, listas, diario, perfil
    componentes/       capa, estrelas, selo de tipo, faixa
  dados/trilhas/       uma trilha de gênero por arquivo JSON
  prototipo/           discoteca.html, como referência visual
  tests/fixtures/      respostas gravadas das APIs para testar sem rede
```

**Fluxo de trabalho**

1. Criar o repositório com o CLAUDE.md, a especificação e o protótipo.
2. Abrir uma issue no GitHub por funcionalidade da tabela, agrupadas por fase.
3. Para cada issue: pedir ao Claude Code um plano, revisar, deixar implementar com testes e abrir um pull request.
4. Testar cada pull request no navegador antes de juntar, e anotar em decisoes.md o que mudou de rumo.

O CLAUDE.md deve dizer, em poucas linhas: o objetivo do app, os princípios da Visão geral, os comandos (rodar, testar, publicar), que toda chamada de API passa pelo cache de src/api e respeita o limite do MusicBrainz, e que textos da interface ficam em português.
