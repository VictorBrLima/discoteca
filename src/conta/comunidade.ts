// A comunidade (Fase 9, docs/fase-9.md, decisão 0038), por trás de uma
// interface: o app usa o Supabase (supabaseComunidade.ts), e os testes, uma
// comunidade de mentira.

import type { ItemDeLista, Nota, RetratoDeAlbum } from '../dados/banco'
import type { NotaPublicada } from '../dominio/gosto'

export interface Perfil {
  id: string
  /** Sem o @: "ana_souza". */
  arroba: string
  nome?: string
  foto?: string
}

/** O @: de 3 a 20 letras minúsculas, números ou _. */
export const FORMATO_DO_ARROBA = /^[a-z0-9_]{3,20}$/

/** Uma sugestão de @ a partir do nome ou do e-mail. */
export function sugerirArroba(base: string): string {
  const limpo = base
    .split('@')[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20)
  return limpo.length >= 3 ? limpo : `${limpo}_disco`.slice(0, 20)
}

/**
 * A foto vale só se é a do Google (a mesma regra do servidor): um endereço de
 * outro lugar serviria para rastrear quem abre a página.
 */
export function fotoPermitida(
  foto: string | null | undefined,
): string | undefined {
  return foto &&
    foto.length <= 500 &&
    /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(foto)
    ? foto
    : undefined
}

interface BaseDaPublicacao {
  id: string
  autor: Perfil
  /** ISO 8601. */
  publicadaEm: string
  curtidas: number
  curti: boolean
}

export interface ResenhaPublica extends BaseDaPublicacao {
  tipo: 'resenha'
  albumId: string
  retrato: RetratoDeAlbum
  /** O dia da escuta, AAAA-MM-DD. */
  data: string
  nota?: Nota
  resenha?: string
}

export interface ListaPublica extends BaseDaPublicacao {
  tipo: 'lista'
  nome: string
  /** Só numa lista de discos (decisão 0065), na ordem de quem a fez. */
  discos?: RetratoDeAlbum[]
  /** Quem a fez pôs como ranking (decisão 0092). */
  ranking?: true
  /** As faixas; vazia numa lista de discos. */
  itens: Pick<ItemDeLista, 'gravacaoId' | 'albumId' | 'edicaoId' | 'retrato'>[]
}

export type Publicacao = ResenhaPublica | ListaPublica

export type TipoDaPublicacao = Publicacao['tipo']

/**
 * Quem vê o que saiu do privado (decisão 0065): todos os que têm conta, ou só
 * quem a pessoa segue. Não são os seguidores: qualquer um pode seguir.
 */
export type QuemVe = 'todos' | 'seguidos'

/** O que esta conta publicou: o tipo e o id da escuta ou da lista. */
export interface MinhaPublicacao {
  id: string
  tipo: TipoDaPublicacao
  origemId: string
  quemVe: QuemVe
}

export interface PaginaDaPessoa {
  perfil: Perfil
  seguidores: number
  seguindo: number
  euSigo: boolean
  bloqueei: boolean
  /** Os cinco discos, se a pessoa os mostra a quem está vendo. */
  cincoDiscos: RetratoDeAlbum[]
  publicacoes: Publicacao[]
}

export interface CurtidaRecebida {
  publicacaoId: string
  quem: Perfil
  /** O disco da resenha ou o nome da lista. */
  titulo: string
  tipo: TipoDaPublicacao
  /** ISO 8601. */
  em: string
}

export interface NumerosDoDisco {
  resenhas: number
  /** De 0 a 5; null sem nota. */
  media: number | null
}

export interface DiscoEmAltaNaDiscoteca {
  albumId: string
  retrato: RetratoDeAlbum
  pessoas: number
}

export type MotivoDaDenuncia = 'spam' | 'ofensivo' | 'outro'

export class ErroDaComunidade extends Error {
  /**
   * 'retirada': saiu do ar por uma denúncia; a mensagem é o porquê.
   * 'servidor-antigo': falta rodar supabase/perfil-e-listas.sql.
   */
  readonly motivo: 'arroba-em-uso' | 'retirada' | 'servidor-antigo' | 'outro'
  constructor(motivo: ErroDaComunidade['motivo'], mensagem?: string) {
    super(mensagem ?? motivo)
    this.motivo = motivo
  }
}

/** Quantas publicações o feed traz por vez. */
export const POR_PAGINA_DO_FEED = 20

export interface ServicoDaComunidade {
  meuPerfil(): Promise<Perfil | null>
  /** Lança ErroDaComunidade('arroba-em-uso') se o @ já é de alguém. */
  criarPerfil(dados: Omit<Perfil, 'id'>): Promise<Perfil>
  minhasPublicacoes(): Promise<MinhaPublicacao[]>
  /** Publica ou, se já está lá, muda quem vê. */
  publicar(
    tipo: TipoDaPublicacao,
    origemId: string,
    quemVe: QuemVe,
  ): Promise<void>
  tirar(tipo: TipoDaPublicacao, origemId: string): Promise<void>
  /** De quem eu sigo e as minhas, da mais nova; `antesDe` pagina. */
  feed(antesDe?: string): Promise<Publicacao[]>
  /** As resenhas vêm da mais curtida. */
  doDisco(albumId: string): Promise<{
    numeros: NumerosDoDisco | null
    resenhas: ResenhaPublica[]
  }>
  /** As resenhas mais curtidas dos últimos meses, de qualquer pessoa. */
  emDestaque(): Promise<ResenhaPublica[]>
  /** As notas que a pessoa publicou e eu posso ver, da mais nova. */
  notasDaPessoa(id: string): Promise<NotaPublicada[]>
  daPessoa(arroba: string): Promise<PaginaDaPessoa | null>
  /** O servidor já sabe mostrar os cinco discos (perfil-e-listas.sql)? */
  mostraCincoDiscos(): Promise<boolean>
  publicacao(id: string): Promise<Publicacao | null>
  buscarPessoas(texto: string): Promise<Perfil[]>
  /**
   * As listas dos outros que a pessoa pode ver, pelo nome ou por um artista,
   * disco ou música que está nelas (decisão 0103). O texto vem de `normalizar`.
   */
  buscarListas(texto: string): Promise<ListaPublica[]>
  seguir(id: string): Promise<void>
  deixarDeSeguir(id: string): Promise<void>
  curtir(publicacaoId: string): Promise<void>
  descurtir(publicacaoId: string): Promise<void>
  bloquear(id: string): Promise<void>
  desbloquear(id: string): Promise<void>
  bloqueados(): Promise<Perfil[]>
  denunciar(
    publicacaoId: string,
    motivo: MotivoDaDenuncia,
    detalhe?: string,
  ): Promise<void>
  curtidasRecebidas(): Promise<CurtidaRecebida[]>
  emAlta(): Promise<DiscoEmAltaNaDiscoteca[]>
  /** Guarda a inscrição do push deste aparelho (Fase 9, push). */
  inscreverPush(inscricao: PushSubscriptionJSON): Promise<void>
  cancelarPush(endpoint: string): Promise<void>
}
