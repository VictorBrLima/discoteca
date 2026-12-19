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
      1990,
    )
    expect(original?.edicao.id).toBe('primeira')
  })

  it('se todas têm marca, é a mais antiga', () => {
    const { original } = edicoesDoAlbum(
      [
        mb('remaster', '2011', { title: 'Disco (Remaster)' }),
        mb('deluxe', '1995', { title: 'Disco (Deluxe)' }),
      ],
      1990,
    )
    expect(original?.edicao.id).toBe('deluxe')
    expect(original?.marca).toBe('Edição especial')
  })

  it('considera só as edições Official, se houver alguma', () => {
    const { original, seletor } = edicoesDoAlbum(
      [mb('promo', '1989', { status: 'Promotion' }), mb('oficial', '1990')],
      1990,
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
      1990,
    )
    expect(original?.edicao.id).toBe('promo')
  })

  it('empate de data: vence a que tem link do Spotify, depois a ordem do MusicBrainz', () => {
    const comLink = edicoesDoAlbum(
      [
        mb('sem-link', '1990-05-01', { country: 'GB' }),
        mb('com-link', '1990-05-01', { country: 'XW', link: LINK_A }),
      ],
      1990,
    )
    expect(comLink.original?.edicao.id).toBe('com-link')
    expect(comLink.original?.link).toBe(LINK_A)

    const semLink = edicoesDoAlbum(
      [
        mb('primeira-no-mb', '1990-05-01', { country: 'GB' }),
        mb('segunda-no-mb', '1990-05-01', { country: 'US' }),
      ],
      1990,
    )
    expect(semLink.original?.edicao.id).toBe('primeira-no-mb')
  })

  it('data parcial vale o primeiro dia do período', () => {
    const { original } = edicoesDoAlbum(
      [mb('completa', '1990-03-01'), mb('so-o-ano', '1990')],
      1990,
    )
    expect(original?.edicao.id).toBe('so-o-ano')
  })

  it('sem edições, não há original', () => {
    expect(edicoesDoAlbum([], 1990)).toEqual({
      original: null,
      seletor: [],
      maisAntigaComLink: null,
    })
  })
})

describe('edicoesDoAlbum: seletor', () => {
  it('em ordem de data, com as sem data no fim', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('sem-data', undefined, { title: 'Outra' }),
        mb('nova', '2001', { title: 'Nova' }),
        mb('velha', '1990'),
      ],
      1990,
    )
    expect(ids(seletor)).toEqual(['velha', 'nova', 'sem-data'])
  })

  it('edições com mesmo título, desambiguação, ano e link contam uma vez', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('cd-uk', '1990-03-01'),
        mb('cd-us', '1990-06-01'),
        mb('vinil', '1990-03-01', { disambiguation: 'vinil' }),
        mb('digital', '1990-09-01', { link: LINK_A }),
        mb('outro-link', '1990-09-01', { link: LINK_B }),
        mb('outro-ano', '1991-01-01'),
      ],
      1990,
    )
    expect(ids(seletor)).toEqual([
      'cd-uk',
      'vinil',
      'digital',
      'outro-link',
      'outro-ano',
    ])
  })

  it('mostra no máximo 30 edições', () => {
    const muitas = Array.from({ length: 35 }, (_, i) =>
      mb(`e${i}`, String(1990 + i), { title: `Disco ${i}` }),
    )
    const { seletor } = edicoesDoAlbum(muitas, 1990)
    expect(seletor).toHaveLength(30)
    expect(seletor[29].edicao.id).toBe('e29')
  })

  it('remaster com link aparece no seletor com a marca Remaster e o link', () => {
    const { seletor } = edicoesDoAlbum(
      [
        mb('original', '1990'),
        mb('remaster', '2011', { title: 'Disco (Remaster)', link: LINK_A }),
      ],
      1990,
    )
    expect(seletor.map(({ marca, link }) => ({ marca, link }))).toEqual([
      { marca: null, link: null },
      { marca: 'Remaster', link: LINK_A },
    ])
  })
})

describe('edicoesDoAlbum: fixtures reais', () => {
  it('OK Computer: a original é a primeira de 1997 e o seletor junta as repetidas', () => {
    const { original, seletor } = edicoesDoAlbum(
      okComputer.releases as EdicaoMB[],
      1997,
    )
    expect(original?.edicao.id).toBe('16f227a1-fa4a-4d7e-bba2-6a8ca18c33a8')
    expect(original?.link).toBeNull()
    expect(seletor).toHaveLength(17)
    expect(ids(seletor)).toContain('30702389-5c67-4438-9ea0-2351c8de0f1d')
    expect(ids(seletor)).toContain('d7881c68-914a-4da3-8a7d-be89f0201307')
  })

  it('Blonde: no empate de 2016-08-20, vence a edição com link', () => {
    const { original, seletor } = edicoesDoAlbum(
      blonde.releases as EdicaoMB[],
      2016,
    )
    expect(original?.edicao.id).toBe('8294645a-f996-44b6-9060-7f189b9f59f3')
    expect(original?.link).toBe(
      'https://open.spotify.com/album/3mH6qwIy9crq0I9YQbOuDf',
    )
    expect(ids(seletor)).toEqual([
      '8294645a-f996-44b6-9060-7f189b9f59f3',
      'cd99ad0a-aea4-4714-971e-70c255b8d363',
      '08f54f68-7c89-4e22-8a0f-ac2b06e48568',
      '32b1c746-8306-49a9-b34c-965cd20fc904',
    ])
  })

  it('Surfer Rosa: a original é a primeira de 1988 e a edição sem data fica no fim', () => {
    const { original, seletor } = edicoesDoAlbum(
      surferRosa.releases as EdicaoMB[],
      1988,
    )
    expect(original?.edicao.id).toBe('379a7960-22cf-480b-b036-6722a1b6f616')
    expect(seletor).toHaveLength(9)
    expect(seletor.at(-1)?.edicao.id).toBe(
      '6db3263e-baa2-4e5f-80dc-c8bad0677777',
    )
  })

  it('Koi no Yokan: as seis edições iguais viram uma', () => {
    const { original, seletor } = edicoesDoAlbum(
      koiNoYokan.releases as EdicaoMB[],
      2012,
    )
    expect(original?.edicao.id).toBe('ed2c719c-1c8e-488e-8ed3-f4cc68e32a49')
    expect(ids(seletor)).toEqual(['ed2c719c-1c8e-488e-8ed3-f4cc68e32a49'])
  })
})

describe('edicoesDoAlbum: mais antiga com link', () => {
  it('é a primeira com link na ordem, mesmo fora das 30 do seletor', () => {
    const muitas = Array.from({ length: 35 }, (_, i) =>
      mb(`e${i}`, String(1990 + i), {
        title: `Disco ${i}`,
        link: i === 32 ? LINK_A : undefined,
      }),
    )
    const { maisAntigaComLink } = edicoesDoAlbum(muitas, 1990)
    expect(maisAntigaComLink?.edicao.id).toBe('e32')
  })

  it('sem nenhum link, é null', () => {
    expect(
      edicoesDoAlbum(koiNoYokan.releases as EdicaoMB[], 2012).maisAntigaComLink,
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
      1990,
    )
    expect(maisAntigaComLink?.edicao.id).toBe('digital')
  })

  it('Abbey Road e The Dark Side of the Moon: é a digital do mesmo disco, sem marca', () => {
    const abbey = edicoesDoAlbum(abbeyRoad.releases as EdicaoMB[], 1969)
    expect(abbey.original?.edicao.date).toBe('1969')
    expect(abbey.maisAntigaComLink).toMatchObject({
      marca: null,
      edicao: { date: '2015-12-24' },
    })
    const dark = edicoesDoAlbum(darkSide, 1973)
    expect(dark.original?.edicao.date).toBe('1973')
    expect(dark.maisAntigaComLink).toMatchObject({
      marca: null,
      edicao: { date: '2016' },
    })
  })

  it('OK Computer: é a edição digital de 2016', () => {
    expect(
      edicoesDoAlbum(okComputer.releases as EdicaoMB[], 1997).maisAntigaComLink
        ?.edicao.id,
    ).toBe('30702389-5c67-4438-9ea0-2351c8de0f1d')
  })
})
