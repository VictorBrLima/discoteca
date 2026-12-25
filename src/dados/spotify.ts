// A Discoteca no Spotify (Fase 10, docs/fase-10.md, decisão 0039): as faixas
// ♥ nas Músicas Curtidas e as listas como playlists privadas. Só neste
// sentido, menos quando a pessoa pede para trazer as Curtidas (0042). Cada rodada compara o que a Discoteca tem
// com o que este aparelho já levou, e leva só a diferença.

import type { MusicBrainz } from '../api/musicbrainz'
import { itensEmOrdem } from '../dominio/colecoes'
import { edicaoExibida, edicoesDoAlbum } from '../dominio/edicoes'
import { escolherLinkDoBotao, linkColadoDa } from '../dominio/spotify'
import {
  assinaturaDaPlaylist,
  casarFaixa,
  idDoAlbum,
  semRepetir,
  type FaixaDoSpotify,
} from '../dominio/spotifyFaixas'
import { faixaDaCurtida } from '../dominio/curtidas'
import { mesmaFaixa } from '../dominio/favoritas'
import type { ApiDoSpotify, CurtidaDoSpotify } from '../spotify/api'
import { ErroDoSpotify } from '../spotify/erros'
import type { BancoDoUsuario, RetratoDeFaixa } from './banco'

/** Uma faixa não achada é procurada de novo depois disso. */
const PROCURAR_DE_NOVO_MS = 30 * 24 * 60 * 60 * 1000

export interface FaixaParaLevar {
  gravacaoId: string
  albumId: string
  edicaoId: string
  retrato: RetratoDeFaixa
}

export interface DependenciasDoSpotify {
  banco: BancoDoUsuario
  musicbrainz: MusicBrainz
  api: ApiDoSpotify
  agora?: () => Date
  /** false depois de sair da conta ou desconectar: para antes de gravar. */
  ativo?: () => boolean
}

/** Uma rodada que sobreviveu a sair da conta não grava no banco limpo. */
function seguirSeAtivo(deps: DependenciasDoSpotify): void {
  if (deps.ativo && !deps.ativo()) throw new ErroDoSpotify('sem-sessao')
}

/** Guardado em `configuracoes.spotifyCurtidas`: é deste aparelho. */
export interface EstadoDasCurtidas {
  ligado: boolean
  /**
   * O que este aparelho pôs nas Curtidas, por gravação. `nossa: false` é a
   * faixa que já estava curtida no Spotify: tirar o ♥ não a tira de lá.
   */
  enviadas: Record<string, { uri: string; nossa: boolean }>
  /** A conta do Spotify (o id) para onde as faixas foram; outra recomeça. */
  conta?: string
}

export async function lerEstadoDasCurtidas(
  banco: BancoDoUsuario,
): Promise<EstadoDasCurtidas> {
  const valor = (await banco.configuracoes.get('spotifyCurtidas'))?.valor as
    EstadoDasCurtidas | undefined
  return valor ?? { ligado: false, enviadas: {} }
}

async function guardarEstadoDasCurtidas(
  banco: BancoDoUsuario,
  estado: EstadoDasCurtidas,
) {
  await banco.configuracoes.put({ chave: 'spotifyCurtidas', valor: estado })
}

/** A playlist de uma lista e a conta do Spotify que a criou. */
export interface PlaylistDaLista {
  playlist: string
  dono: string
}

/** As playlists ligadas às listas, por `listaId`. */
export async function lerPlaylists(
  banco: BancoDoUsuario,
): Promise<Record<string, PlaylistDaLista>> {
  return ((await banco.configuracoes.get('playlistsDoSpotify'))?.valor ??
    {}) as Record<string, PlaylistDaLista>
}

async function guardarPlaylists(
  banco: BancoDoUsuario,
  mapa: Record<string, PlaylistDaLista>,
) {
  await banco.configuracoes.put({ chave: 'playlistsDoSpotify', valor: mapa })
}

async function lerAssinaturas(
  banco: BancoDoUsuario,
): Promise<Record<string, string>> {
  return ((await banco.configuracoes.get('spotifyListas'))?.valor ??
    {}) as Record<string, string>
}

/**
 * A faixa do Spotify de cada gravação (null se não foi achada). Pela ordem:
 * a Curtida de onde a favorita veio (0042), em qualquer aparelho; o disco do botão "Ouvir no Spotify" da edição guardada (a posição, na
 * mesma edição; o título, noutra) e, sem disco ou sem a faixa nele, o ISRC
 * do MusicBrainz. Guarda o resultado. Uma faixa que o MusicBrainz não
 * deixou procurar fica fora do mapa (nem achada, nem não achada) e é
 * procurada na próxima rodada.
 */
export async function acharFaixas(
  deps: DependenciasDoSpotify,
  faixas: readonly FaixaParaLevar[],
): Promise<Map<string, string | null>> {
  const { banco, musicbrainz, api } = deps
  const agora = deps.agora?.() ?? new Date()
  const achadas = new Map<string, string | null>()

  const curtidas = new Map<string, string>()
  for (const [uri, gravacaoId] of Object.entries(await lerTrazidas(banco)))
    if (!curtidas.has(gravacaoId)) curtidas.set(gravacaoId, uri)
  const guardadas = await banco.faixasSpotify.bulkGet(
    faixas.map((f) => f.gravacaoId),
  )
  const faltam: FaixaParaLevar[] = []
  faixas.forEach((faixa, i) => {
    const curtida = curtidas.get(faixa.gravacaoId)
    if (curtida) {
      achadas.set(faixa.gravacaoId, curtida)
      return
    }
    const g = guardadas[i]
    const vale =
      g &&
      g.edicaoId === faixa.edicaoId &&
      (g.uri !== null ||
        agora.getTime() - Date.parse(g.procuradaEm) < PROCURAR_DE_NOVO_MS)
    if (vale) achadas.set(faixa.gravacaoId, g.uri)
    else if (!faltam.some((f) => f.gravacaoId === faixa.gravacaoId))
      faltam.push(faixa)
  })

  const porAlbum = new Map<string, FaixaParaLevar[]>()
  for (const f of faltam)
    porAlbum.set(f.albumId, [...(porAlbum.get(f.albumId) ?? []), f])
  const faixasDoDisco = new Map<string, FaixaDoSpotify[]>()

  for (const [albumId, doAlbum] of porAlbum) {
    let edicoes
    try {
      edicoes = (await musicbrainz.edicoes(albumId, { prioridade: 'baixa' }))
        .dado
    } catch {
      // O MusicBrainz fora: estas faixas ficam para a próxima rodada.
      continue
    }
    const colados = await banco.linksSpotify
      .where('albumId')
      .equals(albumId)
      .toArray()

    for (const faixa of doAlbum) {
      const album = edicoesDoAlbum(
        edicoes,
        faixa.retrato.album.data,
        faixa.edicaoId,
      )
      const exibida = edicaoExibida(album, faixa.edicaoId)
      const escolha =
        exibida &&
        escolherLinkDoBotao({
          ...album,
          exibida,
          colado: linkColadoDa(exibida, colados),
        })
      const disco = escolha && idDoAlbum(escolha.url)
      let uri: string | null = null
      if (disco) {
        let doDisco = faixasDoDisco.get(disco)
        if (!doDisco) {
          doDisco = await api.faixasDoAlbum(disco).catch((erro: unknown) => {
            // Um link velho que o Spotify não tem mais não para a rodada.
            if (erro instanceof ErroDoSpotify && erro.tipo === 'sumiu')
              return []
            throw erro
          })
          faixasDoDisco.set(disco, doDisco)
        }
        const mesmaEdicao =
          (escolha.origem === 'colado' || escolha.origem === 'edicao') &&
          exibida.equivalentes.includes(faixa.edicaoId)
        uri = casarFaixa(doDisco, faixa.retrato, mesmaEdicao)
      }
      if (!uri) {
        const isrcs = await musicbrainz
          .isrcs(faixa.gravacaoId, { prioridade: 'baixa' })
          .then((r) => r.dado)
          .catch(() => null)
        // O MusicBrainz falhou: sem resultado, para tentar na próxima rodada
        // (gravar null deixaria a faixa 30 dias de fora).
        if (isrcs === null) continue
        for (const isrc of isrcs.slice(0, 2)) {
          uri = await api.buscarPorIsrc(isrc)
          if (uri) break
        }
      }
      seguirSeAtivo(deps)
      achadas.set(faixa.gravacaoId, uri)
      await banco.faixasSpotify.put({
        gravacaoId: faixa.gravacaoId,
        edicaoId: faixa.edicaoId,
        uri,
        procuradaEm: agora.toISOString(),
      })
    }
  }
  return achadas
}

export interface ResumoDasCurtidas {
  postas: number
  tiradas: number
  /** As faixas ♥ que o Spotify não tem. */
  semFaixa: FaixaParaLevar[]
}

/**
 * Leva as faixas ♥ às Músicas Curtidas e tira as que perderam o ♥ (só as
 * que a Discoteca pôs lá, e só se nenhuma outra favorita é a mesma faixa).
 * Não faz nada com as Curtidas desligadas. Outra conta do Spotify recomeça
 * do zero: o que foi para a anterior não conta.
 */
export async function sincronizarCurtidas(
  deps: DependenciasDoSpotify,
): Promise<ResumoDasCurtidas> {
  const { banco, api } = deps
  const estado = await lerEstadoDasCurtidas(banco)
  if (!estado.ligado) return { postas: 0, tiradas: 0, semFaixa: [] }

  const { id: conta } = await api.eu()
  const enviadas = estado.conta === conta ? { ...estado.enviadas } : {}
  const favoritas = await banco.favoritas.toArray()
  const comCoracao = new Set(favoritas.map((f) => f.gravacaoId))

  const novas = favoritas.filter((f) => !enviadas[f.gravacaoId])
  const achadas = await acharFaixas(deps, novas)
  const comFaixa = novas.filter((f) => achadas.get(f.gravacaoId))

  // Tirar: as nossas que perderam o ♥, se nenhuma favorita que fica (já
  // enviada ou nova) é a mesma faixa.
  const saem = Object.keys(enviadas).filter((g) => !comCoracao.has(g))
  const ficam = new Set([
    ...Object.entries(enviadas)
      .filter(([g]) => comCoracao.has(g))
      .map(([, e]) => e.uri),
    ...comFaixa.map((f) => achadas.get(f.gravacaoId)!),
  ])
  const urisQueSaem = semRepetir(
    saem
      .filter((g) => enviadas[g].nossa && !ficam.has(enviadas[g].uri))
      .map((g) => enviadas[g].uri),
  )
  // A mesma faixa de uma favorita que sai passa a ser nossa na que fica.
  const nossas = new Set(
    Object.values(enviadas)
      .filter((e) => e.nossa)
      .map((e) => e.uri),
  )
  seguirSeAtivo(deps)
  if (urisQueSaem.length > 0) await api.remover(urisQueSaem)
  for (const g of saem) delete enviadas[g]

  const uris = semRepetir(comFaixa.map((f) => achadas.get(f.gravacaoId)!))
  const paraConferir = uris.filter((u) => !nossas.has(u))
  const jaCurtidas = new Set<string>()
  let postas = 0
  if (paraConferir.length > 0) {
    const respostas = await api.naBiblioteca(paraConferir)
    paraConferir.forEach((uri, i) => respostas[i] && jaCurtidas.add(uri))
    const novasNoSpotify = paraConferir.filter((u) => !jaCurtidas.has(u))
    seguirSeAtivo(deps)
    if (novasNoSpotify.length > 0) await api.salvar(novasNoSpotify)
    postas = novasNoSpotify.length
  }
  for (const f of comFaixa) {
    const uri = achadas.get(f.gravacaoId)!
    enviadas[f.gravacaoId] = { uri, nossa: !jaCurtidas.has(uri) }
  }

  seguirSeAtivo(deps)
  await guardarEstadoDasCurtidas(banco, { ...estado, enviadas, conta })
  return {
    postas,
    tiradas: urisQueSaem.length,
    // Só as procuradas e não achadas; as que ficaram para a próxima rodada,
    // não.
    semFaixa: novas.filter((f) => achadas.get(f.gravacaoId) === null),
  }
}

/** Liga ou desliga as Curtidas neste aparelho. Desligar não tira nada de lá. */
export async function ligarCurtidas(
  banco: BancoDoUsuario,
  ligado: boolean,
): Promise<void> {
  const estado = await lerEstadoDasCurtidas(banco)
  await guardarEstadoDasCurtidas(banco, {
    ...estado,
    ligado,
    // Religadas, conferem tudo de novo: o que mudou nesse meio-tempo entra.
    enviadas: ligado ? estado.enviadas : {},
  })
}

export interface ResumoDaLista {
  playlistId: string
  semFaixa: FaixaParaLevar[]
}

/**
 * Refaz a playlist da lista se o nome ou as faixas mudaram desde a última
 * vez. Com alguma faixa ainda por procurar (o MusicBrainz falhou), espera a
 * próxima rodada, para não trocar a playlist por uma versão pela metade.
 */
async function atualizarPlaylist(
  deps: DependenciasDoSpotify,
  listaId: string,
  playlistId: string,
  forcar: boolean,
): Promise<ResumoDaLista | null> {
  const { banco, api } = deps
  const lista = await banco.listas.get(listaId)
  if (!lista) return null
  const itens = itensEmOrdem(
    await banco.itensLista.where('listaId').equals(listaId).toArray(),
  )
  const achadas = await acharFaixas(deps, itens)
  const semFaixa = itens.filter((i) => achadas.get(i.gravacaoId) === null)
  const pendentes = itens.some((i) => !achadas.has(i.gravacaoId))
  if (pendentes && !forcar) return { playlistId, semFaixa }

  const uris = semRepetir(itens.map((i) => achadas.get(i.gravacaoId) ?? null))
  const assinatura = assinaturaDaPlaylist(lista.nome, uris)
  const assinaturas = await lerAssinaturas(banco)
  if (forcar || assinaturas[listaId] !== assinatura) {
    seguirSeAtivo(deps)
    await api.renomearPlaylist(playlistId, lista.nome)
    await api.trocarFaixas(playlistId, uris)
    seguirSeAtivo(deps)
    await banco.configuracoes.put({
      chave: 'spotifyListas',
      // Com faixas pendentes, a próxima rodada refaz.
      valor: {
        ...(await lerAssinaturas(banco)),
        [listaId]: pendentes ? '' : assinatura,
      },
    })
  }
  return { playlistId, semFaixa }
}

/** Guardado em `configuracoes.spotifyTodasAsListas`: é deste aparelho. */
export interface TodasAsListas {
  ligado: boolean
  /** As listas desligadas à mão (ou cuja playlist foi apagada): ficam de fora. */
  menos: string[]
}

export async function lerTodasAsListas(
  banco: BancoDoUsuario,
): Promise<TodasAsListas> {
  return ((await banco.configuracoes.get('spotifyTodasAsListas'))?.valor ?? {
    ligado: false,
    menos: [],
  }) as TodasAsListas
}

async function guardarTodasAsListas(
  banco: BancoDoUsuario,
  valor: TodasAsListas,
) {
  await banco.configuracoes.put({ chave: 'spotifyTodasAsListas', valor })
}

/** Liga ou desliga levar todas as listas. Desligar não desfaz as playlists. */
export async function ligarTodasAsListas(
  banco: BancoDoUsuario,
  ligado: boolean,
): Promise<void> {
  await guardarTodasAsListas(banco, {
    ...(await lerTodasAsListas(banco)),
    ligado,
  })
}

async function lembrarDeFora(
  banco: BancoDoUsuario,
  listaId: string,
  deFora: boolean,
) {
  const todas = await lerTodasAsListas(banco)
  if (todas.menos.includes(listaId) === deFora) return
  const menos = todas.menos.filter((id) => id !== listaId)
  await guardarTodasAsListas(banco, {
    ...todas,
    menos: deFora ? [...menos, listaId] : menos,
  })
}

const filas = new Map<string, Promise<unknown>>()

/**
 * Faz uma coisa por vez com este nome: entre as abas, pelo Web Locks; sem
 * ele, nesta aba. Assim, duas rodadas ao mesmo tempo (a do botão e a
 * automática, ou duas abas) não criam duas playlists para a mesma lista.
 */
function umaPorVez<T>(nome: string, fazer: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks)
    return navigator.locks.request(nome, fazer)
  const vez = (filas.get(nome) ?? Promise.resolve())
    .catch(() => undefined)
    .then(fazer)
  filas.set(nome, vez)
  return vez
}

/**
 * Cria a playlist da lista (privada) e põe as faixas. Se outra aba ou outro
 * aparelho já a ligou a uma playlist desta conta, usa aquela.
 */
export async function levarListaAoSpotify(
  deps: DependenciasDoSpotify,
  listaId: string,
): Promise<ResumoDaLista> {
  const { banco, api } = deps
  const lista = await banco.listas.get(listaId)
  if (!lista) throw new Error('A lista não existe mais.')
  // Levada à mão, volta a entrar em "todas as listas".
  await lembrarDeFora(banco, listaId, false)
  const { id: dono } = await api.eu()
  const playlist = await umaPorVez(`${banco.name}-playlists`, async () => {
    const ligada = (await lerPlaylists(banco))[listaId]
    if (ligada?.dono === dono) return ligada.playlist
    seguirSeAtivo(deps)
    const nova = await api.criarPlaylist(
      lista.nome,
      'Lista da Discoteca, atualizada pelo app.',
    )
    seguirSeAtivo(deps)
    await guardarPlaylists(banco, {
      ...(await lerPlaylists(banco)),
      [listaId]: { playlist: nova, dono },
    })
    return nova
  })
  return (await atualizarPlaylist(deps, listaId, playlist, true))!
}

/**
 * Desliga a lista da playlist; a playlist fica no Spotify como está. Com
 * `deFora`, a opção de levar todas as listas não a leva de novo.
 */
export async function desligarListaDoSpotify(
  banco: BancoDoUsuario,
  listaId: string,
  deFora = true,
): Promise<void> {
  const { [listaId]: _, ...resto } = await lerPlaylists(banco)
  await guardarPlaylists(banco, resto)
  await lembrarDeFora(banco, listaId, deFora)
}

/**
 * Atualiza as playlists das listas ligadas a esta conta do Spotify; as de
 * outra conta (outro aparelho) ficam como estão. Uma lista apagada só perde
 * a ligação (a playlist fica); uma playlist apagada no Spotify, também.
 */
export async function sincronizarListas(
  deps: DependenciasDoSpotify,
): Promise<void> {
  const todas = await lerTodasAsListas(deps.banco)
  if (todas.ligado) await levarAsQueFaltam(deps, todas.menos)
  const mapa = await lerPlaylists(deps.banco)
  if (Object.keys(mapa).length === 0) return
  const { id: conta } = await deps.api.eu()
  for (const [listaId, { playlist, dono }] of Object.entries(mapa)) {
    if (dono !== conta) continue
    seguirSeAtivo(deps)
    try {
      const resumo = await atualizarPlaylist(deps, listaId, playlist, false)
      if (!resumo) await desligarListaDoSpotify(deps.banco, listaId, false)
    } catch (erro) {
      if (erro instanceof ErroDoSpotify && erro.tipo === 'sumiu') {
        await desligarListaDoSpotify(deps.banco, listaId)
        continue
      }
      throw erro
    }
  }
}

/**
 * Com "todas as listas" ligado, leva as listas com faixas que ainda não têm
 * playlist. Uma lista ligada a outra conta do Spotify (outro aparelho) fica
 * como está, para os dois aparelhos não disputarem a mesma lista.
 */
async function levarAsQueFaltam(
  deps: DependenciasDoSpotify,
  menos: readonly string[],
): Promise<void> {
  const mapa = await lerPlaylists(deps.banco)
  const comFaixas = new Set(
    (await deps.banco.itensLista.toArray()).map((i) => i.listaId),
  )
  const listas = await deps.banco.listas.toArray()
  for (const lista of listas) {
    if (mapa[lista.id] || menos.includes(lista.id)) continue
    if (!comFaixas.has(lista.id)) continue
    seguirSeAtivo(deps)
    await levarListaAoSpotify(deps, lista.id)
  }
}

export interface ResumoDaVinda {
  /** Quantas Curtidas viraram favoritas agora. */
  novas: number
  /** As que já eram favoritas, ou já tinham sido trazidas antes. */
  jaEram: number
  /** As que a Discoteca não reconheceu com certeza: ficam de fora. */
  deFora: CurtidaDoSpotify[]
  /** As que o MusicBrainz não respondeu: vêm na próxima vez. */
  falharam: number
}

/** As Curtidas já trazidas: a faixa do Spotify e a gravação do ♥ dela. */
async function lerTrazidas(
  banco: BancoDoUsuario,
): Promise<Record<string, string>> {
  return ((await banco.configuracoes.get('spotifyTrazidas'))?.valor ??
    {}) as Record<string, string>
}

/** Soma às que estão guardadas agora, que podem ter vindo de outro aparelho. */
async function lembrarTrazidas(
  banco: BancoDoUsuario,
  novas: Record<string, string>,
): Promise<void> {
  await banco.transaction('rw', banco.configuracoes, async () => {
    await banco.configuracoes.put({
      chave: 'spotifyTrazidas',
      valor: { ...(await lerTrazidas(banco)), ...novas },
    })
  })
}

/**
 * As faixas do Spotify que já são de uma favorita: as que a Discoteca pôs nas
 * Curtidas ou achou para uma favorita. Trazê-las de volta criaria outro ♥.
 */
async function faixasDasFavoritas(
  banco: BancoDoUsuario,
): Promise<Map<string, string>> {
  const { enviadas } = await lerEstadoDasCurtidas(banco)
  const favoritas = await banco.favoritas.toArray()
  const comCoracao = new Set(favoritas.map((f) => f.gravacaoId))
  const faixas = new Map<string, string>()
  for (const { gravacaoId, uri } of await banco.faixasSpotify.toArray())
    if (uri && comCoracao.has(gravacaoId)) faixas.set(uri, gravacaoId)
  for (const [gravacaoId, { uri }] of Object.entries(enviadas))
    faixas.set(uri, gravacaoId)
  return faixas
}

/** Falhas seguidas do MusicBrainz antes de desistir: cada uma leva segundos. */
const DESISTIR_APOS = 3

/**
 * Traz as Músicas Curtidas do Spotify como favoritas (decisão 0042), só
 * quando a pessoa pede. Cada Curtida vai ao álbum de origem pelo ISRC; a que
 * não dá para reconhecer com certeza fica de fora. Uma Curtida já trazida
 * não volta, mesmo que a pessoa tire o ♥ depois. A faixa curtida é guardada
 * com a gravação, para levar as favoritas às Curtidas não pôr no Spotify uma
 * segunda versão dela.
 */
export async function trazerCurtidas(
  deps: DependenciasDoSpotify,
  aoAvancar?: (feitas: number, total: number) => void,
): Promise<ResumoDaVinda> {
  const { banco, api, musicbrainz } = deps
  return umaPorVez(`${banco.name}-trazer`, async () => {
    seguirSeAtivo(deps)
    const curtidas = await api.musicasCurtidas()
    const trazidas = await lerTrazidas(banco)
    const resumo: ResumoDaVinda = {
      novas: 0,
      jaEram: 0,
      deFora: [],
      falharam: 0,
    }

    const conhecidas = await faixasDasFavoritas(banco)
    const jaFavoritas: Record<string, string> = {}
    for (const { uri } of curtidas) {
      const gravacaoId = conhecidas.get(uri)
      if (gravacaoId && !(uri in trazidas)) jaFavoritas[uri] = gravacaoId
    }
    if (Object.keys(jaFavoritas).length > 0) {
      seguirSeAtivo(deps)
      await lembrarTrazidas(banco, jaFavoritas)
      Object.assign(trazidas, jaFavoritas)
    }

    let falhasSeguidas = 0
    for (const [i, curtida] of curtidas.entries()) {
      // Desconectar ou sair da conta para a vinda aqui.
      seguirSeAtivo(deps)
      aoAvancar?.(i, curtidas.length)
      if (curtida.uri in trazidas) {
        resumo.jaEram++
        continue
      }
      if (!curtida.isrc) {
        resumo.deFora.push(curtida)
        continue
      }
      if (falhasSeguidas >= DESISTIR_APOS) {
        resumo.falharam++
        continue
      }
      const gravacoes = await musicbrainz
        .gravacoesDoIsrc(curtida.isrc, { prioridade: 'baixa' })
        .then((r) => r.dado)
        .catch(() => null)
      if (gravacoes === null) {
        falhasSeguidas++
        resumo.falharam++
        continue
      }
      falhasSeguidas = 0
      const faixa = faixaDaCurtida(gravacoes, curtida.nome)
      if (!faixa) {
        resumo.deFora.push(curtida)
        continue
      }
      seguirSeAtivo(deps)
      const criadoEm = Number.isNaN(Date.parse(curtida.adicionadaEm))
        ? (deps.agora?.() ?? new Date()).toISOString()
        : new Date(curtida.adicionadaEm).toISOString()
      // O ♥ e a lembrança dele juntos: parar no meio não perde nenhum.
      const nova = await banco.transaction(
        'rw',
        banco.favoritas,
        banco.configuracoes,
        async () => {
          const ja =
            (await banco.favoritas
              .where('gravacaoId')
              .equals(faixa.gravacaoId)
              .first()) ??
            (await banco.favoritas
              .where('albumId')
              .equals(faixa.albumId)
              .filter((f) => mesmaFaixa(f, faixa))
              .first())
          await lembrarTrazidas(banco, {
            [curtida.uri]: ja?.gravacaoId ?? faixa.gravacaoId,
          })
          if (ja) return false
          await banco.favoritas.add({
            id: crypto.randomUUID(),
            ...faixa,
            criadoEm,
          })
          return true
        },
      )
      if (nova) resumo.novas++
      else resumo.jaEram++
    }
    aoAvancar?.(curtidas.length, curtidas.length)
    return resumo
  })
}
