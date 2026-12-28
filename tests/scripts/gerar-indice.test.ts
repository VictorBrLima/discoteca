import { describe, expect, it } from 'vitest'
import {
  acrescentarOsDaCasa,
  atualizarMusicas,
  gerarIndice,
  refazerIndice,
  type Dependencias,
} from '../../scripts/indice/gerar'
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
  /** Quantas respostas 503 a busca de gravações dá antes de responder. */
  recusasDeGravacoes?: number
  /** O ranking de músicas do ListenBrainz devolve a verificação antirrobô. */
  bloquearMusicas?: boolean
  /** Arquivos que já estão em public/. */
  emPublic?: string[]
  /** A busca de artistas por `arid:` no MusicBrainz responde sempre 503. */
  artistasMBFora?: boolean
  /** Só o lote de artistas do MusicBrainz com este número (1, 2…) responde 503. */
  loteMBFora?: number
  /** O SPARQL do Wikidata responde sempre 503. */
  wikidataFora?: boolean
  /** O índice publicado que `refazerIndice` lê; null quando não há. */
  indiceAtual?: IndiceDeBusca | null
  /** Os artistas dos discos das trilhas. */
  dasTrilhas?: string[]
  /** Os brasileiros do Wikidata, com quantas pessoas ouviram cada um. */
  brasileiros?: Record<string, number>
}

/** Rede, disco e console falsos que respondem pela URL pedida. */
function falso(cenario: Cenario = {}) {
  const {
    albuns = 3,
    coletaneas = 0,
    bloquearAlbuns = false,
    bloquearArtistas = false,
    artistasFora = false,
    bloquearMusicas = false,
    recusasDeGravacoes = 0,
    emPublic = [],
    artistasMBFora = false,
    loteMBFora,
    wikidataFora = false,
    indiceAtual = null,
    dasTrilhas = [],
    brasileiros = {},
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
    if (url.pathname === '/1/stats/sitewide/recordings') {
      if (bloquearMusicas) return PAGINA_ANTIRROBO
      const recordings = [
        { recording_mbid: 'creep' },
        { recording_mbid: null },
        { recording_mbid: 'creep-ao-vivo' },
        { recording_mbid: 'karma' },
        { recording_mbid: 'creep-coletanea' },
      ].slice(Number(url.searchParams.get('offset')))
      return JSON.stringify({ payload: { recordings } })
    }
    if (url.pathname === '/ws/2/recording') {
      const ids = [...url.searchParams.get('query')!.matchAll(/rid:(\S+)/g)]
      // Fora de ordem, como o MusicBrainz responde.
      const recordings = ids.reverse().map(([, id]) => ({
        id,
        title: id.startsWith('creep') ? 'Creep' : 'Karma Police',
        ...(id === 'creep-ao-vivo' && { disambiguation: 'live' }),
        'artist-credit': [
          { name: 'Radiohead', artist: { id: 'radiohead', name: 'Radiohead' } },
        ],
        releases: [
          {
            id: `ed-${id}`,
            title: 'Disco',
            status: 'Official',
            date: '1993',
            'release-group': {
              id: `rg-${id}`,
              title: 'Disco',
              'primary-type': 'Album',
              'secondary-types':
                id === 'creep-coletanea' ? ['Compilation'] : [],
            },
          },
        ],
      }))
      return JSON.stringify({ recordings })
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
    if (url.pathname === '/ws/2/artist') {
      const ids = [...url.searchParams.get('query')!.matchAll(/arid:(\S+)/g)]
      const artists = ids.map(([, id]) => ({
        id,
        name: id,
        country: 'GB',
        type: 'Group',
        disambiguation: '',
      }))
      return JSON.stringify({ artists })
    }
    if (url.pathname === '/1/popularity/artist')
      return JSON.stringify(
        Object.entries(brasileiros).map(([artist_mbid, total]) => ({
          artist_mbid,
          total_user_count: total,
        })),
      )
    if (url.searchParams.get('query')?.includes('wd:Q155'))
      return JSON.stringify({
        results: {
          bindings: Object.keys(brasileiros).map((id) => ({
            mbid: { value: id },
          })),
        },
      })
    if (url.hostname === 'query.wikidata.org') {
      const ids = [...url.searchParams.get('query')!.matchAll(/"([^"]+)"/g)]
      const bindings = ids.map(([, id]) => ({
        mbid: { type: 'literal', value: id },
        foto: {
          type: 'uri',
          value: `http://commons.wikimedia.org/wiki/Special:FilePath/Foto%20de%20${id}.jpg`,
        },
      }))
      return JSON.stringify({
        head: { vars: ['mbid', 'foto'] },
        results: { bindings },
      })
    }
    throw new Error(`pedido inesperado: ${url}`)
  }

  let lotesMB = 0
  /** O lote `loteMBFora` falha também quando é pedido de novo, no fim. */
  let urlFora: string | undefined
  let recusas = 0
  const deps: Dependencias = {
    obter: async (url) => {
      pedidos.push(url)
      const endereco = new URL(url)
      if (artistasFora && endereco.pathname === '/1/stats/sitewide/artists')
        return new Response('', { status: 503 })
      if (endereco.pathname === '/ws/2/artist') {
        // As novas tentativas repetem a URL: o lote conta uma vez só.
        if (!pedidos.slice(0, -1).includes(url)) lotesMB++
        if (lotesMB === loteMBFora) urlFora ??= url
        if (artistasMBFora || url === urlFora)
          return new Response('', { status: 503 })
      }
      if (
        endereco.pathname === '/ws/2/recording' &&
        recusas++ < recusasDeGravacoes
      )
        return new Response('', { status: 503 })
      if (wikidataFora && endereco.hostname === 'query.wikidata.org')
        return new Response('', { status: 503 })
      return new Response(responder(endereco), { status: 200 })
    },
    esperar: async (ms) => {
      esperas.push(ms)
    },
    hoje: () => HOJE,
    listarPublic: async () => emPublic,
    lerIndiceAtual: async () => indiceAtual,
    lerArtistasCertos: async () => dasTrilhas,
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
  const pedidosA = (servidor: string) =>
    pedidos.filter((p) => new URL(p).hostname === servidor)

  return {
    deps,
    pedidos,
    pedidosAo,
    pedidosA,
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
      musicas: 2,
      artistasTiradosDosAlbuns: false,
    })
    expect(indice().versao).toBe(HOJE)
    expect(indice().artistas.map((a) => a.nome)).toEqual([
      'Radiohead',
      'Beyoncé',
    ])
    expect(indice().albuns.map((a) => a.mbid)).toEqual(['rg-0', 'rg-1', 'rg-2'])
  })

  it('as músicas do ranking, uma vez cada, na posição da gravação mais ouvida (F1-15)', async () => {
    const { deps, indice, pedidosAo } = falso()
    const resumo = await gerarIndice(deps)
    expect(resumo.musicas).toBe(2)
    expect(pedidosAo('/ws/2/recording')).toHaveLength(1)
    expect(indice().musicas).toEqual([
      {
        mbid: 'creep',
        nome: 'Creep',
        nomeSemAcentos: 'creep',
        artista: 'Radiohead',
        artistaMbid: 'radiohead',
        album: 'Disco',
        albumMbid: 'rg-creep',
        edicaoMbid: 'ed-creep',
        posicao: 1,
      },
      expect.objectContaining({ mbid: 'karma', posicao: 4 }),
    ])
  })

  it('um lote de músicas recusado é pedido de novo no fim, e só então vira aviso', async () => {
    const umaVolta = falso({ recusasDeGravacoes: 4 })
    await gerarIndice(umaVolta.deps)
    expect(umaVolta.indice().musicas).toHaveLength(2)
    expect(umaVolta.avisos.join()).not.toContain('gravações')

    const semVolta = falso({ recusasDeGravacoes: 99 })
    await gerarIndice(semVolta.deps)
    expect(semVolta.indice().musicas).toEqual([])
    expect(semVolta.avisos.join()).toContain('4 gravações ficam de fora')
  })

  it('só as músicas: os artistas e os álbuns publicados ficam como estão', async () => {
    const artista = {
      mbid: 'mo',
      nome: 'MØ',
      nomeSemAcentos: 'mo',
      posicao: 9,
      pais: 'DK',
    }
    const { deps, indice, pedidosAo } = falso({
      indiceAtual: { versao: '', artistas: [artista], albuns: [] },
    })
    await atualizarMusicas(deps)
    expect(indice().artistas).toEqual([artista])
    expect(indice().musicas).toHaveLength(2)
    expect(pedidosAo('/ws/2/artist')).toEqual([])
  })

  it('com o ranking de músicas bloqueado, ficam as do índice publicado, com um aviso', async () => {
    const musica = {
      mbid: 'antiga',
      nome: 'Antiga',
      nomeSemAcentos: 'antiga',
      artista: 'A',
      artistaMbid: 'a',
      album: 'B',
      albumMbid: 'b',
      edicaoMbid: 'e',
      posicao: 9,
    }
    const { deps, indice, avisos } = falso({
      bloquearMusicas: true,
      indiceAtual: { versao: '', artistas: [], albuns: [], musicas: [musica] },
    })
    await gerarIndice(deps)
    expect(indice().musicas).toEqual([musica])
    expect(avisos.join()).toContain('ranking de músicas')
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

describe('dados dos artistas (país, tipo, desambiguação e foto)', () => {
  it('a geração a partir dos rankings também completa os artistas', async () => {
    const { deps, indice } = falso()
    await gerarIndice(deps)
    expect(indice().artistas[0]).toEqual({
      mbid: 'radiohead',
      nome: 'Radiohead',
      nomeSemAcentos: 'radiohead',
      posicao: 1,
      pais: 'GB',
      tipo: 'Group',
      foto: 'Foto de radiohead.jpg',
    })
  })
})

describe('acrescentarOsDaCasa (decisão 0098)', () => {
  const POUCO = '00000000-0000-4000-8000-000000000001'
  const MUITO = '00000000-0000-4000-8000-000000000002'
  const DA_TRILHA = '00000000-0000-4000-8000-000000000003'

  it('os das trilhas e os brasileiros entram depois do ranking, do mais ao menos ouvido', async () => {
    const { deps, gravados } = falso({
      indiceAtual: {
        versao: 1,
        geradoEm: '2026-12-01',
        artistas: [
          { mbid: 'x', nome: 'X', nomeSemAcentos: 'x', posicao: 1 },
          { mbid: MUITO, nome: 'Já está', nomeSemAcentos: 'ja', posicao: 2 },
        ],
        albuns: [],
        musicas: [],
      } as unknown as IndiceDeBusca,
      dasTrilhas: [DA_TRILHA],
      // Um id malformado no Wikidata não vai à consulta.
      brasileiros: { [POUCO]: 5, [MUITO]: 900, 'nao-e-id': 3 },
    })
    await acrescentarOsDaCasa(deps)
    const { artistas } = JSON.parse(gravados[ARQUIVO]) as IndiceDeBusca
    const novos = artistas.slice(2).map((a) => a.mbid)
    expect(artistas.slice(0, 2).map((a) => a.mbid)).toEqual(['x', MUITO])
    expect(novos).toContain(DA_TRILHA)
    expect(novos).toContain(POUCO)
    expect(novos.indexOf(POUCO)).toBe(0)
    expect(novos).not.toContain('nao-e-id')
    expect(artistas.map((a) => a.posicao)).toEqual(
      artistas.map((_, i) => i + 1),
    )
  })
})

describe('refazerIndice (a partir do índice publicado)', () => {
  /** O índice publicado, com `n` artistas e o MØ ainda com o nome antigo. */
  function publicado(n = 2): IndiceDeBusca {
    return {
      versao: '2026-12-15',
      artistas: Array.from({ length: n }, (_, i) =>
        i === 1
          ? { mbid: 'mo', nome: 'MØ', nomeSemAcentos: 'mø', posicao: 724 }
          : {
              mbid: `artista-${i}`,
              nome: `Artista ${i}`,
              nomeSemAcentos: `artista ${i}`,
              posicao: i + 1,
            },
      ),
      albuns: [
        {
          mbid: 'aenima',
          nome: 'Ænima',
          nomeSemAcentos: 'ænima',
          artista: 'TOOL',
          artistaMbid: 'tool',
          ano: 1996,
          posicao: 40,
        },
      ],
    }
  }

  it('mantém os artistas e os álbuns do índice publicado, com a data de hoje', async () => {
    const { deps, indice } = falso({ indiceAtual: publicado() })
    const resumo = await refazerIndice(deps)
    expect(resumo).toEqual({
      arquivo: `indice-busca-${HOJE}.json`,
      artistas: 2,
      albuns: 1,
      musicas: 0,
      artistasTiradosDosAlbuns: false,
    })
    expect(indice().versao).toBe(HOJE)
    expect(indice().artistas.map((a) => [a.mbid, a.posicao])).toEqual([
      ['artista-0', 1],
      ['mo', 724],
    ])
    expect(indice().albuns.map((a) => [a.mbid, a.posicao])).toEqual([
      ['aenima', 40],
    ])
  })

  it('recalcula o nome sem acentos ("MØ" vira "mo", "Ænima" vira "aenima")', async () => {
    const { deps, indice } = falso({ indiceAtual: publicado() })
    await refazerIndice(deps)
    expect(indice().artistas[1].nomeSemAcentos).toBe('mo')
    expect(indice().albuns[0].nomeSemAcentos).toBe('aenima')
  })

  it('não vai ao ListenBrainz', async () => {
    const { deps, pedidosA } = falso({ indiceAtual: publicado() })
    await refazerIndice(deps)
    expect(pedidosA('api.listenbrainz.org')).toEqual([])
  })

  it('completa os artistas: lotes de 100 no MusicBrainz e de 50 no Wikidata, com 1,1 s entre os pedidos', async () => {
    const { deps, pedidosAo, pedidosA, esperas, indice } = falso({
      indiceAtual: publicado(250),
    })
    await refazerIndice(deps)
    const lotesMB = pedidosAo('/ws/2/artist').map(
      (p) => new URL(p).searchParams.get('query')!.split(' OR ').length,
    )
    expect(lotesMB).toEqual([100, 100, 50])
    expect(pedidosA('query.wikidata.org')).toHaveLength(5)
    expect(esperas.filter((ms) => ms === 1100).length).toBeGreaterThanOrEqual(6)
    expect(indice().artistas[1]).toMatchObject({
      pais: 'GB',
      tipo: 'Group',
      foto: 'Foto de mo.jpg',
    })
  })

  it('com o Wikidata fora, grava o índice sem fotos e avisa', async () => {
    const { deps, indice, avisos } = falso({
      indiceAtual: publicado(),
      wikidataFora: true,
    })
    await refazerIndice(deps)
    expect(indice().artistas[0]).not.toHaveProperty('foto')
    expect(indice().artistas[0]).toMatchObject({ pais: 'GB' })
    expect(avisos.join('\n')).toMatch(/Wikidata/)
  })

  it('com a busca de artistas do MusicBrainz fora, grava o índice sem país e tipo e avisa', async () => {
    const { deps, indice, avisos } = falso({
      indiceAtual: publicado(),
      artistasMBFora: true,
    })
    await refazerIndice(deps)
    expect(indice().artistas[0]).not.toHaveProperty('pais')
    expect(indice().artistas[0]).toHaveProperty('foto')
    expect(avisos.join('\n')).toMatch(/MusicBrainz/)
  })

  it('um lote do MusicBrainz ocupado não impede os seguintes, e o aviso diz quantos ficaram sem os dados', async () => {
    const { deps, indice, avisos } = falso({
      indiceAtual: publicado(250),
      loteMBFora: 2,
    })
    await refazerIndice(deps)
    const comTipo = indice().artistas.map((a) => 'tipo' in a)
    expect(comTipo.slice(0, 100).every(Boolean)).toBe(true)
    expect(comTipo.slice(100, 200).some(Boolean)).toBe(false)
    expect(comTipo.slice(200).every(Boolean)).toBe(true)
    expect(avisos.join('\n')).toMatch(/100 artistas/)
  })

  it('aponta o app para o arquivo novo e apaga o anterior', async () => {
    const { deps, gravados, apagados } = falso({
      indiceAtual: publicado(),
      emPublic: ['indice-busca-2026-12-15.json', `indice-busca-${HOJE}.json`],
    })
    await refazerIndice(deps)
    expect(JSON.parse(gravados['src/api/indice-atual.json'])).toEqual({
      arquivo: `indice-busca-${HOJE}.json`,
    })
    expect(apagados).toEqual(['public/indice-busca-2026-12-15.json'])
  })

  it('sem índice publicado, para sem gravar nem apagar nada', async () => {
    const { deps, gravados, apagados } = falso({
      indiceAtual: null,
      emPublic: ['favicon.svg'],
    })
    await expect(refazerIndice(deps)).rejects.toThrow(/índice publicado/i)
    expect(gravados).toEqual({})
    expect(apagados).toEqual([])
  })
})
