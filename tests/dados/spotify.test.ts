import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EdicaoMB, MusicBrainz } from '../../src/api/musicbrainz'
import {
  BancoDoUsuario,
  type Favorita,
  type RetratoDeFaixa,
} from '../../src/dados/banco'
import {
  acharFaixas,
  desligarListaDoSpotify,
  levarListaAoSpotify,
  ligarCurtidas,
  ligarTodasAsListas,
  lerTodasAsListas,
  lerEstadoDasCurtidas,
  lerPlaylists,
  sincronizarCurtidas,
  sincronizarListas,
  trazerCurtidas,
  type DependenciasDoSpotify,
} from '../../src/dados/spotify'
import type { GravacaoDaBuscaMB } from '../../src/api/musicbrainz'
import type { CurtidaDoSpotify } from '../../src/spotify/api'
import type { FaixaDoSpotify } from '../../src/dominio/spotifyFaixas'
import type { ApiDoSpotify } from '../../src/spotify/api'
import { ErroDoSpotify } from '../../src/spotify/erros'

const ALBUM = 'a0000000-0000-0000-0000-000000000001'
const EDICAO = 'e0000000-0000-0000-0000-000000000001'
const SEM_LINK = 'a0000000-0000-0000-0000-000000000002'
const DISCO_SPOTIFY = '6dVIqQ8qmQ5GBnJ9shOYGE'
const AGORA = '2026-12-24T12:00:00.000Z'

const uri = (n: number) => `spotify:track:${String(n).padStart(22, '0')}`

const FAIXAS_DO_DISCO: FaixaDoSpotify[] = [
  { uri: uri(1), nome: 'Airbag', disco: 1, numero: 1 },
  { uri: uri(2), nome: 'Paranoid Android', disco: 1, numero: 2 },
  { uri: uri(3), nome: 'Lucky', disco: 1, numero: 3 },
]

const edicao: EdicaoMB = {
  id: EDICAO,
  title: 'OK Computer',
  date: '1997-05-21',
  status: 'Official',
  relations: [
    {
      type: 'streaming',
      url: { resource: `https://open.spotify.com/album/${DISCO_SPOTIFY}` },
    },
  ],
}

function retrato(
  titulo: string,
  posicao: string,
  albumId = ALBUM,
): RetratoDeFaixa {
  return {
    titulo,
    posicao,
    album: {
      albumId,
      titulo: 'OK Computer',
      artista: 'Radiohead',
      artistaId: 'radiohead',
      ano: 1997,
      data: '1997-05-21',
    },
  }
}

function favorita(n: number, titulo: string, posicao: string): Favorita {
  return {
    id: `f${n}`,
    gravacaoId: `g${n}`,
    albumId: ALBUM,
    edicaoId: EDICAO,
    retrato: retrato(titulo, posicao),
    criadoEm: AGORA,
  }
}

let banco: BancoDoUsuario
let api: ApiDoSpotify & {
  curtidas: Set<string>
  playlists: Map<string, string[]>
}
let musicbrainz: Pick<MusicBrainz, 'edicoes' | 'isrcs' | 'gravacoesDoIsrc'>
let deps: DependenciasDoSpotify

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-spotify-${crypto.randomUUID()}`)
  const curtidas = new Set<string>()
  const playlists = new Map<string, string[]>()
  api = {
    curtidas,
    playlists,
    eu: vi.fn(async () => ({ id: 'ana', nome: 'Ana' })),
    faixasDoAlbum: vi.fn(async (id: string) =>
      id === DISCO_SPOTIFY ? FAIXAS_DO_DISCO : [],
    ),
    buscarPorIsrc: vi.fn(async (isrc: string) =>
      isrc === 'GBAYE9700001' ? uri(9) : null,
    ),
    naBiblioteca: vi.fn(async (lista: readonly string[]) =>
      lista.map((u) => curtidas.has(u)),
    ),
    salvar: vi.fn(async (lista: readonly string[]) => {
      for (const u of lista) curtidas.add(u)
    }),
    remover: vi.fn(async (lista: readonly string[]) => {
      for (const u of lista) curtidas.delete(u)
    }),
    criarPlaylist: vi.fn(async () => {
      const id = `p${playlists.size + 1}`.padEnd(22, '0')
      playlists.set(id, [])
      return id
    }),
    renomearPlaylist: vi.fn(async () => undefined),
    trocarFaixas: vi.fn(async (id: string, lista: readonly string[]) => {
      if (!playlists.has(id)) throw new ErroDoSpotify('sumiu', 404)
      playlists.set(id, [...lista])
    }),
    musicasCurtidas: vi.fn(async () => []),
  }
  musicbrainz = {
    edicoes: vi.fn(async (albumId: string) => ({
      dado: albumId === ALBUM ? [edicao] : [{ ...edicao, relations: [] }],
      vencido: false,
    })),
    isrcs: vi.fn(async (gravacao: string) => ({
      dado: gravacao === 'g9' ? ['GBAYE9700001'] : [],
      vencido: false,
    })),
    gravacoesDoIsrc: vi.fn(async (isrc: string) => ({
      dado: GRAVACOES_DO_ISRC[isrc] ?? [],
      vencido: false,
    })),
  }
  deps = {
    banco,
    musicbrainz: musicbrainz as MusicBrainz,
    api,
    agora: () => new Date(AGORA),
  }
})
afterEach(async () => {
  await banco.delete()
})

describe('acharFaixas', () => {
  it('acha pela posição no disco do Spotify da edição e guarda o resultado', async () => {
    const faixas = [favorita(1, 'Airbag', '1.1'), favorita(3, 'Lucky', '1.3')]
    const achadas = await acharFaixas(deps, faixas)
    expect(achadas.get('g1')).toBe(uri(1))
    expect(achadas.get('g3')).toBe(uri(3))
    expect(api.faixasDoAlbum).toHaveBeenCalledTimes(1)

    // A segunda vez vem do banco, sem rede.
    await acharFaixas(deps, faixas)
    expect(musicbrainz.edicoes).toHaveBeenCalledTimes(1)
    expect(await banco.faixasSpotify.get('g1')).toMatchObject({
      uri: uri(1),
      edicaoId: EDICAO,
    })
  })

  it('sem disco no Spotify, tenta o ISRC; sem ISRC, fica sem faixa', async () => {
    const semLink = (n: number): Favorita => ({
      ...favorita(n, 'Faixa', '1.1'),
      albumId: SEM_LINK,
      retrato: retrato('Faixa', '1.1', SEM_LINK),
    })
    const achadas = await acharFaixas(deps, [semLink(9), semLink(8)])
    expect(achadas.get('g9')).toBe(uri(9))
    expect(achadas.get('g8')).toBeNull()
  })

  it('com o MusicBrainz fora, deixa a faixa para a próxima rodada', async () => {
    vi.mocked(musicbrainz.edicoes).mockRejectedValueOnce(new Error('fora'))
    const achadas = await acharFaixas(deps, [favorita(1, 'Airbag', '1.1')])
    expect(achadas.has('g1')).toBe(false)
    expect(await banco.faixasSpotify.count()).toBe(0)
  })
})

describe('sincronizarCurtidas', () => {
  it('desligada, não faz nada', async () => {
    await banco.favoritas.add(favorita(1, 'Airbag', '1.1'))
    await sincronizarCurtidas(deps)
    expect(api.salvar).not.toHaveBeenCalled()
  })

  it('leva as favoritas; a que já estava curtida não sai quando perde o ♥', async () => {
    await ligarCurtidas(banco, true)
    api.curtidas.add(uri(2)) // Já curtida no Spotify antes da Discoteca.
    await banco.favoritas.bulkAdd([
      favorita(1, 'Airbag', '1.1'),
      favorita(2, 'Paranoid Android', '1.2'),
    ])

    const resumo = await sincronizarCurtidas(deps)
    expect(resumo).toMatchObject({ postas: 1, tiradas: 0, semFaixa: [] })
    expect([...api.curtidas].sort()).toEqual([uri(1), uri(2)])

    await banco.favoritas.bulkDelete(['f1', 'f2'])
    const depois = await sincronizarCurtidas(deps)
    expect(depois.tiradas).toBe(1)
    expect([...api.curtidas]).toEqual([uri(2)])
    expect((await lerEstadoDasCurtidas(banco)).enviadas).toEqual({})
  })

  it('a rodada seguinte, sem mudanças, não pede nada ao Spotify', async () => {
    await ligarCurtidas(banco, true)
    await banco.favoritas.add(favorita(1, 'Airbag', '1.1'))
    await sincronizarCurtidas(deps)
    vi.mocked(api.salvar).mockClear()
    vi.mocked(api.naBiblioteca).mockClear()
    await sincronizarCurtidas(deps)
    expect(api.salvar).not.toHaveBeenCalled()
    expect(api.naBiblioteca).not.toHaveBeenCalled()
  })
})

describe('as listas como playlists', () => {
  async function criarLista() {
    await banco.listas.add({
      id: 'l1',
      nome: 'Para a estrada',
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await banco.itensLista.bulkAdd([
      { ...favorita(2, 'Paranoid Android', '1.2'), id: 'i1', listaId: 'l1' },
      {
        ...favorita(1, 'Airbag', '1.1'),
        id: 'i2',
        listaId: 'l1',
        criadoEm: '2026-12-24T13:00:00.000Z',
      },
    ])
  }

  it('cria a playlist privada com as faixas na ordem da lista', async () => {
    await criarLista()
    const { playlistId, semFaixa } = await levarListaAoSpotify(deps, 'l1')
    expect(semFaixa).toEqual([])
    expect(api.playlists.get(playlistId)).toEqual([uri(2), uri(1)])
    expect(await lerPlaylists(banco)).toEqual({
      l1: { playlist: playlistId, dono: 'ana' },
    })
  })

  it('refaz a playlist só quando a lista muda', async () => {
    await criarLista()
    const { playlistId } = await levarListaAoSpotify(deps, 'l1')
    vi.mocked(api.trocarFaixas).mockClear()

    await sincronizarListas(deps)
    expect(api.trocarFaixas).not.toHaveBeenCalled()

    await banco.itensLista.delete('i1')
    await sincronizarListas(deps)
    expect(api.playlists.get(playlistId)).toEqual([uri(1)])
  })

  it('lista apagada ou playlist apagada no Spotify: só desfaz a ligação', async () => {
    await criarLista()
    const { playlistId } = await levarListaAoSpotify(deps, 'l1')
    api.playlists.delete(playlistId)
    await banco.itensLista.delete('i1')
    await sincronizarListas(deps)
    expect(await lerPlaylists(banco)).toEqual({})

    const segunda = await levarListaAoSpotify(deps, 'l1')
    await banco.listas.delete('l1')
    await sincronizarListas(deps)
    expect(await lerPlaylists(banco)).toEqual({})
    expect(api.playlists.has(segunda.playlistId)).toBe(true)
  })

  it('com todas as listas ligado, leva as que têm faixas e deixa de fora as desligadas', async () => {
    await criarLista()
    await banco.listas.bulkAdd([
      { id: 'l2', nome: 'Vazia', criadoEm: AGORA, alteradoEm: AGORA },
      { id: 'l3', nome: 'Domingo', criadoEm: AGORA, alteradoEm: AGORA },
    ])
    await banco.itensLista.add({
      ...favorita(3, 'Lucky', '1.3'),
      id: 'i3',
      listaId: 'l3',
    })

    await sincronizarListas(deps)
    expect(api.criarPlaylist).not.toHaveBeenCalled()

    await ligarTodasAsListas(banco, true)
    await sincronizarListas(deps)
    expect(Object.keys(await lerPlaylists(banco)).sort()).toEqual(['l1', 'l3'])

    await desligarListaDoSpotify(banco, 'l3')
    await sincronizarListas(deps)
    expect(Object.keys(await lerPlaylists(banco))).toEqual(['l1'])
    expect(api.criarPlaylist).toHaveBeenCalledTimes(2)

    await levarListaAoSpotify(deps, 'l3')
    expect((await lerTodasAsListas(banco)).menos).toEqual([])
  })

  it('duas rodadas ao mesmo tempo criam uma playlist só', async () => {
    await criarLista()
    // Como a rede: o pedido demora, e as rodadas se cruzam.
    const criar = vi.mocked(api.criarPlaylist).getMockImplementation()!
    vi.mocked(api.criarPlaylist).mockImplementation(async (...args) => {
      await new Promise((r) => setTimeout(r, 30))
      return criar(...args)
    })
    await ligarTodasAsListas(banco, true)
    await Promise.all([
      sincronizarListas(deps),
      sincronizarListas(deps),
      levarListaAoSpotify(deps, 'l1'),
    ])
    expect(api.criarPlaylist).toHaveBeenCalledTimes(1)
    expect(api.playlists.size).toBe(1)
  })

  it('com todas as listas ligado, a playlist apagada no Spotify não volta', async () => {
    await criarLista()
    await ligarTodasAsListas(banco, true)
    await sincronizarListas(deps)
    const { l1 } = await lerPlaylists(banco)
    api.playlists.delete(l1!.playlist)
    await banco.itensLista.delete('i1')

    await sincronizarListas(deps)
    await sincronizarListas(deps)
    expect(await lerPlaylists(banco)).toEqual({})
    expect(api.criarPlaylist).toHaveBeenCalledTimes(1)
  })
})

describe('o backup com o Spotify', () => {
  it('exporta e lê de volta as configurações da Fase 10', async () => {
    const { exportarBackup } = await import('../../src/dados/backup')
    const { lerBackup } = await import('../../src/dados/validarBackup')
    await ligarCurtidas(banco, true)
    await banco.favoritas.add(favorita(1, 'Airbag', '1.1'))
    await sincronizarCurtidas(deps)
    await banco.listas.add({
      id: 'l1',
      nome: 'Lista',
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await levarListaAoSpotify(deps, 'l1')
    await ligarTodasAsListas(banco, true)
    await desligarListaDoSpotify(banco, 'l1')
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
    ])
    await trazerCurtidas(deps)
    const arquivo = await exportarBackup(banco)
    expect(arquivo.conteudo).toContain('spotifyTodasAsListas')
    expect(arquivo.conteudo).toContain('spotifyTrazidas')
    expect(() => lerBackup(arquivo.conteudo)).not.toThrow()
  })
})

describe('as correções da revisão', () => {
  it('o MusicBrainz fora no ISRC não deixa a faixa 30 dias de fora', async () => {
    vi.mocked(musicbrainz.isrcs).mockRejectedValueOnce(new Error('503'))
    const faixa: Favorita = {
      ...favorita(9, 'Faixa', '1.1'),
      albumId: SEM_LINK,
      retrato: retrato('Faixa', '1.1', SEM_LINK),
    }
    const primeira = await acharFaixas(deps, [faixa])
    expect(primeira.has('g9')).toBe(false)
    expect(await banco.faixasSpotify.count()).toBe(0)
    expect((await acharFaixas(deps, [faixa])).get('g9')).toBe(uri(9))
  })

  it('outra conta do Spotify recomeça: nada sai das Curtidas dela', async () => {
    await ligarCurtidas(banco, true)
    await banco.favoritas.add(favorita(1, 'Airbag', '1.1'))
    await sincronizarCurtidas(deps)
    expect((await lerEstadoDasCurtidas(banco)).conta).toBe('ana')

    const curtidasDaBia = new Set([uri(1)])
    vi.mocked(api.eu).mockResolvedValue({ id: 'bia', nome: 'Bia' })
    vi.mocked(api.naBiblioteca).mockImplementation(async (lista) =>
      lista.map((u) => curtidasDaBia.has(u)),
    )
    vi.mocked(api.remover).mockClear()
    await sincronizarCurtidas(deps)
    await banco.favoritas.delete('f1')
    await sincronizarCurtidas(deps)
    expect(api.remover).not.toHaveBeenCalled()
  })

  it('duas favoritas com a mesma faixa: tirar uma não tira a faixa', async () => {
    await ligarCurtidas(banco, true)
    await banco.favoritas.bulkAdd([
      favorita(1, 'Airbag', '1.1'),
      { ...favorita(2, 'Airbag', '1.1'), id: 'f2', gravacaoId: 'g2' },
    ])
    await sincronizarCurtidas(deps)
    await banco.favoritas.delete('f1')
    await sincronizarCurtidas(deps)
    expect(api.curtidas.has(uri(1))).toBe(true)
    await banco.favoritas.delete('f2')
    await sincronizarCurtidas(deps)
    expect(api.curtidas.has(uri(1))).toBe(false)
  })

  it('a playlist de outra conta fica como está, e levar de novo não duplica', async () => {
    await banco.listas.add({
      id: 'l1',
      nome: 'Lista',
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    const { playlistId } = await levarListaAoSpotify(deps, 'l1')
    await levarListaAoSpotify(deps, 'l1')
    expect(api.criarPlaylist).toHaveBeenCalledTimes(1)

    vi.mocked(api.eu).mockResolvedValue({ id: 'bia', nome: 'Bia' })
    vi.mocked(api.trocarFaixas).mockRejectedValue(new ErroDoSpotify('sumiu'))
    await banco.listas.update('l1', { nome: 'Outro nome' })
    await sincronizarListas(deps)
    expect(await lerPlaylists(banco)).toEqual({
      l1: { playlist: playlistId, dono: 'ana' },
    })
  })

  it('com uma faixa ainda por procurar, não troca a playlist pela metade', async () => {
    await banco.listas.add({
      id: 'l1',
      nome: 'Lista',
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await banco.itensLista.add({
      ...favorita(1, 'Airbag', '1.1'),
      id: 'i1',
      listaId: 'l1',
    })
    const { playlistId } = await levarListaAoSpotify(deps, 'l1')
    vi.mocked(api.trocarFaixas).mockClear()
    vi.mocked(musicbrainz.edicoes).mockRejectedValue(new Error('fora'))
    await banco.itensLista.add({
      ...favorita(3, 'Lucky', '1.3'),
      id: 'i2',
      listaId: 'l1',
    })
    await sincronizarListas(deps)
    expect(api.trocarFaixas).not.toHaveBeenCalled()
    expect(api.playlists.get(playlistId)).toEqual([uri(1)])
  })
})

describe('depois de sair da conta', () => {
  it('uma rodada em curso para antes de gravar no banco', async () => {
    await ligarCurtidas(banco, true)
    await banco.favoritas.add(favorita(1, 'Airbag', '1.1'))
    let ativo = true
    vi.mocked(api.naBiblioteca).mockImplementation(async (lista) => {
      ativo = false // Saiu enquanto a rodada conferia as Curtidas.
      return lista.map(() => false)
    })
    await expect(
      sincronizarCurtidas({ ...deps, ativo: () => ativo }),
    ).rejects.toMatchObject({ tipo: 'sem-sessao' })
    expect((await lerEstadoDasCurtidas(banco)).enviadas).toEqual({})
  })
})

/** As gravações do MusicBrainz por ISRC, para trazer as Curtidas. */
const GRAVACOES_DO_ISRC: Record<string, GravacaoDaBuscaMB[]> = {
  GBAYE9700002: [
    {
      id: 'g2',
      title: 'Paranoid Android',
      'artist-credit': [
        { name: 'Radiohead', artist: { id: 'radiohead', name: 'Radiohead' } },
      ],
      releases: [
        {
          id: 'best-of',
          title: 'The Best Of',
          date: '2008-06-02',
          status: 'Official',
          'artist-credit': [{ name: 'Radiohead', artist: { id: 'radiohead' } }],
          'release-group': {
            id: 'coletanea',
            title: 'The Best Of',
            'primary-type': 'Album',
            'secondary-types': ['Compilation'],
          },
          media: [
            {
              position: 1,
              'track-offset': 4,
              track: [{ title: 'Paranoid Android' }],
            },
          ],
        },
        {
          id: EDICAO,
          title: 'OK Computer',
          date: '1997-05-21',
          status: 'Official',
          'artist-credit': [{ name: 'Radiohead', artist: { id: 'radiohead' } }],
          'release-group': {
            id: ALBUM,
            title: 'OK Computer',
            'primary-type': 'Album',
          },
          media: [
            {
              position: 1,
              'track-offset': 1,
              track: [{ title: 'Paranoid Android' }],
            },
          ],
        },
      ],
    },
  ],
}

const curtida = (n: number, isrc: string | null): CurtidaDoSpotify => ({
  uri: uri(n),
  isrc,
  nome: 'Paranoid Android - Remastered',
  artista: 'Radiohead',
  album: 'The Best Of',
  adicionadaEm: '2026-11-01T10:00:00Z',
})

describe('trazer as Curtidas (decisão 0042)', () => {
  it('a Curtida vira favorita no disco original; a desconhecida fica de fora', async () => {
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
      curtida(21, 'XXAAA0000001'),
      curtida(22, null),
    ])
    const resumo = await trazerCurtidas(deps)
    expect(resumo).toMatchObject({ novas: 1, jaEram: 0, falharam: 0 })
    expect(resumo.deFora.map((c) => c.uri)).toEqual([uri(21), uri(22)])
    const [favorita] = await banco.favoritas.toArray()
    expect(favorita).toMatchObject({
      gravacaoId: 'g2',
      albumId: ALBUM,
      edicaoId: EDICAO,
      criadoEm: '2026-11-01T10:00:00.000Z',
      retrato: { titulo: 'Paranoid Android', posicao: '1.2' },
    })
  })

  it('a Curtida trazida não volta depois de perder o ♥', async () => {
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
    ])
    await trazerCurtidas(deps)
    await banco.favoritas.clear()
    const resumo = await trazerCurtidas(deps)
    expect(resumo).toMatchObject({ novas: 0, jaEram: 1 })
    expect(await banco.favoritas.count()).toBe(0)
  })

  it('já favorita conta como já estava, sem repetir o ♥', async () => {
    await banco.favoritas.add(favorita(2, 'Paranoid Android', '1.2'))
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
    ])
    const resumo = await trazerCurtidas(deps)
    expect(resumo).toMatchObject({ novas: 0, jaEram: 1 })
    expect(await banco.favoritas.count()).toBe(1)
  })

  it('levar às Curtidas não põe outra versão da trazida, nem em outro aparelho', async () => {
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
    ])
    api.curtidas.add(uri(20))
    await trazerCurtidas(deps)
    // O outro aparelho recebe as favoritas e as configurações, não o cache.
    await banco.faixasSpotify.clear()
    await ligarCurtidas(banco, true)
    expect(await sincronizarCurtidas(deps)).toMatchObject({ postas: 0 })
    expect([...api.curtidas]).toEqual([uri(20)])
    // A Curtida era da pessoa: perder o ♥ aqui não a tira de lá.
    await banco.favoritas.clear()
    await sincronizarCurtidas(deps)
    expect([...api.curtidas]).toEqual([uri(20)])
  })

  it('a que a Discoteca pôs nas Curtidas não volta como outro ♥', async () => {
    await banco.favoritas.add(favorita(1, 'Airbag', '1.1'))
    await ligarCurtidas(banco, true)
    await sincronizarCurtidas(deps)
    expect([...api.curtidas]).toEqual([uri(1)])
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(1, 'GBAYE9700002'),
    ])
    expect(await trazerCurtidas(deps)).toMatchObject({ novas: 0, jaEram: 1 })
    expect(musicbrainz.gravacoesDoIsrc).not.toHaveBeenCalled()
    expect(await banco.favoritas.count()).toBe(1)
  })

  it('a mesma faixa com ♥ em outra edição do disco não ganha outro', async () => {
    await banco.favoritas.add({
      ...favorita(7, 'Paranoid Android (Remastered)', '1.2'),
      edicaoId: 'remaster',
    })
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
    ])
    expect(await trazerCurtidas(deps)).toMatchObject({ novas: 0, jaEram: 1 })
    expect(await banco.favoritas.count()).toBe(1)
  })

  it('desconectar no meio para a vinda, sem gravar', async () => {
    let ativo = true
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
      curtida(21, 'GBAYE9700002'),
    ])
    const vinda = trazerCurtidas({ ...deps, ativo: () => ativo }, () => {
      ativo = false
    })
    await expect(vinda).rejects.toMatchObject({ tipo: 'sem-sessao' })
    expect(await banco.favoritas.count()).toBe(0)
    expect(musicbrainz.gravacoesDoIsrc).toHaveBeenCalledTimes(1)
  })

  it('depois de três falhas seguidas, não insiste com as outras', async () => {
    vi.mocked(api.musicasCurtidas).mockResolvedValue(
      [20, 21, 22, 23, 24].map((n) => curtida(n, 'GBAYE9700002')),
    )
    vi.mocked(musicbrainz.gravacoesDoIsrc).mockRejectedValue(new Error('fora'))
    expect(await trazerCurtidas(deps)).toMatchObject({ novas: 0, falharam: 5 })
    expect(musicbrainz.gravacoesDoIsrc).toHaveBeenCalledTimes(3)
  })

  it('com o MusicBrainz fora, a Curtida vem na próxima vez', async () => {
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(20, 'GBAYE9700002'),
    ])
    vi.mocked(musicbrainz.gravacoesDoIsrc).mockRejectedValueOnce(
      new Error('fora'),
    )
    expect(await trazerCurtidas(deps)).toMatchObject({ novas: 0, falharam: 1 })
    expect(await trazerCurtidas(deps)).toMatchObject({ novas: 1, falharam: 0 })
  })
})
