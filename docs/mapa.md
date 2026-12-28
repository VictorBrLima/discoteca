# Mapa: onde está cada coisa

Consulte aqui antes de procurar no repositório. Ache a linha da área, abra só os arquivos dela e, nos documentos longos, só a seção indicada (`grep -n '^#' arquivo` dá as linhas). O que muda a cada dia não está aqui: `npm run situacao` mostra os PRs, os testes e a publicação.

## Por área do app

Os caminhos partem de `src/`. Os testes espelham as pastas em `tests/`; os números são notas de [decisoes/](decisoes/). As rotas estão todas em `src/rotas.tsx`.

| Área | Telas | Regras e dados | Especificação e decisões |
| --- | --- | --- | --- |
| Início | `telas/Inicio.tsx`, `telas/DiscoDaVezNoInicio.tsx` (o alto no celular), `telas/ColunaDoInicio.tsx` e os blocos soltos em `telas/` | `dominio/inicio.ts`, `dados/discosRecomendados.ts` | fase-1 "Início"; 0032, 0043, 0051, 0074, 0076, 0095 |
| Início sem conta | `telas/apresentacao/` (`rolagem.ts` guia as cenas; os exemplos, em `exemplos.ts`) | | 0069, 0073, 0082 |
| Abertura do app instalado, e o Início dele sem conta | `telas/abertura/` (`useAbertura.ts` diz quando aparece e conclui depois do login; `animacao.ts` move a marca; as telas, em `conteudo.ts`) | `conta/intencao.ts` | 0105 |
| Busca e página de resultados | `componentes/busca/` (`useMistura.ts` junta os tipos), `telas/busca/` | `dominio/{busca,relevancia,descricaoDoArtista,descricoesProntas}.ts`, `api/indice.ts` | fase-1 "Busca"; 0007, 0031, 0075, 0078, 0084, 0093, 0097, 0098, 0103 |
| Artista | `telas/artista/` (o alto em `CabecalhoDoArtista.tsx`; no celular, `CabecalhoNoCelular.tsx`) | `dominio/{artista,discografia,biografia,carreira}.ts` | fase-1 "Artista", fase-4; 0017, 0023, 0041, 0046, 0052, 0054, 0057, 0095 |
| Jornada | `telas/artista/{Jornada,DiscoEntreOsVizinhos,SuaJornada,EscolhaDoModo}.tsx`, `telas/album/JornadaDoAlbum.tsx` | `dominio/jornada.ts`, `dados/consultasDaJornada.ts` | fase-1 "Jornada"; 0021, 0040, 0050, 0051, 0056, 0095 |
| Jornadas criadas pela pessoa | `telas/jornadas/` (`GradeDaOrdem.tsx` tem o arrastar), `telas/jornadasDoInicio.ts` | `dominio/jornadasProprias.ts`, `dados/consultasDasJornadasProprias.ts` | 0089 |
| Jornadas para todos: na busca, no artista e as denúncias | `telas/artista/JornadasComOArtista.tsx`, `telas/jornadas/JornadaDoLink.tsx`, `telas/correcoes/Denuncias.tsx` | `telas/jornadas/useJornadasPublicas.ts`, `conta/{jornadas,supabaseJornadas}.ts`, `supabase/jornadas.sql` | 0110 |
| Link, cartaz e página sem conta das jornadas | `telas/jornadas/{CompartilharJornada,JornadaDoLink,PaginaDaJornada}.tsx`, `cartazDaJornada.ts` | `conta/{jornadas,supabaseJornadas}.ts`, `supabase/jornadas.sql` | 0107 |
| Álbum | `telas/album/` | `dominio/{edicoes,faixas,fichaDoDisco,ondeOuvir}.ts`, `dados/consultasDoAlbum.ts`, `servicoDeOuvir.ts` | fase-1 "Álbum"; 0020, 0024, 0046, 0047, 0055, 0064, 0074, 0079, 0086, 0091, 0096, 0097, 0102 |
| Crítica, estudo, "Na época" | `telas/album/{Critica,Estudo,NaEpoca}.tsx` | `dominio/{critica,estudo,epoca}.ts`, `dados/opiniao.ts` | fase-1 "Opinião primeiro"; 0013, 0027, 0028 |
| Nota, escuta, resenha, ♥ | `componentes/{SuaNota,Estrelas,DialogoDeEscuta,MenuDeSituacao}.tsx` | `dados/registro.ts`, `dominio/registro.ts` | fase-1 "Registro"; 0003, 0009, 0019, 0045, 0047, 0058, 0082 |
| Ouvindo agora | `telas/ouvindo/` | `dominio/faixas.ts` | 0029, 0047, 0048, 0095, 0097, 0102 |
| Topo, barra do celular e registro de escuta | `componentes/{Layout,MenuDoPerfil,RegistrarUmDisco,RegistrarEscuta,DialogoDeEscuta}.tsx`, `componentes/useCelular.ts` | `dominio/naSuaVez.ts` | 0019, 0032, 0082, 0093, 0096, 0097, 0111 |
| Biblioteca (as quatro abas em `DaBiblioteca.tsx`), Diário | `telas/biblioteca/`, `telas/diario/` | `dominio/{biblioteca,diario}.ts` | 0026, 0030, 0093, 0098 |
| Músicas e listas (abas da Biblioteca) | `telas/musicas/` (pôr na lista, em `adicionar/`) | `dados/consultasDasListas.ts`, `dominio/{colecoes,musicas}.ts` | 0025, 0065, 0083, 0090, 0092, 0098 |
| Perfil, Números | `telas/perfil/`, `telas/numeros/` | `dominio/{perfil,numeros}.ts` | fase-2, fase-3; 0065, 0075 |
| Trilhas | `telas/trilhas/` | `dados/trilhas/`, `dominio/trilhas.ts` | fase-5; 0034, 0044, 0059, 0075, 0084, 0095 |
| Buscar (a página, em `/explorar`), gênero, década | `telas/explorar/` | `dominio/explorar.ts`, `dados/explorar.json`, `public/paginas/` | 0058, 0067, 0074, 0082, 0093, 0098 |
| Novidades, Em alta | `telas/novidades/` | `dominio/novidades.ts`, `scripts/em-alta/` | fase-6; 0035, 0075, 0098, 0104, 0106 |
| App instalável, avisos | `telas/{AppEAvisos,ConviteParaInstalar}.tsx`, `componentes/useAtalhoDoIcone.ts` | `pwa/`, `sw.ts`, `api/{conexao,salvos}.ts`; o manifesto em `vite.config.ts` | fase-7; 0036, 0099 |
| Banco do navegador que não responde | `componentes/BancoParado.tsx` | `dados/vigiaDoBanco.ts` | 0109 |
| Configurações | `telas/{Configuracoes,SecaoDasConfiguracoes}.tsx`; cada seção na sua área | `dados/opiniao.ts`, `tema.ts` | 0053, 0087 |
| Conta e sincronização | `telas/conta/` | `conta/`, `dados/sincronizacao.ts` | fase-8; 0018, 0037, 0060, 0070 |
| Comunidade | `telas/comunidade/`, `telas/album/{ComunidadeDoDisco,ConversaDoDisco}.tsx` | `conta/{comunidade,conversa}.ts`, `supabase/` | fase-9; 0038, 0065, 0068, 0074 |
| Correções | `telas/correcoes/` | `conta/correcoes.ts`, `dominio/correcoes.ts` | [correcoes.md](correcoes.md); 0063 |
| Completar o artista | `telas/completar/`, `telas/artista/ConviteParaCompletar.tsx` | `dominio/completarArtista.ts`, `telas/artista/useFaltasDoArtista.ts` | [correcoes.md](correcoes.md); 0088 |
| Spotify conectado | `telas/SpotifyNasConfiguracoes.tsx` | `spotify/`, `dados/spotify.ts`, `dominio/curtidas.ts` | fase-10, [spotify.md](spotify.md); 0039, 0042 |
| Trazer notas de outros sites | `telas/importar/` | `dominio/{importacao,csv}.ts`, `dados/trazerNotas.ts` | 0066 |
| Compartilhar, endereços, prévia | `telas/album/{CompartilharDisco.tsx,desenharCartaz.ts}` | `dominio/cartaz.ts`, `enderecos.ts`, `scripts/previa/` | 0061 (substitui a 0002), 0062, 0094 |
| Privacidade, Regras, De onde vêm os dados | `telas/sobre/` | `api/erros.ts` (as mensagens de falha) | 0070 |
| Backup | `telas/ImportarBackup.tsx` | `dados/{backup,validarBackup}.ts` | fase-1 "Diário e backup"; 0030 |
| Telas sob demanda, falha ao abrir | `telas/NaoAbriu.tsx`, `telas/apresentacao/porDemanda.ts` | `rotas.tsx` | 0071 |
| Fontes externas e cache | | `api/`, `dominio/datasCorrigidas.ts` | fase-1 "Camadas"; 0004, 0014, 0022, 0072 |
| Catálogo no servidor | `componentes/{Capa.tsx,useCapa.ts}` | `api/{catalogo,capas,pacote}.ts`, `supabase/catalogo.sql`, `scripts/funcao-catalogo/` (a função; `npm run gerar-funcao`) | 0077 |
| Foto do artista | `componentes/{FotoEnquadrada,FotoDoArtista,FotoComoLP,FotoNaFaixa}.tsx` | `componentes/enquadramento.ts`, `dados/enquadramentos.json` | 0076, 0081, 0095 |
| Discos da Apple, primeira visita | `componentes/{Capa,SeloDaApple,EscolhendoODisco}.tsx`, `telas/album/DiscoQueEntrou.tsx` | `api/{apple,comLoja}.ts`, `dominio/loja.ts`, `dados/discosQueEntraram.ts` | 0080 |
| Visual | `index.css`, `componentes/` | `tema.ts` | [DESIGN.md](../DESIGN.md), a seção do componente; 0108 (nomes em duas linhas) |

## Por tarefa

| Tarefa | Onde |
| --- | --- |
| Ver PRs, testes e publicação do QA e da produção | `npm run situacao` |
| Tirar capturas de uma tela e ver se algo passa da largura | `npm run capturar -- /rota`; opções no topo de `scripts/capturar.mjs` |
| Escrever uma regra ou um teste | [CODING_STANDARDS.md](../CODING_STANDARDS.md), a seção do assunto |
| Gravar uma resposta de API para teste | `scripts/gravar-fixture.mjs` |
| Mexer no servidor | `supabase/*.sql`, `bash scripts/testar-sql.sh`; o passo a passo do painel em [conta-no-supabase.md](conta-no-supabase.md) |
| Conferir as trilhas no MusicBrainz | `scripts/resolver-trilhas.mjs` |
| Pôr no centro o rosto de fotos novas de artistas | `scripts/enquadrar-fotos.py` (Python; perto de uma foto por segundo) |
| Refazer as imagens da instalação e os ícones dos atalhos | `scripts/imagens-do-app.mjs` |
| Refazer as páginas de gênero e década | `scripts/gerar-explorar.mjs` (perto de meia hora) |
| Entregar: commit, PR, revisão, segredos | [passagem-de-sessao.md](passagem-de-sessao.md) |

## Documentos longos ou antigos

- `docs/fase-1.md` (77 KB) e `DESIGN.md` (54 KB) somam perto de 40 mil tokens: leia por seção.
- `docs/especificacao.md`, `docs/setup-inicial.md`, `docs/revisoes/` e `prototipo/` são o histórico do começo do projeto. Abra só se a tarefa for sobre eles.
