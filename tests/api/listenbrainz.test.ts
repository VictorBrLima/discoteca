// As fixtures são os 30 primeiros itens da resposta gravada, que tem mais de
// mil itens e 1,4 MB por artista.
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ErroApi } from '../../src/api/erros'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import {
  criarListenBrainz,
  type ListenBrainz,
} from '../../src/api/listenbrainz'
import albuns from '../fixtures/listenbrainz/albuns-populares-radiohead-30-primeiros.json'
import faixas from '../fixtures/listenbrainz/faixas-populares-radiohead-30-primeiras.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const BASE = 'https://api.listenbrainz.org/1/popularity'
const URL_FAIXAS = `${BASE}/top-recordings-for-artist/${RADIOHEAD}`
const URL_ALBUNS = `${BASE}/top-release-groups-for-artist/${RADIOHEAD}`

let cache: Cache
let lb: ListenBrainz

beforeEach(() => {
  cache = new Cache('teste-listenbrainz')
  lb = criarListenBrainz(
    criarCliente({
      cache,
      filas: { ListenBrainz: new Fila(0) },
      esperaBaseMs: 0,
    }),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
})

describe('ListenBrainz: Primeiras impressões', () => {
  it('traz as cinco faixas mais ouvidas, com o disco de cada uma', async () => {
    servidor.use(http.get(URL_FAIXAS, () => HttpResponse.json(faixas)))
    const { dado } = await lb.faixasMaisOuvidas(RADIOHEAD)
    expect(dado.map((f) => `${f.titulo} · ${f.disco}`)).toEqual([
      'Karma Police · OK Computer',
      'Paranoid Android · OK Computer',
      'No Surprises · OK Computer',
      'All I Need · In Rainbows',
      'Creep · Pablo Honey',
    ])
    expect(dado[0].id).toBe('9e2ad5bc-c6f9-40d2-a36f-3122ee2072a3')
  })

  it('a mesma música em duas gravações conta uma vez', async () => {
    const repetida = {
      ...faixas[0],
      recording_mbid: 'outra',
      recording_name: 'Karma police',
    }
    servidor.use(
      http.get(URL_FAIXAS, () =>
        HttpResponse.json([faixas[0], repetida, faixas[1]]),
      ),
    )
    const { dado } = await lb.faixasMaisOuvidas(RADIOHEAD)
    expect(dado.map((f) => f.titulo)).toEqual([
      'Karma Police',
      'Paranoid Android',
    ])
  })

  it('traz o álbum mais ouvido, pelo release group', async () => {
    servidor.use(http.get(URL_ALBUNS, () => HttpResponse.json(albuns)))
    const { dado } = await lb.albumMaisOuvido(RADIOHEAD)
    expect(dado).toEqual({
      id: '6e335887-60ba-38f0-95af-fae7774336bf',
      titulo: 'In Rainbows',
      ano: 2007,
    })
  })

  it('as escutas de várias gravações vêm num pedido só, por POST, e ficam no cache', async () => {
    const corpos: unknown[] = []
    servidor.use(
      http.post(`${BASE}/recording`, async ({ request }) => {
        corpos.push(await request.json())
        return HttpResponse.json([
          { recording_mbid: 'a', total_listen_count: 7, total_user_count: 2 },
          { recording_mbid: 'b', total_listen_count: null },
        ])
      }),
    )
    const { dado } = await lb.escutasDasGravacoes(['a', 'b'])
    expect(dado).toEqual(new Map([['a', 7]]))
    await lb.escutasDasGravacoes(['a', 'b'])
    expect(corpos).toEqual([{ recording_mbids: ['a', 'b'] }])
    // Outra lista é outro pedido, mesmo com o endereço igual.
    await lb.escutasDasGravacoes(['a'])
    expect(corpos).toHaveLength(2)
  })

  it('artista sem dados: nenhuma faixa e nenhum álbum, sem erro', async () => {
    servidor.use(
      http.get(URL_FAIXAS, () => HttpResponse.json([])),
      http.get(URL_ALBUNS, () => HttpResponse.json([])),
    )
    expect((await lb.faixasMaisOuvidas(RADIOHEAD)).dado).toEqual([])
    expect((await lb.albumMaisOuvido(RADIOHEAD)).dado).toBeNull()
  })

  it('guarda no cache só o resumo, não a resposta inteira', async () => {
    servidor.use(http.get(URL_FAIXAS, () => HttpResponse.json(faixas)))
    const { dado } = await lb.faixasMaisOuvidas(RADIOHEAD)
    expect((await cache.ler(URL_FAIXAS))?.dado).toEqual(dado)
  })

  it('a verificação antirrobô (200 com HTML) vira ErroApi', async () => {
    servidor.use(
      http.get(URL_FAIXAS, () => HttpResponse.html('<html>Verificando</html>')),
    )
    await expect(lb.faixasMaisOuvidas(RADIOHEAD)).rejects.toBeInstanceOf(
      ErroApi,
    )
  })
})
