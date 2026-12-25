import { describe, expect, it } from 'vitest'
import okComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import blonde from '../fixtures/musicbrainz/edicoes-blonde.json'
import surferRosa from '../fixtures/musicbrainz/edicoes-surfer-rosa.json'
import koiNoYokan from '../fixtures/musicbrainz/edicoes-koi-no-yokan.json'
import abbeyRoad from '../fixtures/musicbrainz/edicoes-abbey-road.json'
import darkSide1 from '../fixtures/musicbrainz/edicoes-dark-side.json'
import darkSide2 from '../fixtures/musicbrainz/edicoes-dark-side-2.json'
import {
  edicoesDoAlbum,
  faixasDoLancamento,
  marcaDeReedicao,
  nomeDaEdicao,
} from '../../src/dominio/edicoes'
import type { EdicaoMB } from '../../src/api/musicbrainz'

const darkSide = [...darkSide1.releases, ...darkSide2.releases] as EdicaoMB[]

const edicao = (title: string, date?: string, disambiguation?: string) => ({
  title,
  date,
  disambiguation,
})

/** Quantas edições do fixture recebem cada marca. */
function contarMarcas(edicoes: EdicaoMB[], anoDoAlbum: number) {
  const contagem: Record<string, number> = {}
  const faixas = faixasDoLancamento(edicoes, anoDoAlbum)
  for (const e of edicoes) {
    const marca = marcaDeReedicao(e, anoDoAlbum, faixas) ?? 'sem marca'
    contagem[marca] = (contagem[marca] ?? 0) + 1
  }
  return contagem
}

const porId = (edicoes: EdicaoMB[], id: string) => {
  const achada = edicoes.find((e) => e.id.startsWith(id))
  if (!achada) throw new Error(`edição ${id} não está no fixture`)
  return achada
}

/** A marca de uma edição do fixture; o começo do id basta. */
const marcaNo = (edicoes: EdicaoMB[], id: string, anoDoAlbum: number) =>
  marcaDeReedicao(
    porId(edicoes, id),
    anoDoAlbum,
    faixasDoLancamento(edicoes, anoDoAlbum),
  )

describe('marcaDeReedicao (história 24)', () => {
  it('"remaster" no título ou na desambiguação é Remaster', () => {
    expect(marcaDeReedicao(edicao('Abbey Road (Remastered)'), 1969)).toBe(
      'Remaster',
    )
    expect(
      marcaDeReedicao(
        edicao('Surfer Rosa', '2007-05-29', '2007 remaster'),
        1988,
      ),
    ).toBe('Remaster')
  })

  it('Remaster vence Edição especial', () => {
    expect(
      marcaDeReedicao(edicao('Deluxe Edition', '1990', 'remastered'), 1990),
    ).toBe('Remaster')
  })

  it('deluxe, anniversary, bonus, edição e afins são Edição especial', () => {
    for (const titulo of [
      'Rumours (Deluxe)',
      'Expanded',
      'Special Edition',
      "Collector's Box",
      '50th Anniversary',
      'Edição comemorativa',
      'Bonus Tracks',
      'OK Computer OKNOTOK 1997 2017',
    ])
      expect(marcaDeReedicao(edicao(titulo, '1990'), 1990)).toBe(
        'Edição especial',
      )
  })

  it('sem saber as faixas, mais de um ano depois é Reedição; até um ano, não', () => {
    expect(marcaDeReedicao(edicao('X', '1999'), 1997)).toBe('Reedição')
    expect(marcaDeReedicao(edicao('X', '1998-12-31'), 1997)).toBeNull()
    expect(marcaDeReedicao(edicao('X', '1997-06-16'), 1997)).toBeNull()
  })

  it('sem data da edição ou do álbum, não marca por data', () => {
    expect(marcaDeReedicao(edicao('X'), 1997)).toBeNull()
    expect(marcaDeReedicao(edicao('X', '2016'), null)).toBeNull()
  })

  describe('fixtures reais, um por caso do levantamento 0006', () => {
    it('OK Computer: a edição digital de 2016, com as faixas de 1997, é o mesmo disco', () => {
      const edicoes = okComputer.releases as EdicaoMB[]
      expect(marcaNo(edicoes, '30702389', 1997)).toBeNull()
      expect(marcaNo(edicoes, 'd7881c68', 1997)).toBe('Edição especial')
      expect(contarMarcas(edicoes, 1997)).toEqual({
        'sem marca': 25,
        Reedição: 5,
        'Edição especial': 9,
      })
    })

    it('OK Computer: o repress de 1999 é o mesmo disco; a edição de 2009 com CD extra é Reedição', () => {
      const edicoes = okComputer.releases as EdicaoMB[]
      expect(marcaNo(edicoes, '1c16cd42', 1997)).toBeNull()
      expect(marcaNo(edicoes, 'bdf93ecb', 1997)).toBe('Reedição')
      // "special collector's edition" no texto.
      expect(marcaNo(edicoes, 'd4635a34', 1997)).toBe('Edição especial')
    })

    it('The Dark Side of the Moon: a edição digital de 2016 é o mesmo disco', () => {
      expect(marcaNo(darkSide, 'bdd366fd', 1973)).toBeNull()
      // 50th anniversary, remastered.
      expect(marcaNo(darkSide, '70fc98ac', 1973)).toBe('Remaster')
    })

    it('Abbey Road: a digital de 2015 é o mesmo disco; a de luxo, não', () => {
      const edicoes = abbeyRoad.releases as EdicaoMB[]
      expect(marcaNo(edicoes, '31765b9f', 1969)).toBeNull()
      expect(marcaNo(edicoes, 'baf55e8b', 1969)).toBe('Edição especial')
      // Três vinis, 40 faixas, sem nada no título.
      expect(marcaNo(edicoes, 'd23f0ad2', 1969)).toBe('Reedição')
      // Uma faixa a menos.
      expect(marcaNo(edicoes, '53f352b2', 1969)).toBe('Reedição')
    })

    it('Abbey Road: nova mixagem posterior é Edição especial, com as mesmas faixas', () => {
      const edicoes = abbeyRoad.releases as EdicaoMB[]
      expect(marcaNo(edicoes, '54fe3b07', 1969)).toBe('Edição especial')
      expect(marcaNo(edicoes, 'aa01f277', 1969)).toBe('Edição especial')
    })

    it('Abbey Road: "re‐mastered" com hífen é Remaster', () => {
      const edicoes = abbeyRoad.releases as EdicaoMB[]
      expect(marcaNo(edicoes, '630bce3e', 1969)).toBe('Remaster')
    })

    it('Surfer Rosa: as camadas do SACD híbrido contam uma vez', () => {
      const edicoes = surferRosa.releases as EdicaoMB[]
      expect(marcaNo(edicoes, '6624a8fa', 1988)).toBeNull()
    })

    it('Blonde (link na original): a edição com link não tem marca', () => {
      const edicoes = blonde.releases as EdicaoMB[]
      expect(
        marcaDeReedicao(
          porId(edicoes, '8294645a-f996-44b6-9060-7f189b9f59f3'),
          2016,
        ),
      ).toBeNull()
      expect(contarMarcas(edicoes, 2016)).toEqual({
        'sem marca': 4,
        Reedição: 1,
      })
    })

    it('Surfer Rosa (link só em remaster): a edição com link é Remaster', () => {
      const edicoes = surferRosa.releases as EdicaoMB[]
      expect(
        marcaDeReedicao(
          porId(edicoes, 'f4b8b745-995f-4fe7-aed9-ee4ed0146e31'),
          1988,
        ),
      ).toBe('Remaster')
      expect(contarMarcas(edicoes, 1988)).toEqual({
        'sem marca': 13,
        Remaster: 1,
      })
    })

    it('Koi no Yokan (sem link): nenhuma edição tem marca', () => {
      expect(contarMarcas(koiNoYokan.releases as EdicaoMB[], 2012)).toEqual({
        'sem marca': 6,
      })
    })
  })
})

const LINK_A = 'https://open.spotify.com/album/AAAAAAAAAAAAAAAAAAAAAA'
const LINK_B = 'https://open.spotify.com/album/BBBBBBBBBBBBBBBBBBBBBB'

/** Edição montada à mão, no formato do MusicBrainz. */
const mb = (
  id: string,
  date: string | undefined,
  extra: Partial<EdicaoMB> & { link?: string } = {},
): EdicaoMB => {
  const { link, ...resto } = extra
  return {
    id,
    title: 'Disco',
    date,
    status: 'Official',
    relations: link
      ? [{ type: 'free streaming', url: { resource: link } }]
      : [],
    ...resto,
  }
}

const ids = (itens: Array<{ edicao: EdicaoMB }>) =>
  itens.map((i) => i.edicao.id)

describe('edicoesDoAlbum: edição original', () => {
  it('é a mais antiga sem marca de reedição', () => {
    const { original } = edicoesDoAlbum(
      [
        mb('deluxe', '1990', { title: 'Disco (Deluxe)' }),
        mb('reedicao', '2005'),
        mb('primeira', '1990-03-01'),
      ],
      '1990',
    )
    expect(original?.edicao.id).toBe('primeira')
  })

  it('se todas têm marca, é a mais antiga', () => {
    const { original } = edicoesDoAlbum(
      [
        mb('remaster', '2011', { title: 'Disco (Remaster)' }),
        mb('deluxe', '1995', { title: 'Disco (Deluxe)' }),
      ],
      '1990',
    )
    expect(original?.edicao.id).toBe('deluxe')
    expect(original?.marca).toBe('Edição especial')
  })

  it('considera só as edições Official, se houver alguma', () => {
    const { original, seletor } = edicoesDoAlbum(
      [mb('promo', '1989', { status: 'Promotion' }), mb('oficial', '1990')],
      '1990',
    )
    expect(original?.edicao.id).toBe('oficial')
    expect(ids(seletor)).toEqual(['oficial'])
  })

  it('sem nenhuma Official, considera todas', () => {
    const { original } = edicoesDoAlbum(
      [
        mb('bootleg', '1991', { status: 'Bootleg' }),
        mb('promo', '1990', { status: 'Promotion' }),
      ],
      '1990',
    )
    expect(original?.edicao.id).toBe('promo')
  })

  it('empate de data: vence a que tem link do Spotify, depois a ordem do MusicBrainz', () => {
    const comLink = edicoesDoAlbum(
      [
        mb('sem-link', '1990-05-01', { country: 'GB' }),
        mb('com-link', '1990-05-01', { country: 'XW', link: LINK_A }),
      ],
      '1990',
    )
    expect(comLink.original?.edicao.id).toBe('com-link')
    expect(comLink.original?.link).toBe(LINK_A)

    const semLink = edicoesDoAlbum(
      [
        mb('primeira-no-mb', '1990-05-01', { country: 'GB' }),
        mb('segunda-no-mb', '1990-05-01', { country: 'US' }),
      ],
      '1990',
    )
    expect(semLink.original?.edicao.id).toBe('primeira-no-mb')
  })

  it('data parcial vale o primeiro dia do período', () => {
    const { original } = edicoesDoAlbum(
      [mb('completa', '1990-03-01'), mb('so-o-ano', '1990')],
      '1990',
    )
    expect(original?.edicao.id).toBe('so-o-ano')
  })

  it('é a que tem a data do lançamento do álbum, mesmo com uma data incompleta antes', () => {
    const { original } = edicoesDoAlbum(
      [mb('so-o-ano', '1990'), mb('lancamento', '1990-09-26')],
      '1990-09-26',
    )
    expect(original?.edicao.id).toBe('lancamento')
  })

  it('uma edição com marca não vira a original por ter a data do álbum', () => {
    const { original } = edicoesDoAlbum(
      [
        mb('deluxe', '1990-09-26', { title: 'Disco (Deluxe)' }),
        mb('comum', '1990-10-01'),
      ],
      '1990-09-26',
    )
    expect(original?.edicao.id).toBe('comum')
  })

  it('sem edições, não há original', () => {
    expect(edicoesDoAlbum([], '1990')).toEqual({
      original: null,
      seletor: [],
      maisAntigaComLink: null,
      emOrdem: [],
    })
  })
})

/** Uma mídia com o formato e o número de faixas. */
const midia = (format: string, faixas = 10) => ({
  media: [{ format, 'track-count': faixas }],
})

describe('edicoesDoAlbum: seletor (decisão 0024)', () => {
  it('a original vem primeiro; depois, em ordem de data, com as sem data no fim', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('sem-data', undefined, { title: 'Disco (Remaster)' }),
        mb('nova', '2001', { title: 'Disco (Deluxe)' }),
        mb('fita', '1990', midia('Cassette')),
        mb('vinil', '1990-09-26', midia('12" Vinyl')),
      ],
      '1990-09-26',
    )
    expect(ids(seletor)).toEqual(['vinil', 'fita', 'nova', 'sem-data'])
  })

  it('o mesmo disco relançado é uma opção por formato e número de faixas', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('vinil', '1990-03-01', midia('12" Vinyl')),
        mb('vinil-us', '1990-06-01', midia('Vinyl')),
        mb('cd', '1990-07-01', midia('CD')),
        mb('cd-com-bonus', '1990-08-01', midia('CD', 11)),
        mb('vinil-2005', '2005', midia('12" Vinyl')),
        mb('shm-cd', '2008', midia('SHM-CD')),
      ],
      '1990-03-01',
    )
    expect(ids(seletor)).toEqual(['vinil', 'cd', 'cd-com-bonus'])
    expect(seletor[0].equivalentes).toEqual(['vinil', 'vinil-us', 'vinil-2005'])
  })

  it('remasters de anos diferentes continuam separados', () => {
    const remaster = { title: 'Disco (Remaster)', ...midia('CD') }
    const { seletor } = edicoesDoAlbum(
      [
        mb('original', '1990', midia('CD')),
        mb('de-1999', '1999', remaster),
        mb('de-2011', '2011-02', remaster),
        mb('de-2011-us', '2011-05', remaster),
      ],
      '1990',
    )
    expect(ids(seletor)).toEqual(['original', 'de-1999', 'de-2011'])
  })

  it('links diferentes do Spotify nunca se juntam', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('original', '1990', midia('CD')),
        mb('digital-a', '2012', { ...midia('Digital Media'), link: LINK_A }),
        mb('digital-b', '2014', { ...midia('Digital Media'), link: LINK_B }),
        mb('digital-sem', '2010', midia('Digital Media')),
      ],
      '1990',
    )
    expect(ids(seletor)).toEqual(['original', 'digital-a', 'digital-b'])
  })

  it('a opção é da preferida e abre o link de uma edição equivalente', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('original', '1990', midia('CD')),
        mb('digital-sem', '2010', midia('Digital Media')),
        mb('digital-com', '2012', { ...midia('Digital Media'), link: LINK_A }),
      ],
      '1990',
      'digital-sem',
    )
    expect(ids(seletor)).toEqual(['original', 'digital-sem'])
    expect(seletor[1].link).toBe(LINK_A)
  })

  it('com mais de 30, ficam a original, a preferida, as com link e o mesmo disco', () => {
    const muitas = [
      ...Array.from({ length: 40 }, (_, i) =>
        mb(`r${i}`, String(1960 + i), { title: 'Disco (Remaster)' }),
      ),
      mb('original', '1990-05-05', midia('CD')),
      mb('fita', '1991', midia('Cassette')),
      mb('com-link', '2020', { title: 'Disco (Deluxe)', link: LINK_A }),
    ]
    const { seletor } = edicoesDoAlbum(muitas, '1990-05-05', 'r39')
    expect(seletor).toHaveLength(30)
    expect(ids(seletor)).toEqual(
      expect.arrayContaining(['original', 'fita', 'com-link', 'r39', 'r0']),
    )
    // As 26 vagas que sobram são dos remasters mais antigos.
    expect(ids(seletor)).toContain('r25')
    expect(ids(seletor)).not.toContain('r26')
  })

  it('remaster com link aparece no seletor com a marca Remaster e o link', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('original', '1990'),
        mb('remaster', '2011', { title: 'Disco (Remaster)', link: LINK_A }),
      ],
      '1990',
    )
    expect(seletor.map(({ marca, link }) => ({ marca, link }))).toEqual([
      { marca: null, link: null },
      { marca: 'Remaster', link: LINK_A },
    ])
  })
})

describe('edicoesDoAlbum: fixtures reais', () => {
  /** Os links do Spotify de todas as edições oficiais do fixture. */
  const linksDe = (edicoes: EdicaoMB[]) => [
    ...new Set(
      edicoes
        .filter((e) => e.status === 'Official')
        .flatMap((e) => e.relations ?? [])
        .filter((r) => !r.ended)
        .flatMap((r) => r.url?.resource ?? [])
        .filter((link) => link.includes('open.spotify.com/album/')),
    ),
  ]
  const linksDoSeletor = (seletor: Array<{ link: string | null }>) =>
    seletor.flatMap((e) => e.link ?? [])

  it('OK Computer: a original é a de 21/05/1997, e as 39 edições viram 13 opções', () => {
    const edicoes = okComputer.releases as EdicaoMB[]
    const { original, seletor } = edicoesDoAlbum(edicoes, '1997-05-21')
    expect(original?.edicao.id).toBe('1834eae1-741b-3c03-9ca5-0df3decb43ea')
    expect(seletor[0]).toBe(original)
    expect(seletor).toHaveLength(13)
    expect(linksDoSeletor(seletor).sort()).toEqual(linksDe(edicoes).sort())
  })

  it('Abbey Road: a original é a britânica, e os dois links do Spotify estão no seletor', () => {
    const edicoes = abbeyRoad.releases as EdicaoMB[]
    const { original, seletor } = edicoesDoAlbum(edicoes, '1969-09-26')
    expect(original?.edicao).toMatchObject({
      date: '1969-09-26',
      country: 'GB',
    })
    expect(seletor).toHaveLength(21)
    expect(linksDe(edicoes)).toHaveLength(2)
    expect(linksDoSeletor(seletor).sort()).toEqual(linksDe(edicoes).sort())
  })

  it('The Dark Side of the Moon: 30 opções, com os dois links do Spotify', () => {
    const { original, seletor } = edicoesDoAlbum(darkSide, '1973-03-24')
    expect(original?.edicao).toMatchObject({
      date: '1973-03-24',
      country: 'GB',
    })
    expect(seletor).toHaveLength(30)
    expect(linksDe(darkSide)).toHaveLength(2)
    expect(linksDoSeletor(seletor).sort()).toEqual(linksDe(darkSide).sort())
  })

  it('Blonde: no empate de 2016-08-20, vence a edição com link', () => {
    const { original } = edicoesDoAlbum(
      blonde.releases as EdicaoMB[],
      '2016-08-20',
    )
    expect(original?.edicao.id).toBe('8294645a-f996-44b6-9060-7f189b9f59f3')
    expect(original?.link).toBe(
      'https://open.spotify.com/album/3mH6qwIy9crq0I9YQbOuDf',
    )
  })

  it('Surfer Rosa: a original é o vinil de 21/03/1988, e o CD de 14 faixas é outra opção', () => {
    const { original, seletor } = edicoesDoAlbum(
      surferRosa.releases as EdicaoMB[],
      '1988-03-21',
    )
    expect(original?.edicao.date).toBe('1988-03-21')
    expect(seletor).toHaveLength(6)
    expect(seletor.map((e) => nomeDaEdicao(e, original))).toContain(
      'Original (CD, 1988), 14 faixas',
    )
  })

  it('Koi no Yokan: as seis edições iguais viram uma', () => {
    const { seletor } = edicoesDoAlbum(
      koiNoYokan.releases as EdicaoMB[],
      '2012-11-12',
    )
    expect(seletor).toHaveLength(1)
    expect(seletor[0].equivalentes).toHaveLength(6)
  })

  it('nenhum dos discos tem duas opções com o mesmo nome', () => {
    for (const [edicoes, data] of [
      [okComputer.releases, '1997-05-21'],
      [abbeyRoad.releases, '1969-09-26'],
      [darkSide, '1973-03-24'],
      [surferRosa.releases, '1988-03-21'],
    ] as Array<[EdicaoMB[], string]>) {
      const { original, seletor } = edicoesDoAlbum(edicoes, data)
      const nomes = seletor.map((e) => nomeDaEdicao(e, original))
      expect(new Set(nomes).size).toBe(nomes.length)
    }
  })
})

describe('nomeDaEdicao', () => {
  const nomes = (edicoes: EdicaoMB[]) => {
    const { original, seletor } = edicoesDoAlbum(edicoes, '1990')
    return seletor.map((e) => nomeDaEdicao(e, original))
  }

  it('a original é "Original"; as outras levam o formato e o ano', () => {
    expect(
      nomes([
        mb('a', '1990', midia('12" Vinyl')),
        mb('b', '1991', midia('Cassette')),
        mb('c', '2011', { title: 'Disco (Remaster)', ...midia('CD') }),
        mb('d', '2016', midia('Digital Media')),
      ]),
    ).toEqual([
      'Original',
      'Original (cassete, 1991)',
      'Remaster (CD, 2011)',
      'Original (digital, 2016)',
    ])
  })

  it('diz o número de faixas quando é diferente do da original', () => {
    expect(
      nomes([
        mb('a', '1990', midia('CD')),
        mb('b', '2011', { title: 'Disco (Deluxe)', ...midia('CD', 23) }),
      ]),
    ).toEqual(['Original', 'Edição especial (CD, 2011), 23 faixas'])
  })

  it('sem formato ou sem ano, diz só o que há', () => {
    expect(
      nomes([
        mb('a', '1990'),
        mb('b', '2011', { title: 'Disco (Deluxe)' }),
        mb('c', undefined, { title: 'Disco (Remaster)' }),
      ]),
    ).toEqual(['Original', 'Edição especial (2011)', 'Remaster'])
  })
})

describe('edicoesDoAlbum: mais antiga com link', () => {
  it('é a primeira com link na ordem', () => {
    const muitas = Array.from({ length: 35 }, (_, i) =>
      mb(`e${i}`, String(1990 + i), {
        title: `Disco ${i}`,
        link: i === 32 ? LINK_A : undefined,
      }),
    )
    const { maisAntigaComLink } = edicoesDoAlbum(muitas, '1990')
    expect(maisAntigaComLink?.edicao.id).toBe('e32')
  })

  it('sem nenhum link, é null', () => {
    expect(
      edicoesDoAlbum(koiNoYokan.releases as EdicaoMB[], '2012-11-12')
        .maisAntigaComLink,
    ).toBeNull()
  })

  it('o mesmo disco vem antes de um remaster mais antigo', () => {
    const { maisAntigaComLink } = edicoesDoAlbum(
      [
        mb('original', '1990', { media: [{ 'track-count': 10 }] }),
        mb('remaster', '2005', {
          title: 'Disco (Remaster)',
          media: [{ 'track-count': 10 }],
          link: LINK_A,
        }),
        mb('digital', '2012', { media: [{ 'track-count': 10 }], link: LINK_B }),
      ],
      '1990',
    )
    expect(maisAntigaComLink?.edicao.id).toBe('digital')
  })

  it('Abbey Road e The Dark Side of the Moon: é a digital do mesmo disco, sem marca', () => {
    const abbey = edicoesDoAlbum(abbeyRoad.releases as EdicaoMB[], '1969-09-26')
    expect(abbey.maisAntigaComLink).toMatchObject({
      marca: null,
      edicao: { date: '2015-12-24' },
    })
    const dark = edicoesDoAlbum(darkSide, '1973-03-24')
    expect(dark.maisAntigaComLink).toMatchObject({
      marca: null,
      edicao: { date: '2016' },
    })
  })

  it('OK Computer: é a edição digital de 2016', () => {
    expect(
      edicoesDoAlbum(okComputer.releases as EdicaoMB[], '1997-05-21')
        .maisAntigaComLink?.edicao.id,
    ).toBe('30702389-5c67-4438-9ea0-2351c8de0f1d')
  })
})
