import { describe, expect, it } from 'vitest'
import { gerarIndice, type Dependencias } from '../../scripts/indice/gerar'
import { RespostaNaoJson } from '../../scripts/rede'
import type { IndiceDeBusca } from '../../src/api/indice'

const HOJE = '2026-12-08'
const ARQUIVO = `public/indice-busca-${HOJE}.json`
const PAGINA_ANTIRROBO = '<!DOCTYPE html><title>Verifying your browser</title>'

interface Cenario {
  /** Quantos álbuns o ranking tem; todos são discos de estúdio. */
  albuns?: number
  /** Os primeiros N do ranking são coletâneas. */
  coletaneas?: number
  bloquearAlbuns?: boolean
  bloquearArtistas?: boolean
  /** O ranking de artistas responde sempre "servidor ocupado". */
  artistasFora?: boolean
  /** Arquivos que já estão em public/. */
  emPublic?: string[]
}

/** Rede, disco e console falsos que respondem pela URL pedida. */
function falso(cenario: Cenario = {}) {
  const {
    albuns = 3,
    coletaneas = 0,
    bloquearAlbuns = false,
    bloquearArtistas = false,
    artistasFora = false,
    emPublic = [],
  } = cenario
  const pedidos: string[] = []
  const esperas: number[] = []
  const gravados: Record<string, string> = {}
  const apagados: string[] = []
  const avisos: string[] = []

  const ranking = Array.from({ length: albuns }, (_, i) => ({
    release_group_mbid: `rg-${i}`,
    release_group_name: `Disco ${i}`,
    artist_name: `Artista ${i % 7}`,
    listen_count: albuns - i,
  }))

  const responder = (url: URL): string => {
    if (url.pathname === '/1/stats/sitewide/release-groups') {
      if (bloquearAlbuns) return PAGINA_ANTIRROBO
      const offset = Number(url.searchParams.get('offset'))
      const count = Number(url.searchParams.get('count'))
      const release_groups = ranking.slice(offset, offset + count)
      return JSON.stringify({ payload: { release_groups } })
    }
    if (url.pathname === '/1/stats/sitewide/artists') {
      if (bloquearArtistas) return PAGINA_ANTIRROBO
      const offset = Number(url.searchParams.get('offset'))
      const artists = [
        { artist_mbid: 'radiohead', artist_name: 'Radiohead' },
        { artist_mbid: 'beyonce', artist_name: 'Beyoncé' },
      ].slice(offset)
      return JSON.stringify({ payload: { artists } })
    }
    if (url.pathname === '/ws/2/release-group') {
      const ids = [...url.searchParams.get('query')!.matchAll(/rgid:(\S+)/g)]
      const grupos = ids.map(([, id]) => {
        const i = Number(id.slice(3))
        return {
          id,
          title: `Disco ${i}`,
          'primary-type': 'Album',
          'secondary-types': i < coletaneas ? ['Compilation'] : [],
          'first-release-date': '1997-05-21',
          'artist-credit': [
            {
              name: `Artista ${i % 7}`,
              artist: { id: `artista-${i % 7}`, name: `Artista ${i % 7}` },
            },
          ],
        }
      })
      return JSON.stringify({ 'release-groups': grupos })
    }
    throw new Error(`pedido inesperado: ${url}`)
  }

  const deps: Dependencias = {
    obter: async (url) => {
      pedidos.push(url)
      const endereco = new URL(url)
      if (artistasFora && endereco.pathname === '/1/stats/sitewide/artists')
        return new Response('', { status: 503 })
      return new Response(responder(endereco), { status: 200 })
    },
    esperar: async (ms) => {
      esperas.push(ms)
    },
    hoje: () => HOJE,
    listarPublic: async () => emPublic,
    escrever: async (caminho, texto) => {
      gravados[caminho] = texto
    },
    apagar: async (caminho) => {
      apagados.push(caminho)
    },
    avisar: (mensagem) => {
      avisos.push(mensagem)
    },
  }

  const indice = () => JSON.parse(gravados[ARQUIVO]) as IndiceDeBusca
  const pedidosAo = (caminho: string) =>
    pedidos.filter((p) => new URL(p).pathname === caminho)

  return {
    deps,
    pedidos,
    pedidosAo,
    esperas,
    gravados,
    apagados,
    avisos,
    indice,
  }
}

describe('gerarIndice', () => {
  it('grava o índice com a data no nome, com artistas e álbuns', async () => {
    const { deps, indice } = falso()
    const resumo = await gerarIndice(deps)
    expect(resumo).toEqual({
      arquivo: `indice-busca-${HOJE}.json`,
      artistas: 2,
      albuns: 3,
      artistasTiradosDosAlbuns: false,
    })
    expect(indice().versao).toBe(HOJE)
    expect(indice().artistas.map((a) => a.nome)).toEqual([
      'Radiohead',
      'Beyoncé',
    ])
    expect(indice().albuns.map((a) => a.mbid)).toEqual(['rg-0', 'rg-1', 'rg-2'])
  })

  it('aponta o app para o arquivo novo em src/api/indice-atual.json', async () => {
    const { deps, gravados } = falso()
    await gerarIndice(deps)
    expect(JSON.parse(gravados['src/api/indice-atual.json'])).toEqual({
      arquivo: `indice-busca-${HOJE}.json`,
    })
  })

  it('apaga o índice da data anterior e deixa os outros arquivos de public/', async () => {
    const { deps, apagados } = falso({
      emPublic: [
        'favicon.svg',
        'indice-busca-2026-11-01.json',
        `indice-busca-${HOJE}.json`,
      ],
    })
    await gerarIndice(deps)
    expect(apagados).toEqual(['public/indice-busca-2026-11-01.json'])
  })

  it('consulta o MusicBrainz em lotes de 100, com 1,1 s entre os pedidos', async () => {
    const { deps, pedidosAo, esperas } = falso({ albuns: 250 })
    await gerarIndice(deps)
    const lotes = pedidosAo('/ws/2/release-group').map(
      (p) => new URL(p).searchParams.get('query')!.split(' OR ').length,
    )
    expect(lotes).toEqual([100, 100, 50])
    expect(esperas.filter((ms) => ms === 1100).length).toBeGreaterThanOrEqual(2)
  })

  it('para de consultar quando já tem 1000 discos de estúdio', async () => {
    const { deps, pedidosAo, indice } = falso({ albuns: 3000 })
    await gerarIndice(deps)
    expect(pedidosAo('/ws/2/release-group')).toHaveLength(10)
    expect(indice().albuns).toHaveLength(1000)
  })

  it('segue o ranking além dos 1000 quando parte dele não é disco de estúdio', async () => {
    const { deps, pedidosAo, indice } = falso({ albuns: 3000, coletaneas: 150 })
    await gerarIndice(deps)
    expect(pedidosAo('/ws/2/release-group')).toHaveLength(12)
    expect(indice().albuns).toHaveLength(1000)
    expect(indice().albuns[0].posicao).toBe(151)
  })

  it('com o ranking de artistas bloqueado, usa os artistas dos álbuns e avisa', async () => {
    const { deps, indice, avisos } = falso({
      albuns: 10,
      bloquearArtistas: true,
    })
    const resumo = await gerarIndice(deps)
    expect(resumo.artistasTiradosDosAlbuns).toBe(true)
    expect(indice().artistas.map((a) => a.mbid)).toEqual(
      Array.from({ length: 7 }, (_, i) => `artista-${i}`),
    )
    expect(avisos.join('\n')).toMatch(/ranking de artistas/i)
  })

  it('com o ranking de artistas fora do ar (503), também usa os artistas dos álbuns', async () => {
    const { deps, indice } = falso({ albuns: 10, artistasFora: true })
    const resumo = await gerarIndice(deps)
    expect(resumo.artistasTiradosDosAlbuns).toBe(true)
    expect(indice().artistas).toHaveLength(7)
  })

  it('com o ranking de álbuns bloqueado, para sem gravar nem apagar nada', async () => {
    const { deps, gravados, apagados } = falso({
      bloquearAlbuns: true,
      emPublic: ['indice-busca-2026-11-01.json'],
    })
    await expect(gerarIndice(deps)).rejects.toBeInstanceOf(RespostaNaoJson)
    expect(gravados).toEqual({})
    expect(apagados).toEqual([])
  })
})
