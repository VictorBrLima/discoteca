import { describe, expect, it } from 'vitest'
import type { GravacaoDaBuscaMB } from '../../src/api/musicbrainz'
import { faixaDaCurtida } from '../../src/dominio/curtidas'
import bruta from '../fixtures/musicbrainz/isrc-karma-police.json'

const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const gravacoes = (bruta as { recordings: GravacaoDaBuscaMB[] }).recordings

type Edicao = NonNullable<GravacaoDaBuscaMB['releases']>[number]
function edicao(
  id: string,
  grupo: string,
  date: string,
  extra: Partial<Edicao> = {},
): Edicao {
  return {
    id,
    title: grupo,
    date,
    status: 'Official',
    'artist-credit': [{ name: 'Artista', artist: { id: 'art' } }],
    'release-group': { id: grupo, title: grupo, 'primary-type': 'Album' },
    media: [{ position: 1, 'track-offset': 2, track: [{ title: 'Faixa' }] }],
    ...extra,
  }
}
const gravacao = (id: string, releases: Edicao[]): GravacaoDaBuscaMB => ({
  id,
  title: 'Faixa',
  'artist-credit': [
    { name: 'Artista', artist: { id: 'art', name: 'Artista' } },
  ],
  releases,
})

describe('faixaDaCurtida', () => {
  it('a Curtida da coletânea vira favorita no disco original, na posição certa', () => {
    const faixa = faixaDaCurtida(gravacoes, 'Karma Police - Remastered')
    expect(faixa).toMatchObject({
      gravacaoId: '9e2ad5bc-c6f9-40d2-a36f-3122ee2072a3',
      albumId: OK_COMPUTER,
      retrato: {
        titulo: 'Karma Police',
        posicao: '1.6',
        album: {
          albumId: OK_COMPUTER,
          titulo: 'OK Computer',
          artista: 'Radiohead',
          artistaId: RADIOHEAD,
          ano: 1997,
        },
      },
    })
    const daEdicao = gravacoes[0].releases!.find(
      (r) => r.id === faixa!.edicaoId,
    )
    expect(daEdicao?.['release-group']?.id).toBe(OK_COMPUTER)
  })

  it('só ao vivo, ou sem gravação, não vira favorita', () => {
    expect(faixaDaCurtida([], 'Faixa')).toBeNull()
    const aoVivo = edicao('e1', 'g1', '2001', {
      'release-group': {
        id: 'g1',
        'primary-type': 'Album',
        'secondary-types': ['Live'],
      },
    })
    expect(faixaDaCurtida([gravacao('r1', [aoVivo])], 'Faixa')).toBeNull()
  })

  it('duas gravações empatadas em discos diferentes: fica de fora', () => {
    expect(
      faixaDaCurtida(
        [
          gravacao('r1', [edicao('e1', 'g1', '2001-01-01')]),
          gravacao('r2', [edicao('e2', 'g2', '2001-01-01')]),
        ],
        'Faixa',
      ),
    ).toBeNull()
  })

  it('duas gravações: fica a do disco de estúdio mais antigo', () => {
    const faixa = faixaDaCurtida(
      [
        gravacao('r2', [edicao('e2', 'g2', '2005')]),
        gravacao('r1', [edicao('e1', 'g1', '2001-03-01')]),
      ],
      'Faixa',
    )
    expect(faixa).toMatchObject({
      gravacaoId: 'r1',
      albumId: 'g1',
      edicaoId: 'e1',
      retrato: { posicao: '1.3', album: { ano: 2001, data: '2001-03-01' } },
    })
  })

  it('a edição sem o disco da faixa não diz a posição: fica de fora', () => {
    expect(
      faixaDaCurtida(
        [gravacao('r1', [edicao('e1', 'g1', '2001', { media: [] })])],
        'Faixa',
      ),
    ).toBeNull()
  })

  it('o ISRC trocado, de outra música, fica de fora', () => {
    const certa = [gravacao('r1', [edicao('e1', 'g1', '2001')])]
    expect(faixaDaCurtida(certa, 'Outra música')).toBeNull()
    expect(faixaDaCurtida(certa, 'Faixa - Remastered 2011')).not.toBeNull()
  })

  it('só em coletânea de vários artistas fica de fora', () => {
    const now = edicao('e1', 'g1', '2001', {
      'artist-credit': [
        {
          name: 'Various Artists',
          artist: { id: '89ad4ac3-39f7-470e-963a-56509c546377' },
        },
      ],
    })
    expect(faixaDaCurtida([gravacao('r1', [now])], 'Faixa')).toBeNull()
  })

  it('o empate vale também depois de duas gravações do mesmo disco', () => {
    expect(
      faixaDaCurtida(
        [
          gravacao('r1', [edicao('e1', 'g1', '2001-01-01')]),
          gravacao('r2', [edicao('e2', 'g1', '2001-01-01')]),
          gravacao('r3', [edicao('e3', 'g2', '2001-01-01')]),
        ],
        'Faixa',
      ),
    ).toBeNull()
  })
})
