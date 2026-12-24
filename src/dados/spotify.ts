// A Discoteca no Spotify (Fase 10, docs/fase-10.md, decisão 0039): as faixas
// ♥ nas Músicas Curtidas e as listas como playlists privadas. Só neste
// sentido; nada volta do Spotify. Cada rodada compara o que a Discoteca tem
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
import type { ApiDoSpotify } from '../spotify/api'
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
 * o disco do botão "Ouvir no Spotify" da edição guardada (a posição, na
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

  const guardadas = await banco.faixasSpotify.bulkGet(
    faixas.map((f) => f.gravacaoId),
  )
  const faltam: FaixaParaLevar[] = []
  faixas.forEach((faixa, i) => {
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
  const { id: dono } = await api.eu()
  const ligada = (await lerPlaylists(banco))[listaId]
  if (ligada?.dono === dono)
    return (await atualizarPlaylist(deps, listaId, ligada.playlist, true))!
  seguirSeAtivo(deps)
  const playlist = await api.criarPlaylist(
    lista.nome,
    'Lista da Discoteca, atualizada pelo app.',
  )
  seguirSeAtivo(deps)
  await guardarPlaylists(banco, {
    ...(await lerPlaylists(banco)),
    [listaId]: { playlist, dono },
  })
  return (await atualizarPlaylist(deps, listaId, playlist, true))!
}

/** Desliga a lista da playlist; a playlist fica no Spotify como está. */
export async function desligarListaDoSpotify(
  banco: BancoDoUsuario,
  listaId: string,
): Promise<void> {
  const { [listaId]: _, ...resto } = await lerPlaylists(banco)
  await guardarPlaylists(banco, resto)
}

/**
 * Atualiza as playlists das listas ligadas a esta conta do Spotify; as de
 * outra conta (outro aparelho) ficam como estão. Uma lista apagada só perde
 * a ligação (a playlist fica); uma playlist apagada no Spotify, também.
 */
export async function sincronizarListas(
  deps: DependenciasDoSpotify,
): Promise<void> {
  const mapa = await lerPlaylists(deps.banco)
  if (Object.keys(mapa).length === 0) return
  const { id: conta } = await deps.api.eu()
  for (const [listaId, { playlist, dono }] of Object.entries(mapa)) {
    if (dono !== conta) continue
    seguirSeAtivo(deps)
    try {
      const resumo = await atualizarPlaylist(deps, listaId, playlist, false)
      if (!resumo) await desligarListaDoSpotify(deps.banco, listaId)
    } catch (erro) {
      if (erro instanceof ErroDoSpotify && erro.tipo === 'sumiu') {
        await desligarListaDoSpotify(deps.banco, listaId)
        continue
      }
      throw erro
    }
  }
}
