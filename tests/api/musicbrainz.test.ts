import { type JsonBodyType } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { ErroApi } from '../../src/api/erros'
import { Fila } from '../../src/api/fila'
import {
  criarMusicBrainz,
  LIMITE_DA_DISCOGRAFIA,
  type MusicBrainz,
} from '../../src/api/musicbrainz'
import { fichaDoArtista, linksDoArtista } from '../../src/dominio/artista'
import { paginasDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import buscaAlbuns from '../fixtures/musicbrainz/busca-album-ok-computer.json'
import albumOkComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import albunsPorNome from '../fixtures/musicbrainz/albuns-por-nome.json'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import buscaArtistas from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import edicoes from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import faixas from '../fixtures/musicbrainz/faixas-ok-computer.json'
import isrcKarmaPolice from '../fixtures/musicbrainz/isrc-karma-police.json'
import { faixaDaCurtida } from '../../src/dominio/curtidas'
import { servidor } from '../msw/servidor'

const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const EDICAO_1997 = '1834eae1-741b-3c03-9ca5-0df3decb43ea'

let cache: Cache
let mb: MusicBrainz

beforeEach(() => {
  cache = new Cache('teste-musicbrainz')
  mb = criarMusicBrainz(
    criarCliente({
      cache,
      filas: { MusicBrainz: new Fila(0) },
      esperaBaseMs: 0,
    }),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
})

describe('MusicBrainz', () => {
  it('traz todas as edições de um álbum, página por página', async () => {
    // A fixture tem as 39 edições numa página; aqui o servidor as entrega de
    // 15 em 15, para exercitar a paginação com dado real.
    const pedidos: URL[] = []
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', ({ request }) => {
        const url = new URL(request.url)
        pedidos.push(url)
        const offset = Number(url.searchParams.get('offset') ?? 0)
        return HttpResponse.json({
          ...edicoes,
          'release-offset': offset,
          releases: edicoes.releases.slice(offset, offset + 15),
        })
      }),
    )

    const r = await mb.edicoes(OK_COMPUTER)

    expect(r.dado).toHaveLength(39)
    expect(r.dado.map((e) => e.id)).toEqual(edicoes.releases.map((e) => e.id))
    expect(pedidos.map((u) => u.searchParams.get('offset'))).toEqual([
      '0',
      '15',
      '30',
    ])
    for (const u of pedidos) {
      expect(u.searchParams.get('release-group')).toBe(OK_COMPUTER)
      expect(u.searchParams.get('inc')).toBe('url-rels release-groups media')
      expect(u.searchParams.get('limit')).toBe('100')
    }
  })

  it('traz as faixas só da edição exibida', async () => {
    const pedidos: URL[] = []
    servidor.use(
      http.get(
        `https://musicbrainz.org/ws/2/release/${EDICAO_1997}`,
        ({ request }) => {
          pedidos.push(new URL(request.url))
          return HttpResponse.json(faixas)
        },
      ),
    )

    const r = await mb.faixas(EDICAO_1997)

    expect(r.dado.media[0].tracks).toHaveLength(12)
    expect(r.dado.media[0].tracks?.[0].title).toBe('Airbag')
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0].searchParams.get('inc')).toBe(
      'recordings labels artist-rels',
    )
  })

  it('edições já carregadas abrem do cache, sem ir à rede', async () => {
    let chamadas = 0
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', () => {
        chamadas++
        return HttpResponse.json(edicoes)
      }),
    )
    await mb.edicoes(OK_COMPUTER)
    await mb.edicoes(OK_COMPUTER)
    expect(chamadas).toBe(1)
  })
})

describe('busca no MusicBrainz (F1-5)', () => {
  /** Registra a resposta da busca e guarda os pedidos feitos. */
  function servirBusca(caminho: string, corpo: JsonBodyType) {
    const pedidos: URL[] = []
    servidor.use(
      http.get(`https://musicbrainz.org/ws/2/${caminho}`, ({ request }) => {
        pedidos.push(new URL(request.url))
        return HttpResponse.json(corpo)
      }),
    )
    return pedidos
  }

  it('busca artistas pelo texto, até 25, na ordem do MusicBrainz', async () => {
    const pedidos = servirBusca('artist', buscaArtistas)

    const r = await mb.buscarArtistas('Radiohead')

    expect(pedidos).toHaveLength(1)
    expect(pedidos[0].searchParams.get('query')).toBe('radiohead')
    expect(pedidos[0].searchParams.get('limit')).toBe('25')
    expect(r.dado.map((a) => a.name)).toEqual(
      buscaArtistas.artists.map((a) => a.name),
    )
  })

  it('cada artista traz score, país, tipo e desambiguação', async () => {
    servirBusca('artist', buscaArtistas)

    const r = await mb.buscarArtistas('radiohead')

    expect(r.dado[0]).toMatchObject({
      id: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
      name: 'Radiohead',
      score: 100,
      country: 'GB',
      type: 'Group',
    })
    expect(r.dado[1]).toMatchObject({
      name: 'On a Friday',
      disambiguation: 'pre‐Radiohead group, until 1991',
    })
  })

  it('escapa a sintaxe da busca e usa minúsculas: "AC/DC" e "AND" não quebram a consulta', async () => {
    const pedidos = servirBusca('artist', { artists: [] })

    await mb.buscarArtistas('AC/DC')
    await mb.buscarArtistas('Simon AND Garfunkel (live)')

    expect(pedidos.map((u) => u.searchParams.get('query'))).toEqual([
      'ac\\/dc',
      'simon and garfunkel \\(live\\)',
    ])
  })

  it('com o MusicBrainz fora, a busca falha com o erro da fonte', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/artist',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )

    const erro = await mb.buscarArtistas('radiohead').catch((e: unknown) => e)

    expect(erro).toBeInstanceOf(ErroApi)
    expect(erro).toMatchObject({ fonte: 'MusicBrainz', tipo: 'fora' })
  })

  it('a busca de um texto que já mudou sai da fila, e as de tipos diferentes convivem (0102)', async () => {
    const mbComFila = criarMusicBrainz(
      criarCliente({
        cache,
        filas: { MusicBrainz: new Fila(100) },
        esperaBaseMs: 0,
      }),
    )
    const pedidos = servirBusca('artist', { artists: [] })
    servirBusca('release-group', { 'release-groups': [] })

    // A primeira passa; as seguintes só têm vez 100 ms depois, e a segunda
    // desiste antes disso.
    const desistencia = new AbortController()
    await mbComFila.buscarArtistas('r')
    const segunda = mbComFila.buscarArtistas('ra', {
      signal: desistencia.signal,
    })
    const terceira = mbComFila.buscarArtistas('rad')

    const albuns = mbComFila.buscarAlbuns('rad')
    desistencia.abort()

    await expect(segunda).rejects.toMatchObject({ name: 'AbortError' })
    await expect(terceira).resolves.toBeDefined()
    await expect(albuns).resolves.toBeDefined()
    expect(pedidos.map((u) => u.searchParams.get('query'))).toEqual([
      'r',
      'rad',
    ])
  })

  it('busca álbuns pelo texto, só entre os de tipo primário Album, até 25', async () => {
    const pedidos = servirBusca('release-group', buscaAlbuns)

    await mb.buscarAlbuns('OK Computer')

    expect(pedidos).toHaveLength(1)
    expect(pedidos[0].searchParams.get('query')).toBe(
      '(ok computer) AND primarytype:album',
    )
    expect(pedidos[0].searchParams.get('limit')).toBe('25')
  })

  it('devolve os álbuns como vieram, na ordem do MusicBrainz, com os tipos para o filtro de discos originais', async () => {
    // O filtro (história 9) é regra de domínio e fica na tela, com
    // tipoDeLancamento: aqui vêm também o remix e as coletâneas.
    servirBusca('release-group', buscaAlbuns)

    const r = await mb.buscarAlbuns('ok computer')

    expect(r.dado.map((g) => g.id)).toEqual(
      buscaAlbuns['release-groups'].map((g) => g.id),
    )
    expect(r.dado[1]).toMatchObject({
      title: 'OK Computer (8-bit)',
      'primary-type': 'Album',
      'secondary-types': ['Remix'],
    })
  })

  it('cada álbum traz score, ano do primeiro lançamento e crédito do artista', async () => {
    servirBusca('release-group', buscaAlbuns)

    const [ok] = (await mb.buscarAlbuns('ok computer')).dado

    expect(ok).toMatchObject({
      id: 'b1392450-e666-3926-a536-22c65f834433',
      title: 'OK Computer',
      score: 100,
      'first-release-date': '1997-05-21',
    })
    expect(ok['artist-credit']?.[0]).toMatchObject({
      name: 'Radiohead',
      artist: { id: 'a74b1b7f-71a5-4011-9441-d0b5e4122711' },
    })
  })

  it('busca músicas por todas as palavras, a última pelo começo, ou com o artista no fim (F1-15)', async () => {
    const pedidos = servirBusca('recording', { recordings: [] })

    expect((await mb.buscarMusicas('Hurt Johnny  Cash')).dado).toEqual([])
    await mb.buscarMusicas('AC/DC')

    const [query, comBarra] = pedidos.map((p) => p.searchParams.get('query')!)
    expect(query).toContain(
      '+(recording:(+hurt +johnny +(cash OR cash*))' +
        ' OR (recording:"hurt" AND artist:"johnny cash")' +
        ' OR (recording:"hurt johnny" AND artist:"cash")) +status:official -comment:live',
    )
    expect(comBarra).toContain('+(ac\\/dc OR ac\\/dc*)')
    expect(pedidos[0].searchParams.get('limit')).toBe('100')
  })

  it('lançamentos dos artistas: a janela de datas, sem ao vivo nem coletânea, o mais novo primeiro (F1-16)', async () => {
    const album = (id: string, data: string, secundarios: string[] = []) => ({
      id,
      title: id,
      score: 100,
      'primary-type': 'Album',
      'secondary-types': secundarios,
      'first-release-date': data,
    })
    const pedidos = servirBusca('release-group', {
      count: 3,
      'release-groups': [
        album('antigo', '2026-09-01'),
        album('ao-vivo', '2026-12-01', ['Live']),
        album('novo', '2026-11-20'),
      ],
    })
    const { dado } = await mb.lancamentosDosArtistas(
      ['a', 'b'],
      '2026-08-23',
      '2026-12-21',
    )
    expect(pedidos[0].searchParams.get('query')).toBe(
      'arid:(a OR b) AND primarytype:album AND firstreleasedate:[2026-08-23 TO 2026-12-21]',
    )
    expect(pedidos[0].searchParams.get('limit')).toBe('100')
    expect(dado.map((a) => a.id)).toEqual(['novo', 'antigo'])
  })

  it('os lançamentos de um país juntam as páginas antes de ordenar (Fase 6)', async () => {
    const pedidos: URL[] = []
    const edicao = (id: string, date: string, secundario = false) => ({
      id: `r-${id}`,
      score: 100,
      date,
      'release-group': {
        id,
        title: id,
        'primary-type': 'Album',
        'secondary-types': secundario ? ['Live'] : [],
      },
    })
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', ({ request }) => {
        const url = new URL(request.url)
        pedidos.push(url)
        return HttpResponse.json(
          url.searchParams.get('offset') === '0'
            ? {
                count: 150,
                releases: [
                  edicao('meio', '2026-12-10'),
                  edicao('vivo', '2026-12-20', true),
                ],
              }
            : {
                count: 150,
                releases: [
                  edicao('novo', '2026-12-21'),
                  edicao('meio', '2026-12-10'),
                ],
              },
        )
      }),
    )
    const { dado } = await mb.lancamentosNoPais(
      'BR',
      '2026-11-23',
      '2026-12-23',
    )
    expect(pedidos.map((p) => p.searchParams.get('offset'))).toEqual([
      '0',
      '100',
    ])
    expect(pedidos[0].searchParams.get('query')).toBe(
      'country:BR AND date:[2026-11-23 TO 2026-12-23] AND primarytype:album AND status:official',
    )
    expect(dado.map((a) => a.id)).toEqual(['novo', 'meio'])
  })

  it('a busca de álbuns também escapa a sintaxe', async () => {
    const pedidos = servirBusca('release-group', { 'release-groups': [] })

    await mb.buscarAlbuns('Back in Black: AC/DC')

    expect(pedidos[0].searchParams.get('query')).toBe(
      '(back in black\\: ac\\/dc) AND primarytype:album',
    )
  })
})

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'

describe('artista no MusicBrainz (F1-6)', () => {
  it('traz o artista pelo MBID com links, integrantes, gêneros e tags, que a Ficha lê', async () => {
    const pedidos: URL[] = []
    servidor.use(
      http.get(
        `https://musicbrainz.org/ws/2/artist/${RADIOHEAD}`,
        ({ request }) => {
          pedidos.push(new URL(request.url))
          return HttpResponse.json(artistaRadiohead)
        },
      ),
    )

    const r = await mb.artista(RADIOHEAD)

    expect(pedidos[0].searchParams.get('inc')).toBe(
      'url-rels artist-rels genres tags',
    )
    expect(r.dado).toMatchObject({
      id: RADIOHEAD,
      name: 'Radiohead',
      country: 'GB',
      type: 'Group',
    })
    // O tipo da API serve direto às regras do domínio.
    expect(fichaDoArtista(r.dado).integrantesAtuais).toHaveLength(5)
    expect(linksDoArtista(r.dado)[0].nome).toBe('Site oficial')
  })
})

/** Serve as páginas gravadas pelo offset pedido, como o MusicBrainz. */
function servirDiscografia(
  paginas: ReadonlyArray<{
    'release-group-count': number
    'release-group-offset': number
    'release-groups': unknown[]
  }>,
) {
  const pedidos: URL[] = []
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
      const url = new URL(request.url)
      pedidos.push(url)
      const offset = Number(url.searchParams.get('offset') ?? 0)
      const pagina = paginas.find((p) => p['release-group-offset'] === offset)
      return HttpResponse.json(
        (pagina ?? {
          ...paginas[0],
          'release-group-offset': offset,
          'release-groups': [],
        }) as JsonBodyType,
      )
    }),
  )
  return pedidos
}

describe('discografia no MusicBrainz (F1-6)', () => {
  it('traz os álbuns oficiais do artista, de 100 em 100', async () => {
    const pedidos = servirDiscografia(paginasDaRadiohead)

    const r = await mb.discografia(RADIOHEAD)

    expect(r.dado.total).toBe(108)
    expect(r.dado.grupos).toHaveLength(108)
    expect(new Set(r.dado.grupos.map((g) => g.id)).size).toBe(108)
    expect(pedidos.map((u) => u.searchParams.get('offset'))).toEqual([
      '0',
      '100',
    ])
    for (const u of pedidos) {
      expect(u.searchParams.get('artist')).toBe(RADIOHEAD)
      expect(u.searchParams.get('limit')).toBe('100')
      // Sem os que só têm edição pirata ou promocional (decisão 0023).
      expect(u.searchParams.get('release-group-status')).toBe('website-default')
    }
    expect(r.dado.grupos.find((g) => g.title === 'OK Computer')).toMatchObject({
      'primary-type': 'Album',
      'first-release-date': '1997-05-21',
    })
  })

  it(`para em ${LIMITE_DA_DISCOGRAFIA} álbuns e devolve o total do MusicBrainz`, async () => {
    // Um artista com 1.000 álbuns: as páginas repetem as da Radiohead com
    // ids novos, para cada uma ser diferente.
    const paginas = Array.from({ length: 10 }, (_, i) => ({
      'release-group-count': 1000,
      'release-group-offset': i * 100,
      'release-groups': paginasDaRadiohead[0]['release-groups'].map((g) => ({
        ...g,
        id: `${i}-${g.id}`,
      })),
    }))
    const pedidos = servirDiscografia(paginas)

    const r = await mb.discografia(RADIOHEAD)

    expect(pedidos).toHaveLength(6)
    expect(r.dado.grupos).toHaveLength(LIMITE_DA_DISCOGRAFIA)
    expect(r.dado.total).toBe(1000)
  })

  it('uma página vazia encerra a leitura, mesmo que o total diga que há mais', async () => {
    const pedidos = servirDiscografia([
      { ...paginasDaRadiohead[0], 'release-group-count': 250 },
    ])

    const r = await mb.discografia(RADIOHEAD)

    expect(pedidos).toHaveLength(2)
    expect(r.dado.grupos).toHaveLength(100)
    expect(r.dado.total).toBe(250)
  })

  it('a discografia já carregada abre do cache, sem ir à rede', async () => {
    const pedidos = servirDiscografia(paginasDaRadiohead)
    await mb.discografia(RADIOHEAD)
    const r = await mb.discografia(RADIOHEAD)
    expect(pedidos).toHaveLength(2)
    expect(r.dado.grupos).toHaveLength(108)
  })
})

describe('álbum no MusicBrainz (página mínima, F1-5)', () => {
  it('traz o release group com o crédito do artista', async () => {
    const pedidos: URL[] = []
    servidor.use(
      http.get(
        `https://musicbrainz.org/ws/2/release-group/${OK_COMPUTER}`,
        ({ request }) => {
          pedidos.push(new URL(request.url))
          return HttpResponse.json(albumOkComputer)
        },
      ),
    )

    const r = await mb.album(OK_COMPUTER)

    expect(pedidos[0].searchParams.get('inc')).toBe(
      'artist-credits genres tags url-rels',
    )
    expect(r.dado).toMatchObject({
      id: OK_COMPUTER,
      title: 'OK Computer',
      'first-release-date': '1997-05-21',
    })
    expect(r.dado['artist-credit']?.[0].artist.id).toBe(
      'a74b1b7f-71a5-4011-9441-d0b5e4122711',
    )
  })
})

describe('as gravações de um ISRC (Trazer as Curtidas)', () => {
  const [ISRC] = isrcKarmaPolice.recordings[0].isrcs

  it('o resumo guardado basta para achar o disco original e a posição', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/recording', ({ request }) => {
        const query = new URL(request.url).searchParams.get('query')
        return HttpResponse.json(
          query === `isrc:${ISRC}`
            ? (isrcKarmaPolice as JsonBodyType)
            : { recordings: [] },
        )
      }),
    )
    const { dado } = await mb.gravacoesDoIsrc(ISRC)
    expect(faixaDaCurtida(dado, 'Karma Police')).toMatchObject({
      albumId: OK_COMPUTER,
      retrato: { titulo: 'Karma Police', posicao: '1.6' },
    })
  })

  it('um código inválido não vira pedido', async () => {
    expect((await mb.gravacoesDoIsrc('x OR y')).dado).toEqual([])
  })

  it('albunsPorNome pergunta vários discos num pedido só', async () => {
    let query = ''
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
        query = new URL(request.url).searchParams.get('query') ?? ''
        return HttpResponse.json(albunsPorNome)
      }),
    )
    const { grupos, completo } = await mb.albunsPorNome([
      { titulo: 'OK Computer', artistas: ['Radiohead'], anos: [1996, 1998] },
      { titulo: 'Bremen', artistas: ['ハチ', 'Hachi'] },
    ])
    expect(query).toBe(
      '(releasegroup:"ok computer" AND (artist:"radiohead") AND firstreleasedate:[1996 TO 1998-12-31]) OR (releasegroup:"bremen" AND (artist:"ハチ" OR artist:"hachi"))',
    )
    expect(completo).toBe(true)
    expect(grupos.find((g) => g.title === 'OK Computer')).toMatchObject({
      'first-release-date': '1997-05-21',
      'artist-credit': [{ name: 'Radiohead' }],
    })
    expect(grupos[0]).not.toHaveProperty('releases')
  })
})
