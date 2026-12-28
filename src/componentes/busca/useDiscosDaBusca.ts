// O texto da busca pode ser o nome de um disco (decisão 0078): na aba Artistas
// ele traz quem o gravou, e na aba Músicas, as faixas dele.

import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { useMemo } from 'react'
import { ErroApi } from '../../api'
import type { AlbumDaBuscaMB, MusicBrainz } from '../../api/musicbrainz'
import { discosDoTexto, prepararConsulta } from '../../dominio/busca'
import { edicaoExibida, edicoesDoAlbum } from '../../dominio/edicoes'
import { normalizar } from '../../dominio/texto'
import { tipoDeLancamento } from '../../dominio/tipos'
import { useConectado } from '../../pwa/conexao'
import { repetirUmaVez, useFontesDaBusca, type AlbumDoUsuario } from './fontes'
import {
  artistaEspecial,
  musicaParaMostrar,
  type Aba,
  type ResultadoDeMusica,
} from './resultados'

export interface DiscoAchado {
  mbid: string
  nome: string
  /** O crédito inteiro. */
  credito: string
  artistas: Array<{ mbid: string; nome: string }>
}

const creditoDe = (album: Pick<AlbumDaBuscaMB, 'artist-credit'>) =>
  (album['artist-credit'] ?? [])
    .map((c) => c.name + (c.joinphrase ?? ''))
    .join('')

function doMusicBrainz(
  album: Pick<AlbumDaBuscaMB, 'id' | 'title' | 'artist-credit'>,
): DiscoAchado {
  return {
    mbid: album.id,
    nome: album.title,
    credito: creditoDe(album),
    artistas: (album['artist-credit'] ?? [])
      .filter((c) => !artistaEspecial(c.artist))
      .map((c) => ({ mbid: c.artist.id, nome: c.artist.name })),
  }
}

/**
 * As faixas da edição original, na ordem do disco. As consultas têm as chaves
 * da tela do disco, que abre na hora depois.
 */
async function faixasDoDisco(
  disco: DiscoAchado,
  consultas: QueryClient,
  musicbrainz: MusicBrainz,
  signal: AbortSignal,
): Promise<ResultadoDeMusica[]> {
  const edicoes = (
    await consultas.fetchQuery({
      queryKey: ['edicoes', disco.mbid],
      queryFn: () => musicbrainz.edicoes(disco.mbid),
      staleTime: Infinity,
    })
  ).dado
  signal.throwIfAborted()
  const data = edicoes[0]?.['release-group']?.['first-release-date']
  const original = edicaoExibida(edicoesDoAlbum(edicoes, data), null)
  if (!original) return []
  const edicao = original.edicao.id
  const { media } = (
    await consultas.fetchQuery({
      queryKey: ['faixas', edicao],
      queryFn: () => musicbrainz.faixas(edicao),
      staleTime: Infinity,
    })
  ).dado
  return media
    .flatMap((m) => m.tracks ?? [])
    .map((faixa) =>
      musicaParaMostrar({
        mbid: faixa.recording.id,
        nome: faixa.title,
        nomeSemAcentos: normalizar(faixa.title),
        artista: disco.credito,
        artistaMbid: disco.artistas[0]?.mbid ?? '',
        album: disco.nome,
        albumMbid: disco.mbid,
        edicaoMbid: edicao,
      }),
    )
}

interface Pedido {
  aba: Aba
  /** O texto depois da pausa; vazio enquanto se digita. */
  texto: string
  albuns: readonly AlbumDoUsuario[]
  /** O nome de um artista do índice, quando o disco traz só o crédito. */
  nomeDoArtista: (mbid: string) => string | undefined
  /**
   * Procurar na fonte um disco que a Discoteca não conhece. Falso enquanto os
   * resultados pelo nome não chegam, ou quando já responderam ao texto.
   */
  procurarNaFonte: boolean
}

export interface DiscosDaBusca {
  discos: readonly DiscoAchado[]
  faixas: readonly ResultadoDeMusica[]
  /** Quando a resposta chegou, para ela não empurrar o que já está na tela. */
  chegouEm: number
  buscando: boolean
  erro: ErroApi | null
  /** Repete a consulta que falhou. */
  tentarDeNovo: () => void
}

const NENHUM: readonly never[] = []

export function useDiscosDaBusca({
  aba,
  texto,
  albuns,
  nomeDoArtista,
  procurarNaFonte,
}: Pedido): DiscosDaBusca {
  const { catalogo, musicbrainz, esperaDaRepeticaoMs } = useFontesDaBusca()
  const conectado = useConectado()
  const repeticao = repetirUmaVez(esperaDaRepeticaoMs)
  const consultas = useQueryClient()
  const consulta = useMemo(() => prepararConsulta(texto), [texto])
  const ligada = aba !== 'albuns' && consulta !== null

  const locais = useMemo<DiscoAchado[]>(() => {
    if (!ligada) return []
    return discosDoTexto(
      consulta,
      albuns.filter((a) => a.artistaMbid),
      (a) => a,
    ).map(({ mbid, nome, artista = '', artistaMbid = '' }) => ({
      mbid,
      nome,
      credito: artista,
      artistas: [
        { mbid: artistaMbid, nome: nomeDoArtista(artistaMbid) ?? artista },
      ],
    }))
  }, [ligada, consulta, albuns, nomeDoArtista])

  // O servidor guarda o nome do disco sem o id do artista: ele vem do disco,
  // que está guardado ao lado.
  const textoDoCatalogo = normalizar(texto)
  const guardados = useQuery({
    ...repeticao,
    queryKey: ['busca-discos-guardados', textoDoCatalogo],
    queryFn: async ({ signal }) => {
      const achados = discosDoTexto(
        consulta!,
        await catalogo!.buscar('album', textoDoCatalogo),
        (a) => a,
      )
      const lidos: DiscoAchado[] = []
      for (const { id } of achados) {
        signal.throwIfAborted()
        try {
          const { dado } = await musicbrainz.album(id, { signal })
          lidos.push(doMusicBrainz(dado))
        } catch (erro) {
          // Um que falha não leva junto os que já chegaram.
          if (lidos.length === 0 || !(erro instanceof ErroApi)) throw erro
          break
        }
      }
      return lidos
    },
    enabled:
      ligada &&
      conectado &&
      catalogo !== undefined &&
      locais.length === 0 &&
      textoDoCatalogo.length >= 2,
    staleTime: Infinity,
  })
  const conhecidos = locais.length > 0 ? locais : (guardados.data ?? NENHUM)

  const daFonte = useQuery({
    ...repeticao,
    queryKey: ['busca-discos', texto],
    queryFn: async ({ signal }) =>
      discosDoTexto(
        consulta!,
        (await musicbrainz.buscarAlbuns(texto, { signal })).dado.filter(
          (a) => tipoDeLancamento(a) === 'estudio',
        ),
        (a) => ({ nome: a.title, artista: creditoDe(a) }),
      ).map(doMusicBrainz),
    enabled:
      ligada &&
      procurarNaFonte &&
      !guardados.isFetching &&
      conhecidos.length === 0,
    staleTime: Infinity,
  })

  const conhecido = conhecidos.length > 0
  const discos = !ligada
    ? NENHUM
    : conhecido
      ? conhecidos
      : (daFonte.data ?? NENHUM)

  const disco = aba === 'musicas' ? discos[0] : undefined
  const faixas = useQuery({
    ...repeticao,
    queryKey: ['busca-faixas', disco?.mbid],
    queryFn: ({ signal }) =>
      faixasDoDisco(disco!, consultas, musicbrainz, signal),
    enabled: disco !== undefined,
    staleTime: Infinity,
  })

  // Achado o disco, a falha de quem não o achou não importa.
  const erro =
    faixas.error ??
    (discos.length > 0 ? null : (daFonte.error ?? guardados.error))
  const origem = conhecido ? guardados : daFonte
  return {
    discos,
    faixas: (disco && faixas.data) || NENHUM,
    chegouEm:
      aba === 'musicas'
        ? faixas.dataUpdatedAt
        : locais.length > 0
          ? 0
          : origem.dataUpdatedAt,
    buscando: guardados.isFetching || daFonte.isFetching || faixas.isFetching,
    erro: ligada && erro instanceof ErroApi ? erro : null,
    tentarDeNovo() {
      for (const pedido of [guardados, daFonte, faixas])
        if (pedido.isError) void pedido.refetch()
    },
  }
}
