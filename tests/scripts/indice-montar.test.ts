import { describe, expect, it } from 'vitest'
import {
  artistasDosAlbuns,
  completarArtistas,
  fotosDaResposta,
  montarAlbuns,
  montarArtistas,
  renormalizar,
  type AlbumDoRanking,
  type ArtistaDoRanking,
  type GrupoMB,
} from '../../scripts/indice/montar'
import type { ArtistaDoIndice, IndiceDeBusca } from '../../src/api/indice'
import rankingGravado from '../fixtures/listenbrainz/ranking-albuns.json'
import artistasGravados from '../fixtures/musicbrainz/artistas-do-indice.json'
import gruposGravados from '../fixtures/musicbrainz/grupos-do-ranking.json'
import fotosGravadas from '../fixtures/wikidata/fotos-dos-artistas.json'

const RADIOHEAD = { id: 'a74b1b7f', name: 'Radiohead' }
const MILTON = { id: 'milton', name: 'Milton Nascimento' }
const LO = { id: 'lo', name: 'Lô Borges' }
const VARIOS = {
  id: '89ad4ac3-39f7-470e-963a-56509c546377',
  name: 'Various Artists',
}

/** Um release group da busca do MusicBrainz; sem tipos, é disco de estúdio. */
function grupo(
  id: string,
  title: string,
  extra: Partial<GrupoMB> = {},
): GrupoMB {
  return {
    id,
    title,
    'primary-type': 'Album',
    'secondary-types': [],
    'first-release-date': '1997-05-21',
    'artist-credit': [{ name: 'Radiohead', joinphrase: '', artist: RADIOHEAD }],
    ...extra,
  }
}

/** O item do ranking do ListenBrainz que aponta para o mesmo release group. */
function noRanking(id: string | null, nome = 'x'): AlbumDoRanking {
  return {
    release_group_mbid: id,
    release_group_name: nome,
    artist_name: 'x',
    listen_count: 1,
  }
}

function artista(id: string | null, nome: string): ArtistaDoRanking {
  return { artist_mbid: id, artist_name: nome, listen_count: 1 }
}

describe('montarAlbuns', () => {
  it('fica só com os discos de estúdio (história 9)', () => {
    const grupos = [
      grupo('ok', 'OK Computer'),
      grupo('ao-vivo', 'I Might Be Wrong', { 'secondary-types': ['Live'] }),
      grupo('coletanea', 'Radiohead: The Best Of', {
        'secondary-types': ['Compilation'],
      }),
      grupo('ep', 'My Iron Lung', { 'primary-type': 'EP' }),
      grupo('single', 'Creep', { 'primary-type': 'Single' }),
    ]
    const albuns = montarAlbuns(
      grupos.map((g) => noRanking(g.id)),
      grupos,
    )
    expect(albuns.map((a) => a.nome)).toEqual(['OK Computer'])
  })

  it('a posição é a do ranking, contando os que ficaram de fora', () => {
    const grupos = [
      grupo('coletanea', 'The Best Of', { 'secondary-types': ['Compilation'] }),
      grupo('ok', 'OK Computer'),
    ]
    const [album] = montarAlbuns(
      [noRanking('coletanea'), noRanking('ok')],
      grupos,
    )
    expect(album.posicao).toBe(2)
  })

  it('o ano vem do primeiro lançamento; sem data, fica sem ano', () => {
    const grupos = [
      grupo('ok', 'OK Computer', { 'first-release-date': '1997-05-21' }),
      grupo('sem-data', 'Sem Data', { 'first-release-date': '' }),
    ]
    const albuns = montarAlbuns(
      [noRanking('ok'), noRanking('sem-data')],
      grupos,
    )
    expect(albuns.map((a) => a.ano)).toEqual([1997, null])
  })

  it('traz o nome, o nome sem acentos, o MBID e o crédito do artista', () => {
    const clube = grupo('clube', 'Clube da Esquina', {
      'first-release-date': '1972-03',
      'artist-credit': [
        { name: 'Milton Nascimento', joinphrase: ' & ', artist: MILTON },
        { name: 'Lô Borges', joinphrase: '', artist: LO },
      ],
    })
    expect(montarAlbuns([noRanking('clube')], [clube])).toEqual([
      {
        mbid: 'clube',
        nome: 'Clube da Esquina',
        nomeSemAcentos: 'clube da esquina',
        artista: 'Milton Nascimento & Lô Borges',
        artistaMbid: 'milton',
        ano: 1972,
        posicao: 1,
      },
    ])
    const construcao = grupo('construcao', 'Construção')
    expect(
      montarAlbuns([noRanking('construcao')], [construcao])[0].nomeSemAcentos,
    ).toBe('construcao')
  })

  it('álbum sem MBID ou sem resposta do MusicBrainz fica de fora', () => {
    const albuns = montarAlbuns(
      [noRanking(null), noRanking('sumiu'), noRanking('ok')],
      [grupo('ok', 'OK Computer')],
    )
    expect(albuns.map((a) => [a.mbid, a.posicao])).toEqual([['ok', 3]])
  })

  it('um álbum repetido no ranking aparece uma vez, na primeira posição', () => {
    const albuns = montarAlbuns(
      [noRanking('ok'), noRanking('ok')],
      [grupo('ok', 'OK Computer')],
    )
    expect(albuns.map((a) => a.posicao)).toEqual([1])
  })

  it('para no limite', () => {
    const grupos = ['a', 'b', 'c'].map((id) => grupo(id, id))
    expect(
      montarAlbuns(
        grupos.map((g) => noRanking(g.id)),
        grupos,
        2,
      ).map((a) => a.mbid),
    ).toEqual(['a', 'b'])
  })

  it('sobre o ranking gravado: a trilha de UNDERTALE (43º) fica de fora', () => {
    const ranking = rankingGravado.payload.release_groups
    const albuns = montarAlbuns(ranking, gruposGravados['release-groups'])
    expect(ranking[42].release_group_name).toBe('UNDERTALE: Soundtrack')
    expect(albuns).toHaveLength(49)
    expect(albuns.map((a) => a.posicao)).not.toContain(43)
    expect(albuns.slice(0, 2).map((a) => [a.posicao, a.nome, a.ano])).toEqual([
      [1, 'OK Computer', 1997],
      [2, 'Nevermind', 1991],
    ])
  })
})

describe('montarArtistas', () => {
  it('traz o MBID, o nome, o nome sem acentos e a posição no ranking', () => {
    expect(montarArtistas([artista('beyonce', 'Beyoncé')])).toEqual([
      {
        mbid: 'beyonce',
        nome: 'Beyoncé',
        nomeSemAcentos: 'beyonce',
        posicao: 1,
      },
    ])
  })

  it('artista sem MBID fica de fora, sem mudar a posição dos outros', () => {
    const artistas = montarArtistas([
      artista(null, 'Sem MBID'),
      artista('radiohead', 'Radiohead'),
    ])
    expect(artistas.map((a) => [a.mbid, a.posicao])).toEqual([['radiohead', 2]])
  })

  it('um artista repetido aparece uma vez, na primeira posição', () => {
    const artistas = montarArtistas([
      artista('radiohead', 'Radiohead'),
      artista('radiohead', 'Radiohead'),
    ])
    expect(artistas.map((a) => a.posicao)).toEqual([1])
  })

  it('para no limite', () => {
    const artistas = montarArtistas(
      ['a', 'b', 'c'].map((id) => artista(id, id)),
      2,
    )
    expect(artistas.map((a) => a.mbid)).toEqual(['a', 'b'])
  })
})

describe('artistasDosAlbuns (ranking de artistas bloqueado)', () => {
  /** Os álbuns do índice a partir dos grupos, na ordem dada. */
  function indice(grupos: GrupoMB[]) {
    return montarAlbuns(
      grupos.map((g) => noRanking(g.id)),
      grupos,
    )
  }

  it('cada artista do crédito entra', () => {
    const grupos = [
      grupo('clube', 'Clube da Esquina', {
        'artist-credit': [
          { name: 'Milton Nascimento', joinphrase: ' & ', artist: MILTON },
          { name: 'Lô Borges', joinphrase: '', artist: LO },
        ],
      }),
    ]
    expect(artistasDosAlbuns(indice(grupos), grupos)).toEqual([
      {
        mbid: 'milton',
        nome: 'Milton Nascimento',
        nomeSemAcentos: 'milton nascimento',
        posicao: 1,
      },
      {
        mbid: 'lo',
        nome: 'Lô Borges',
        nomeSemAcentos: 'lo borges',
        posicao: 1,
      },
    ])
  })

  it('cada artista entra uma vez, na posição do seu álbum mais bem colocado', () => {
    const grupos = [
      grupo('ok', 'OK Computer'),
      grupo('clube', 'Clube da Esquina', {
        'artist-credit': [{ name: 'Milton Nascimento', artist: MILTON }],
      }),
      grupo('in-rainbows', 'In Rainbows'),
    ]
    expect(
      artistasDosAlbuns(indice(grupos), grupos).map((a) => [a.nome, a.posicao]),
    ).toEqual([
      ['Radiohead', 1],
      ['Milton Nascimento', 2],
    ])
  })

  it('usa o nome do artista, não o nome creditado no disco', () => {
    const grupos = [
      grupo('x', 'Lemonade', {
        'artist-credit': [
          { name: 'Beyonce', artist: { id: 'beyonce', name: 'Beyoncé' } },
        ],
      }),
    ]
    expect(artistasDosAlbuns(indice(grupos), grupos)[0].nome).toBe('Beyoncé')
  })

  it('"Various Artists" não é artista: fica de fora', () => {
    const grupos = [
      grupo('x', 'Trilha', {
        'artist-credit': [{ name: 'Various Artists', artist: VARIOS }],
      }),
    ]
    expect(artistasDosAlbuns(indice(grupos), grupos)).toEqual([])
  })

  it('para no limite', () => {
    const grupos = [
      grupo('ok', 'OK Computer'),
      grupo('clube', 'Clube da Esquina', {
        'artist-credit': [{ name: 'Milton Nascimento', artist: MILTON }],
      }),
    ]
    expect(artistasDosAlbuns(indice(grupos), grupos, 1)).toHaveLength(1)
  })
})

describe('renormalizar (índice refeito a partir do atual)', () => {
  /** O índice como foi gravado antes do `normalizar` trocar ø, æ e ß. */
  const antigo: IndiceDeBusca = {
    versao: '2026-12-15',
    artistas: [
      {
        mbid: 'radiohead',
        nome: 'Radiohead',
        nomeSemAcentos: 'radiohead',
        posicao: 1,
      },
      { mbid: 'mo', nome: 'MØ', nomeSemAcentos: 'mø', posicao: 724 },
    ],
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
      {
        mbid: 'agaetis',
        nome: 'Ágætis byrjun',
        nomeSemAcentos: 'agætis byrjun',
        artista: 'Sigur Rós',
        artistaMbid: 'sigur-ros',
        ano: 1999,
        posicao: 300,
      },
    ],
  }

  it('recalcula o nome sem acentos com o normalizar atual', () => {
    const { artistas, albuns } = renormalizar(antigo)
    expect(artistas.map((a) => a.nomeSemAcentos)).toEqual(['radiohead', 'mo'])
    expect(albuns.map((a) => a.nomeSemAcentos)).toEqual([
      'aenima',
      'agaetis byrjun',
    ])
  })

  it('mantém os mesmos itens, na mesma ordem e nas mesmas posições', () => {
    const { artistas, albuns } = renormalizar(antigo)
    expect(artistas.map((a) => [a.mbid, a.nome, a.posicao])).toEqual([
      ['radiohead', 'Radiohead', 1],
      ['mo', 'MØ', 724],
    ])
    expect(albuns).toEqual(
      antigo.albuns.map((a) => ({ ...a, nomeSemAcentos: expect.any(String) })),
    )
  })

  it('não leva os dados de artista do índice anterior: eles são consultados de novo', () => {
    const { artistas } = renormalizar({
      ...antigo,
      artistas: [{ ...antigo.artistas[0], pais: 'GB', foto: 'velha.jpg' }],
    })
    expect(artistas[0]).toEqual({
      mbid: 'radiohead',
      nome: 'Radiohead',
      nomeSemAcentos: 'radiohead',
      posicao: 1,
    })
  })
})

describe('completarArtistas', () => {
  const doIndice = (
    mbid: string,
    nome: string,
    posicao: number,
  ): ArtistaDoIndice => ({
    mbid,
    nome,
    nomeSemAcentos: nome.toLowerCase(),
    posicao,
  })
  const NIRVANA = doIndice(
    '5b11f4ce-a62d-471e-81fc-a69a8278c7da',
    'Nirvana',
    12,
  )
  const RADIOHEAD_DO_INDICE = doIndice(
    'a74b1b7f-71a5-4011-9441-d0b5e4122711',
    'Radiohead',
    1,
  )
  const MO = doIndice('3ab2ee23-1c2f-458c-9c8c-ca4844729120', 'MØ', 724)
  const FORA = doIndice('fora-das-respostas', 'Fora', 999)

  const fotos = fotosDaResposta(fotosGravadas)
  const completar = (artistas: ArtistaDoIndice[]) =>
    completarArtistas(artistas, artistasGravados.artists, fotos)

  it('traz país, tipo e desambiguação como o MusicBrainz escreve, e a foto do Wikidata', () => {
    expect(completar([NIRVANA])).toEqual([
      {
        ...NIRVANA,
        pais: 'US',
        tipo: 'Group',
        desambiguacao: '1980s–1990s US grunge band',
        foto: 'Nirvana around 1992.jpg',
      },
    ])
  })

  it('a foto é o nome do arquivo no Commons, sem codificação de URL', () => {
    expect(completar([MO])[0].foto).toBe('Danish singer MØ.jpg')
  })

  it('sem desambiguação, o campo fica de fora do arquivo', () => {
    const [radiohead] = completar([RADIOHEAD_DO_INDICE])
    expect(radiohead).not.toHaveProperty('desambiguacao')
    expect(radiohead).toMatchObject({ pais: 'GB', tipo: 'Group' })
  })

  it('artista que não veio nas respostas fica como estava, sem foto', () => {
    expect(completar([FORA])).toEqual([FORA])
  })

  it('mantém a ordem e as posições do índice', () => {
    expect(
      completar([RADIOHEAD_DO_INDICE, NIRVANA, MO, FORA]).map((a) => a.posicao),
    ).toEqual([1, 12, 724, 999])
  })

  it('sem respostas (as duas fontes falharam), devolve os artistas como estavam', () => {
    expect(completarArtistas([NIRVANA], [], new Map())).toEqual([NIRVANA])
  })
})
