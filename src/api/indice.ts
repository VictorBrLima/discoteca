// Índice de busca (F1-4, decisão 0007): o arquivo que scripts/gerar-indice.mjs
// grava em public/ e que o app baixa na primeira busca. Os tipos descrevem o
// arquivo; o script os importa para escrever exatamente o que o app lê.

export interface ArtistaDoIndice {
  mbid: string
  nome: string
  /** `normalizar(nome)`, de src/dominio/texto.ts. */
  nomeSemAcentos: string
  /** Posição no ranking do ListenBrainz (1 = o mais ouvido). */
  posicao: number
}

export interface AlbumDoIndice {
  /** MBID do release group. */
  mbid: string
  nome: string
  nomeSemAcentos: string
  /** O crédito como o MusicBrainz escreve ("Simon & Garfunkel"). */
  artista: string
  /** MBID do primeiro artista do crédito. */
  artistaMbid: string
  ano: number | null
  /** Posição no ranking de álbuns, antes de tirar os que não são originais. */
  posicao: number
}

export interface IndiceDeBusca {
  /** A data no nome do arquivo, AAAA-MM-DD. */
  versao: string
  artistas: ArtistaDoIndice[]
  albuns: AlbumDoIndice[]
}
