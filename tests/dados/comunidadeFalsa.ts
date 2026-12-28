// Uma comunidade de mentira (Fase 9), em memória: guarda perfis, publicações,
// quem segue quem, curtidas e bloqueios, como o Supabase faria.

import {
  ErroDaComunidade,
  type CurtidaRecebida,
  type ListaPublica,
  type DiscoEmAltaNaDiscoteca,
  type MinhaPublicacao,
  type MotivoDaDenuncia,
  type NumerosDoDisco,
  type Perfil,
  type Publicacao,
  type QuemVe,
  type ResenhaPublica,
  type ServicoDaComunidade,
  type TipoDaPublicacao,
} from '../../src/conta/comunidade'
import type { RetratoDeAlbum } from '../../src/dados/banco'
import type { NotaPublicada } from '../../src/dominio/gosto'
import { normalizar } from '../../src/dominio/texto'

export class ComunidadeFalsa implements ServicoDaComunidade {
  readonly eu: string
  perfis: Perfil[] = []
  publicacoes: Publicacao[] = []
  minhas: MinhaPublicacao[] = []
  sigo = new Set<string>()
  seguidores = new Map<string, number>()
  bloqueei = new Set<string>()
  curtidas: CurtidaRecebida[] = []
  /** Os cinco discos que cada pessoa mostra, por id. */
  cincoDiscos = new Map<string, RetratoDeAlbum[]>()
  /** As notas publicadas de cada pessoa, por id. */
  notas = new Map<string, NotaPublicada[]>()
  /** Antes do perfil-e-listas.sql: só dá para publicar para todos. */
  servidorAntigo = false
  numeros = new Map<string, NumerosDoDisco>()
  alta: DiscoEmAltaNaDiscoteca[] = []
  denuncias: {
    publicacaoId: string
    motivo: MotivoDaDenuncia
    detalhe?: string
  }[] = []
  inscricoes: PushSubscriptionJSON[] = []
  /** Faz a próxima chamada falhar, para testar os avisos de erro. */
  falhar = false

  constructor(eu = 'conta-ana') {
    this.eu = eu
  }

  private async conferir() {
    if (this.falhar) {
      this.falhar = false
      throw new ErroDaComunidade('outro')
    }
  }

  private visiveis(): Publicacao[] {
    return this.publicacoes
      .filter((p) => !this.bloqueei.has(p.autor.id))
      .sort((a, b) => b.publicadaEm.localeCompare(a.publicadaEm))
  }

  async meuPerfil() {
    return this.perfis.find((p) => p.id === this.eu) ?? null
  }

  async criarPerfil(dados: Omit<Perfil, 'id'>) {
    await this.conferir()
    if (this.perfis.some((p) => p.arroba === dados.arroba))
      throw new ErroDaComunidade('arroba-em-uso')
    const perfil = { ...dados, id: this.eu }
    this.perfis.push(perfil)
    return perfil
  }

  async minhasPublicacoes() {
    return this.minhas.map((m) => ({ ...m }))
  }

  async publicar(tipo: TipoDaPublicacao, origemId: string, quemVe: QuemVe) {
    await this.conferir()
    if (this.servidorAntigo && quemVe !== 'todos')
      throw new ErroDaComunidade('servidor-antigo')
    const minha = this.minhas.find(
      (m) => m.tipo === tipo && m.origemId === origemId,
    )
    if (minha) minha.quemVe = quemVe
    else this.minhas.push({ id: crypto.randomUUID(), tipo, origemId, quemVe })
  }

  async tirar(tipo: TipoDaPublicacao, origemId: string) {
    await this.conferir()
    this.minhas = this.minhas.filter(
      (m) => !(m.tipo === tipo && m.origemId === origemId),
    )
  }

  async feed() {
    await this.conferir()
    return this.visiveis().filter(
      (p) => p.autor.id === this.eu || this.sigo.has(p.autor.id),
    )
  }

  async doDisco(albumId: string) {
    await this.conferir()
    return {
      numeros: this.numeros.get(albumId) ?? null,
      resenhas: this.visiveis().filter(
        (p): p is ResenhaPublica =>
          p.tipo === 'resenha' && p.albumId === albumId,
      ),
    }
  }

  async emDestaque() {
    await this.conferir()
    return this.visiveis()
      .filter(
        (p): p is ResenhaPublica => p.tipo === 'resenha' && p.curtidas > 0,
      )
      .sort((a, b) => b.curtidas - a.curtidas)
  }

  async notasDaPessoa(id: string) {
    return this.notas.get(id) ?? []
  }

  async daPessoa(arroba: string) {
    await this.conferir()
    const perfil = this.perfis.find((p) => p.arroba === arroba)
    if (!perfil) return null
    const bloqueei = this.bloqueei.has(perfil.id)
    return {
      perfil,
      seguidores: this.seguidores.get(perfil.id) ?? 0,
      seguindo: 0,
      euSigo: this.sigo.has(perfil.id),
      bloqueei,
      cincoDiscos: bloqueei ? [] : (this.cincoDiscos.get(perfil.id) ?? []),
      publicacoes: bloqueei
        ? []
        : this.visiveis().filter((p) => p.autor.id === perfil.id),
    }
  }

  async mostraCincoDiscos() {
    return !this.servidorAntigo
  }

  async publicacao(id: string) {
    await this.conferir()
    return this.visiveis().find((p) => p.id === id) ?? null
  }

  async buscarPessoas(texto: string) {
    const t = texto.trim().replace(/^@/, '').toLowerCase()
    if (t.length < 2) return []
    return this.perfis.filter(
      (p) =>
        p.id !== this.eu &&
        !this.bloqueei.has(p.id) &&
        (p.arroba.includes(t) || p.nome?.toLowerCase().includes(t)),
    )
  }

  async buscarListas(texto: string) {
    await this.conferir()
    return this.visiveis().filter(
      (p): p is ListaPublica =>
        p.tipo === 'lista' &&
        p.autor.id !== this.eu &&
        normalizar(JSON.stringify([p.nome, p.discos, p.itens])).includes(texto),
    )
  }

  async seguir(id: string) {
    await this.conferir()
    this.sigo.add(id)
    this.seguidores.set(id, (this.seguidores.get(id) ?? 0) + 1)
  }

  async deixarDeSeguir(id: string) {
    await this.conferir()
    this.sigo.delete(id)
    this.seguidores.set(id, Math.max(0, (this.seguidores.get(id) ?? 0) - 1))
  }

  private marcarCurtida(publicacaoId: string, curti: boolean) {
    this.publicacoes = this.publicacoes.map((p) =>
      p.id === publicacaoId && p.curti !== curti
        ? { ...p, curti, curtidas: p.curtidas + (curti ? 1 : -1) }
        : p,
    )
  }

  async curtir(publicacaoId: string) {
    await this.conferir()
    this.marcarCurtida(publicacaoId, true)
  }

  async descurtir(publicacaoId: string) {
    await this.conferir()
    this.marcarCurtida(publicacaoId, false)
  }

  async bloquear(id: string) {
    await this.conferir()
    this.bloqueei.add(id)
    this.sigo.delete(id)
  }

  async desbloquear(id: string) {
    await this.conferir()
    this.bloqueei.delete(id)
  }

  async bloqueados() {
    return this.perfis.filter((p) => this.bloqueei.has(p.id))
  }

  async denunciar(
    publicacaoId: string,
    motivo: MotivoDaDenuncia,
    detalhe?: string,
  ) {
    await this.conferir()
    this.denuncias.push({ publicacaoId, motivo, detalhe })
  }

  async curtidasRecebidas() {
    return [...this.curtidas]
  }

  async emAlta() {
    return [...this.alta]
  }

  async inscreverPush(inscricao: PushSubscriptionJSON) {
    this.inscricoes.push(inscricao)
  }

  async cancelarPush(endpoint: string) {
    this.inscricoes = this.inscricoes.filter((i) => i.endpoint !== endpoint)
  }
}
