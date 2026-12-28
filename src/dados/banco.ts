// O banco do usuário (fase-1.md, Dados do usuário): tudo o que o usuário
// registra fica aqui, num banco separado do cache das APIs. O nome muda por
// ambiente (decisão 0011). Cada mudança de esquema é uma versão nova do Dexie,
// com teste.

import Dexie, { type EntityTable, type Transaction } from 'dexie'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import type { Modo } from '../dominio/tipos'

/** Cópia do álbum para exibir sem rede; a fonte continua o MusicBrainz. */
export interface RetratoDeAlbum {
  albumId: string
  titulo: string
  artista: string
  artistaId: string
  /** Ano do primeiro lançamento; null quando o MusicBrainz não tem data. */
  ano: number | null
  /**
   * A data do primeiro lançamento, parcial ou completa (decisão 0025).
   * Ausente nos registros de antes da F1-9b: vale o ano.
   */
  data?: string | null
}

/** Cópia da faixa para exibir sem rede. */
export interface RetratoDeFaixa {
  titulo: string
  /** O disco e a faixa nele: "2.5" é a quinta do disco 2. */
  posicao: string
  album: RetratoDeAlbum
}

/**
 * 0,5 a 5 em passos de 0,5; "sem nota" é a ausência do campo. O 0 só existe em
 * nota de antes da decisão 0045.
 */
export type Nota = number

export interface Escuta {
  id: string
  albumId: string
  /**
   * O dia da escuta, AAAA-MM-DD, nunca no futuro. Ausente quando o usuário já
   * conhecia o disco e não sabe o dia (decisão 0051).
   */
  data?: string
  nota?: Nota
  /** Sem limite de tamanho (decisão 0058). */
  resenha?: string
  retrato: RetratoDeAlbum
  criadoEm: string
  alteradoEm: string
}

export type ModoDaJornada = Modo

export interface Jornada {
  artistaId: string
  /** O nome do artista. */
  nome: string
  modo: ModoDaJornada
  inicio: string
  /**
   * Todos os discos do artista, de todos os tipos, para calcular o próximo e
   * o progresso sem rede (decisão 0021).
   */
  discos: DiscoDaDiscografia[]
  criadoEm: string
  alteradoEm: string
}

/** A situação guardada; Ouvido é calculado pelas escutas (decisão 0019). */
export type SituacaoGuardada = 'quero-ouvir' | 'ouvindo' | 'abandonado'

export interface ItemDaBiblioteca {
  albumId: string
  situacao?: SituacaoGuardada
  favorito?: true
  /** Sua nota: a opinião de agora. */
  nota?: Nota
  edicaoPreferida?: string
  retrato: RetratoDeAlbum
  criadoEm: string
  alteradoEm: string
}

export interface Favorita {
  id: string
  gravacaoId: string
  albumId: string
  edicaoId: string
  retrato: RetratoDeFaixa
  criadoEm: string
}

/**
 * A nota e a anotação de uma faixa (decisão 0047): uma por gravação, que se
 * muda quando se quiser. Sem nota e sem texto, o registro não existe.
 */
export interface AnotacaoDaFaixa {
  gravacaoId: string
  albumId: string
  edicaoId: string
  retrato: RetratoDeFaixa
  nota?: Nota
  /** Até LIMITE_DA_ANOTACAO caracteres. */
  texto?: string
  criadoEm: string
  alteradoEm: string
}

export interface Lista {
  id: string
  nome: string
  /**
   * Só numa lista de discos (decisão 0065): os discos, na ordem da pessoa. Sem
   * o campo, é uma lista de faixas, que ficam em `itensLista`.
   */
  discos?: RetratoDeAlbum[]
  /** A ordem vale como ranking (decisão 0092). Sem o campo, lista comum. */
  ranking?: true
  criadoEm: string
  alteradoEm: string
}

export interface ItemDeLista {
  id: string
  listaId: string
  gravacaoId: string
  albumId: string
  edicaoId: string
  retrato: RetratoDeFaixa
  criadoEm: string
}

export interface ArtistaQueroOuvir {
  artistaId: string
  /** O nome do artista. */
  retrato: string
  criadoEm: string
}

export interface LinkSpotify {
  edicaoId: string
  albumId: string
  url: string
  criadoEm: string
}

export interface Revelacao {
  /** `disco:<id>` ou `artista:<id>`. */
  alvo: string
  criadoEm: string
}

/** O que a linha do resultado mostra, para listá-lo de novo sem rede. */
export interface RetratoDaBusca {
  nome: string
  /** "Reino Unido • Banda", "1997 • Radiohead"; vazio quando não há. */
  meta: string
  desambiguacao?: string
  /** Nome do arquivo da foto no Commons. */
  foto?: string
  /** De uma música: o que o endereço dela pede. */
  artistaId?: string
  albumId?: string
  edicaoId?: string
}

export interface BuscaAberta {
  id: string
  tipo: 'artista' | 'album' | 'musica'
  alvoId: string
  retrato: RetratoDaBusca
  criadoEm: string
}

export interface Configuracao {
  chave:
    | 'sempreMostrarCritica'
    | 'ultimaExportacao'
    | 'lembreteAdiadoAte'
    | 'persistencia'
    | 'avisoDeArmazenamento'
    | 'visaoDaBiblioteca'
    | 'vitrine'
    // Quem vê a vitrine na página da pessoa, além dela; ausente, ninguém.
    | 'vitrinePublica'
    // Fase 7: os avisos de lançamento e a notificação do sistema.
    | 'lancamentosAvisados'
    | 'notificarLancamentos'
    // Fase 8: o estado da sincronização deste navegador e as boas-vindas.
    | 'sincronizacao'
    | 'boasVindas'
    // Fase 9: até quando as curtidas recebidas foram vistas; e se este
    // aparelho recebe o push com o app fechado.
    | 'curtidasVistasAte'
    | 'correcoesVistasAte'
    | 'pushAtivo'
    // O "Agora não" do convite para instalar (decisão 0099).
    | 'conviteParaInstalar'
    // Fase 10: a playlist de cada lista (vai com a pessoa); o que este
    // aparelho já levou às Curtidas e a última versão de cada playlist.
    | 'playlistsDoSpotify'
    | 'spotifyCurtidas'
    | 'spotifyListas'
    // A opção de levar todas as listas, menos as desligadas à mão.
    | 'spotifyTodasAsListas'
    // As Curtidas do Spotify já trazidas (vai com a pessoa, decisão 0042).
    | 'spotifyTrazidas'
  valor: unknown
  /** Quando a escolha mudou; sem ele, vale a hora em que sobe à conta. */
  alteradoEm?: string
}

/** A ordem que o usuário deu à discografia ao completar (Fase 4, ranking). */
export interface Ranking {
  artistaId: string
  /** Os álbuns, do primeiro ao último lugar. */
  ordem: string[]
  alteradoEm: string
}

/** A trilha de gênero começada (Fase 5): os discos que o usuário tirou dela. */
export interface TrilhaGuardada {
  trilhaId: string
  /** Os álbuns tirados da trilha, que não contam no progresso. */
  escondidos: string[]
  comecadaEm: string
  alteradoEm: string
}

/** Um disco de uma jornada criada pela pessoa (decisão 0089). */
export interface DiscoDaJornadaPropria extends RetratoDeAlbum {
  /** Por que este disco. */
  motivo?: string
}

/** Uma jornada criada pela pessoa, com discos de vários artistas. */
export interface JornadaPropria {
  id: string
  nome: string
  /** Para quem é. */
  descricao?: string
  /**
   * Na ordem da pessoa, que fica guardada também quando a jornada mostra a de
   * lançamento.
   */
  discos: DiscoDaJornadaPropria[]
  /** Qual das duas ordens a jornada segue. */
  ordem: 'lancamento' | 'propria'
  /**
   * A pessoa já montou a ordem de `discos`. Não dá para saber comparando com a
   * de lançamento: uma data corrigida depois mudaria a resposta.
   */
  montada?: true
  /** Que ordem é esta: "do mais fácil ao mais difícil". */
  fraseDaOrdem?: string
  /**
   * Começada pelo link de outra pessoa (decisão 0107): é uma cópia, que não se
   * edita, e o link que se passa adiante é o de quem criou.
   */
  de?: { codigo: string; autor: string }
  criadoEm: string
  alteradoEm: string
}

/** Um artista seguido (Fase 6): os lançamentos dele aparecem nas Novidades. */
export interface ArtistaSeguido {
  artistaId: string
  nome: string
  seguidoEm: string
}

/**
 * O que este navegador sabe que o servidor tem (Fase 8, decisão 0037): a
 * marca de cada registro na última vez que subiu ou desceu. Fica fora do
 * backup e da sincronização.
 */
export interface EspelhoDoRegistro {
  /** `tabela/chave`. */
  id: string
  marca: string
  /** O alterado_em da versão que subiu ou desceu (ausente nos antigos). */
  alterado?: string
}

/**
 * A faixa do Spotify achada para uma gravação (Fase 10, decisão 0039): um
 * cache deste navegador, fora do backup e da sincronização.
 */
export interface FaixaNoSpotify {
  gravacaoId: string
  /** A edição de onde a faixa foi procurada: outra edição procura de novo. */
  edicaoId: string
  /** null: o Spotify não tem; procura de novo depois de um tempo. */
  uri: string | null
  procuradaEm: string
}

/**
 * As tabelas, na ordem da fase-1.md, mais as das fases seguintes (rankings,
 * versão 2); o backup exporta todas.
 */
export const TABELAS = [
  'escutas',
  'jornadas',
  'biblioteca',
  'favoritas',
  'listas',
  'itensLista',
  'artistasQueroOuvir',
  'linksSpotify',
  'revelacoes',
  'buscasAbertas',
  'configuracoes',
  'rankings',
  'trilhas',
  'seguidos',
  'anotacoes',
  'jornadasProprias',
] as const

export type NomeDaTabela = (typeof TABELAS)[number]

export class BancoDoUsuario extends Dexie {
  escutas!: EntityTable<Escuta, 'id'>
  jornadas!: EntityTable<Jornada, 'artistaId'>
  biblioteca!: EntityTable<ItemDaBiblioteca, 'albumId'>
  favoritas!: EntityTable<Favorita, 'id'>
  listas!: EntityTable<Lista, 'id'>
  itensLista!: EntityTable<ItemDeLista, 'id'>
  artistasQueroOuvir!: EntityTable<ArtistaQueroOuvir, 'artistaId'>
  linksSpotify!: EntityTable<LinkSpotify, 'edicaoId'>
  revelacoes!: EntityTable<Revelacao, 'alvo'>
  buscasAbertas!: EntityTable<BuscaAberta, 'id'>
  configuracoes!: EntityTable<Configuracao, 'chave'>
  rankings!: EntityTable<Ranking, 'artistaId'>
  trilhas!: EntityTable<TrilhaGuardada, 'trilhaId'>
  seguidos!: EntityTable<ArtistaSeguido, 'artistaId'>
  anotacoes!: EntityTable<AnotacaoDaFaixa, 'gravacaoId'>
  jornadasProprias!: EntityTable<JornadaPropria, 'id'>
  espelho!: EntityTable<EspelhoDoRegistro, 'id'>
  faixasSpotify!: EntityTable<FaixaNoSpotify, 'gravacaoId'>

  constructor(nome: string) {
    super(nome)
    // Só a chave e os campos consultados entram no esquema; o resto do
    // registro é guardado sem índice.
    this.version(1).stores({
      escutas: 'id, albumId, data',
      jornadas: 'artistaId',
      biblioteca: 'albumId, retrato.artistaId',
      favoritas: 'id, gravacaoId, albumId',
      listas: 'id',
      itensLista: 'id, listaId, gravacaoId',
      artistasQueroOuvir: 'artistaId',
      linksSpotify: 'edicaoId, albumId',
      revelacoes: 'alvo',
      buscasAbertas: 'id, alvoId, criadoEm',
      configuracoes: 'chave',
    })
    // Fase 4: o ranking da discografia (decisão 0033). Só cria a tabela.
    this.version(2).stores({ rankings: 'artistaId' })
    // Fase 5: as trilhas de gênero começadas (decisão 0034).
    this.version(3).stores({ trilhas: 'trilhaId' })
    // Fase 6: os artistas seguidos (decisão 0035).
    this.version(4).stores({ seguidos: 'artistaId' })
    // Fase 8: o espelho da sincronização com a conta (decisão 0037).
    this.version(5).stores({ espelho: 'id' })
    // Fase 10: a faixa do Spotify de cada gravação (decisão 0039).
    this.version(6).stores({ faixasSpotify: 'gravacaoId' })
    // A nota e a anotação de cada faixa (decisão 0047). A próxima rodada da
    // sincronização recebe tudo de novo: a versão anterior do app passava por
    // cima das anotações vindas de outro aparelho.
    this.version(7)
      .stores({ anotacoes: 'gravacaoId, albumId' })
      .upgrade(receberTudoDeNovo)
    // As jornadas criadas pela pessoa (decisão 0089), pelo mesmo motivo.
    this.version(8)
      .stores({ jornadasProprias: 'id' })
      .upgrade(receberTudoDeNovo)
  }
}

/** Esquece até onde este navegador já recebeu da conta. */
const receberTudoDeNovo = (tx: Transaction) =>
  tx
    .table<Configuracao, string>('configuracoes')
    .where('chave')
    .equals('sincronizacao')
    .modify((guardada) => {
      delete (guardada.valor as { recebidoAte?: string }).recebidoAte
    })
