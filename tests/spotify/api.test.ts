import { describe, expect, it, vi } from 'vitest'
import { criarApiDoSpotify } from '../../src/spotify/api'

interface Chamada {
  metodo: string
  url: URL
  corpo: unknown
  token: string
}

/** Um Spotify falso: responde na ordem dada e anota cada pedido. */
function spotifyFalso(respostas: Array<() => Response>) {
  const chamadas: Chamada[] = []
  const buscar = vi.fn(async (url: URL | string, init?: RequestInit) => {
    chamadas.push({
      metodo: init?.method ?? 'GET',
      url: new URL(url),
      corpo: init?.body ? JSON.parse(init.body as string) : undefined,
      token:
        (init?.headers as Record<string, string> | undefined)?.Authorization ??
        '',
    })
    const proxima = respostas.shift()
    return proxima ? proxima() : new Response(null, { status: 200 })
  })
  return { buscar: buscar as unknown as typeof fetch, chamadas }
}

const json = (corpo: unknown, status = 200, headers = {}) =>
  new Response(JSON.stringify(corpo), { status, headers })

const uris = (n: number) =>
  Array.from(
    { length: n },
    (_, i) => `spotify:track:${String(i).padStart(22, '0')}`,
  )

describe('criarApiDoSpotify', () => {
  it('salva nas Curtidas em lotes de 40, pela busca do endereço', async () => {
    const { buscar, chamadas } = spotifyFalso([])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    await api.salvar(uris(85))
    expect(chamadas.map((c) => c.metodo)).toEqual(['PUT', 'PUT', 'PUT'])
    expect(chamadas[0].url.pathname).toBe('/v1/me/library')
    expect(chamadas[0].url.searchParams.get('uris')?.split(',')).toHaveLength(
      40,
    )
    expect(chamadas[2].url.searchParams.get('uris')?.split(',')).toHaveLength(5)
    expect(chamadas[0].token).toBe('Bearer t')
  })

  it('troca as faixas da playlist: 100 no PUT, o resto no POST', async () => {
    const { buscar, chamadas } = spotifyFalso([])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    await api.trocarFaixas('p1', uris(150))
    expect(chamadas.map((c) => [c.metodo, c.url.pathname])).toEqual([
      ['PUT', '/v1/playlists/p1/items'],
      ['POST', '/v1/playlists/p1/items'],
    ])
    expect((chamadas[0].corpo as { uris: string[] }).uris).toHaveLength(100)
    expect((chamadas[1].corpo as { uris: string[] }).uris).toHaveLength(50)
  })

  it('cria a playlist privada em /me/playlists', async () => {
    const { buscar, chamadas } = spotifyFalso([() => json({ id: 'p9' }, 201)])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    expect(await api.criarPlaylist('Lista', 'desc')).toBe('p9')
    expect(chamadas[0].url.pathname).toBe('/v1/me/playlists')
    expect(chamadas[0].corpo).toEqual({
      name: 'Lista',
      public: false,
      description: 'desc',
    })
  })

  it('lê as faixas do álbum página por página', async () => {
    const item = (n: number) => ({
      uri: `u${n}`,
      name: `F${n}`,
      disc_number: 1,
      track_number: n,
    })
    const { buscar, chamadas } = spotifyFalso([
      () => json({ items: [item(1)], next: 'mais' }),
      () => json({ items: [item(2)], next: null }),
    ])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    expect((await api.faixasDoAlbum('a1')).map((f) => f.uri)).toEqual([
      'u1',
      'u2',
    ])
    expect(chamadas[1].url.searchParams.get('offset')).toBe('50')
  })

  it('lê as Curtidas página por página, sem as faixas locais', async () => {
    const item = (n: number, extra = {}) => ({
      added_at: '2026-11-01T10:00:00Z',
      track: {
        uri: `spotify:track:${n}`,
        name: `F${n}`,
        external_ids: { isrc: 'gbaye9700002' },
        artists: [{ name: 'A' }, { name: 'B' }],
        album: { name: 'Disco' },
        ...extra,
      },
    })
    const { buscar, chamadas } = spotifyFalso([
      () =>
        json({ items: [item(1), item(2, { is_local: true })], next: 'mais' }),
      () => json({ items: [item(3, { external_ids: {} })], next: null }),
    ])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    expect(await api.musicasCurtidas()).toEqual([
      {
        uri: 'spotify:track:1',
        isrc: 'GBAYE9700002',
        nome: 'F1',
        artista: 'A, B',
        album: 'Disco',
        adicionadaEm: '2026-11-01T10:00:00Z',
      },
      expect.objectContaining({ uri: 'spotify:track:3', isrc: null }),
    ])
    expect(chamadas[0].url.pathname).toBe('/v1/me/tracks')
    expect(chamadas[1].url.searchParams.get('offset')).toBe('50')
  })

  it('com 401, renova o token uma vez e repete', async () => {
    const { buscar, chamadas } = spotifyFalso([
      () => new Response(null, { status: 401 }),
      () => json({ id: 'eu', display_name: 'Ana' }),
    ])
    const token = vi.fn(async (forcar?: boolean) => (forcar ? 'novo' : 'velho'))
    const api = criarApiDoSpotify(token, { buscar })
    expect(await api.eu()).toEqual({ id: 'eu', nome: 'Ana' })
    expect(chamadas.map((c) => c.token)).toEqual([
      'Bearer velho',
      'Bearer novo',
    ])
  })

  it('com 429, espera o Retry-After e repete', async () => {
    const { buscar } = spotifyFalso([
      () =>
        new Response(null, { status: 429, headers: { 'Retry-After': '2' } }),
      () => json([true, false]),
    ])
    const esperar = vi.fn(async () => undefined)
    const api = criarApiDoSpotify(async () => 't', { buscar, esperar })
    expect(await api.naBiblioteca(uris(2))).toEqual([true, false])
    expect(esperar).toHaveBeenCalledWith(2000)
  })

  it('traduz 403 e 404 para a tela', async () => {
    const { buscar } = spotifyFalso([
      () => new Response(null, { status: 403 }),
      () => new Response(null, { status: 404 }),
    ])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    await expect(api.eu()).rejects.toMatchObject({ tipo: 'nao-liberada' })
    await expect(api.renomearPlaylist('p', 'x')).rejects.toMatchObject({
      tipo: 'sumiu',
    })
  })

  it('busca a faixa pelo ISRC', async () => {
    const { buscar, chamadas } = spotifyFalso([
      () => json({ tracks: { items: [{ uri: 'spotify:track:x' }] } }),
    ])
    const api = criarApiDoSpotify(async () => 't', { buscar })
    expect(await api.buscarPorIsrc('GBAYE9700001')).toBe('spotify:track:x')
    expect(chamadas[0].url.searchParams.get('q')).toBe('isrc:GBAYE9700001')
    expect(chamadas[0].url.searchParams.get('type')).toBe('track')
  })
})
