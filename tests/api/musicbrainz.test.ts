import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarMusicBrainz, type MusicBrainz } from '../../src/api/musicbrainz'
import edicoes from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import faixas from '../fixtures/musicbrainz/faixas-ok-computer.json'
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
      expect(u.searchParams.get('inc')).toBe('url-rels release-groups')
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
    expect(r.dado.media[0].tracks[0].title).toBe('Airbag')
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0].searchParams.get('inc')).toBe('recordings')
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
