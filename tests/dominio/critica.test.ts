import { describe, expect, it } from 'vitest'
import { avaliacoesDaResposta } from '../../src/api/wikidata'
import {
  comResenhas,
  criticaDoDisco,
  criticaEmEstrelas,
  estrelas,
  notaDe0a100,
  type AvaliacaoDoDisco,
} from '../../src/dominio/critica'
import album from '../fixtures/musicbrainz/album-ok-computer.json'
import okComputer from '../fixtures/wikidata/avaliacoes-ok-computer.json'
import wastingLight from '../fixtures/wikidata/avaliacoes-wasting-light.json'

describe('notaDe0a100', () => {
  it('converte frações, com ponto ou vírgula', () => {
    expect(notaDe0a100('4/5')).toBe(80)
    expect(notaDe0a100('4.5/5')).toBe(90)
    expect(notaDe0a100('8,5/10')).toBe(85)
    expect(notaDe0a100(' 92 / 100 ')).toBe(92)
    expect(notaDe0a100('2/3')).toBe(67)
  })

  it('converte porcentagens', () => {
    expect(notaDe0a100('92%')).toBe(92)
    expect(notaDe0a100('87.6 %')).toBe(88)
  })

  it('converte notas em letra, em maiúscula ou minúscula', () => {
    expect(notaDe0a100('A+')).toBe(98)
    expect(notaDe0a100('A')).toBe(95)
    expect(notaDe0a100('b-')).toBe(80)
    expect(notaDe0a100('F')).toBe(40)
  })

  it('o sinal de menos Unicode vale como "-"', () => {
    expect(notaDe0a100('A−')).toBe(91)
    expect(notaDe0a100('B−')).toBe(80)
  })

  it('notas que não convertem devolvem null', () => {
    expect(notaDe0a100('5/5 stars')).toBeNull()
    expect(notaDe0a100('favorable')).toBeNull()
    expect(notaDe0a100('4/0')).toBeNull()
    expect(notaDe0a100('1.2.3/5')).toBeNull()
    expect(notaDe0a100('G')).toBeNull()
    expect(notaDe0a100('')).toBeNull()
  })

  it('resultado fora de 0 a 100 é inválido', () => {
    expect(notaDe0a100('6/5')).toBeNull()
    expect(notaDe0a100('120%')).toBeNull()
  })
})

describe('criticaEmEstrelas (história 57)', () => {
  it('média arredondada à dezena e dividida por 20, em meias estrelas', () => {
    // 90 e 83 dão 86,5, que arredonda para 90: 4,5 estrelas.
    expect(
      criticaEmEstrelas([
        { fonte: 'AllMusic', nota: '4.5/5' },
        { fonte: 'Pitchfork', nota: '8.3/10' },
      ]).estrelas,
    ).toBe(4.5)
    // 80 e 73 dão 76,5, que arredonda para 80: 4 estrelas.
    expect(
      criticaEmEstrelas([
        { fonte: 'A', nota: '4/5' },
        { fonte: 'B', nota: 'C' },
      ]).estrelas,
    ).toBe(4)
    expect(criticaEmEstrelas([{ fonte: 'A', nota: '100%' }]).estrelas).toBe(5)
    expect(criticaEmEstrelas([{ fonte: 'A', nota: '0/10' }]).estrelas).toBe(0)
  })

  it('notas que não convertem ficam fora da média e voltam no formato original', () => {
    const resultado = criticaEmEstrelas([
      { fonte: 'AllMusic', nota: '5/5' },
      { fonte: 'Rolling Stone', nota: '5/5 stars' },
    ])
    expect(resultado.estrelas).toBe(5)
    expect(resultado.notas).toEqual([
      { fonte: 'AllMusic', nota: '5/5', valor: 100 },
      { fonte: 'Rolling Stone', nota: '5/5 stars', valor: null },
    ])
  })

  it('sem nenhuma nota convertida, não há estrelas', () => {
    expect(criticaEmEstrelas([]).estrelas).toBeNull()
    expect(
      criticaEmEstrelas([{ fonte: 'A', nota: 'favorable' }]).estrelas,
    ).toBeNull()
  })
})

describe('estrelas', () => {
  it('4,5 vira quatro cheias e uma meia; o resto completa com vazias até 5', () => {
    expect(estrelas(4.5)).toEqual(['cheia', 'cheia', 'cheia', 'cheia', 'meia'])
    expect(estrelas(3)).toEqual(['cheia', 'cheia', 'cheia', 'vazia', 'vazia'])
    expect(estrelas(0.5)).toEqual(['meia', 'vazia', 'vazia', 'vazia', 'vazia'])
    expect(estrelas(0)).toEqual(['vazia', 'vazia', 'vazia', 'vazia', 'vazia'])
    expect(estrelas(5)).toEqual(['cheia', 'cheia', 'cheia', 'cheia', 'cheia'])
  })
})

describe('criticaDoDisco (histórias 57 a 60, decisão 0027)', () => {
  const nota = (
    nome: string | null,
    valor: string,
    id: string | null = nome,
  ): AvaliacaoDoDisco => ({ tipo: 'nota', id, nome, nota: valor, ano: null })
  const premio = (
    tipo: 'premio' | 'indicacao',
    nome: string,
    ano: number | null = null,
  ): AvaliacaoDoDisco => ({ tipo, id: `id-${nome}`, nome, ano })

  it('OK Computer: 5 do AllMusic e 94 do Album of the Year ganham a escala', () => {
    // 100 e 94 dão 97, que arredonda para 100: 5 estrelas.
    expect(criticaDoDisco(avaliacoesDaResposta(okComputer))).toEqual({
      media: 5,
      quantasNaMedia: 2,
      fontes: [
        {
          fonte: 'AllMusic',
          nota: '5/5',
          url: 'https://www.allmusic.com/album/mw0000024289',
        },
        {
          fonte: 'Album of the Year',
          nota: '94/100',
          url: 'https://www.albumoftheyear.org/album/362',
        },
        {
          fonte: 'Metacritic',
          nota: '',
          url: 'https://www.metacritic.com/music/ok-computer-oknotok-1997-2017/radiohead',
        },
      ],
      premios: [],
    })
  })

  it('Wasting Light: quatro escalas na média, e o prêmio antes da indicação', () => {
    const critica = criticaDoDisco(avaliacoesDaResposta(wastingLight))
    // 90, 73, 69 e 78 dão 77,5, que arredonda para 80: 4 estrelas.
    expect(critica.media).toBe(4)
    expect(critica.fontes.map((f) => f.nota)).toEqual([
      '4,5/5',
      '73/100',
      '6,9/10',
      '78/100',
    ])
    expect(critica.premios).toEqual([
      {
        nome: 'Grammy Award para melhor álbum de rock',
        ano: 2012,
        ganhou: true,
      },
      { nome: 'Grammy Award para álbum do ano', ano: 2012, ganhou: false },
    ])
  })

  it('sem escala conhecida, a nota aparece mas fica fora da média', () => {
    expect(criticaDoDisco([nota('Revista X', '4')])).toMatchObject({
      media: null,
      quantasNaMedia: 0,
      fontes: [{ fonte: 'Revista X', nota: '4' }],
    })
  })

  it('a fonte repetida conta uma vez, pela nota que converte', () => {
    const critica = criticaDoDisco([
      nota('Revista X', 'ótimo'),
      nota('Revista X', '4/5'),
      nota('Revista X', '1/5'),
    ])
    expect(critica.fontes).toEqual([{ fonte: 'Revista X', nota: '4/5' }])
    expect(critica.media).toBe(4)
  })

  it('duas fontes sem rótulo contam como duas', () => {
    const critica = criticaDoDisco([
      nota(null, '8/10', 'Q1'),
      nota(null, '4/10', 'Q2'),
    ])
    expect(critica.quantasNaMedia).toBe(2)
    expect(critica.media).toBe(3)
  })

  it('a indicação some quando o mesmo prêmio foi ganho', () => {
    const { premios } = criticaDoDisco([
      premio('indicacao', 'Grammy', 2012),
      premio('premio', 'Grammy', 2012),
      premio('indicacao', 'Brit', 2011),
    ])
    expect(premios).toEqual([
      { nome: 'Grammy', ano: 2012, ganhou: true },
      { nome: 'Brit', ano: 2011, ganhou: false },
    ])
  })

  it('nota sem fonte aparece como não informada; prêmio sem nome, não', () => {
    const critica = criticaDoDisco([
      nota(null, '53/100'),
      { tipo: 'premio', id: 'Q1', nome: null, ano: null },
    ])
    expect(critica.fontes).toEqual([
      { fonte: 'Fonte não informada', nota: '53/100' },
    ])
    expect(critica.premios).toEqual([])
  })
})

describe('onde ler a crítica (decisão 0064)', () => {
  const semNada = criticaDoDisco([])

  it('OK Computer: as resenhas do MusicBrainz, sem repetir o AllMusic', () => {
    const { fontes, media } = comResenhas(
      criticaDoDisco(avaliacoesDaResposta(okComputer)),
      album.relations,
    )
    expect(media).toBe(5)
    expect(fontes.filter((f) => f.fonte === 'AllMusic')).toHaveLength(1)
    expect(fontes.map((f) => f.fonte)).toEqual([
      'AllMusic',
      'Album of the Year',
      'Metacritic',
      'Chicago Tribune',
      'Time',
      'BBC',
      // O endereço é o de uma cópia do Internet Archive.
      'Pitchfork',
      'Entertainment Weekly',
      'inmusicwetrust.com',
    ])
    expect(fontes.every((f) => /^https?:/.test(f.url ?? ''))).toBe(true)
  })

  it('só entram resenhas, com endereço da web e no ar', () => {
    const link = (type: string, resource: string, ended = false) => ({
      type,
      url: { resource },
      ended,
    })
    expect(
      comResenhas(semNada, [
        link('review', 'javascript:alert(1)'),
        link('discogs', 'https://www.discogs.com/master/1'),
        link('review', 'https://www.nme.com/a', true),
        link('review', 'https://exemplo.com.br/a'),
      ]).fontes,
    ).toEqual([
      { fonte: 'exemplo.com.br', nota: '', url: 'https://exemplo.com.br/a' },
    ])
    expect(comResenhas(semNada).fontes).toEqual([])
  })

  const linha = (tipo: string, nota: string, url?: string) => ({
    tipo: { value: tipo },
    item: { value: 'http://www.wikidata.org/entity/Q31181' },
    itemLabel: { value: 'AllMusic' },
    nota: { value: nota },
    ...(url ? { url: { value: url } } : {}),
  })
  const fontes = (...bindings: ReturnType<typeof linha>[]) =>
    criticaDoDisco(avaliacoesDaResposta({ results: { bindings } })).fontes

  it('a página da fonte vale mais que a referência da nota', () => {
    expect(
      fontes(linha('nota', '4', 'https://a.com/x'), linha('pagina', 'mw1')),
    ).toEqual([
      {
        fonte: 'AllMusic',
        nota: '4/5',
        url: 'https://www.allmusic.com/album/mw1',
      },
    ])
    expect(fontes(linha('nota', '4', 'https://a.com/x'))).toEqual([
      { fonte: 'AllMusic', nota: '4/5', url: 'https://a.com/x' },
    ])
  })

  it('código ou endereço estranho não vira link', () => {
    expect(
      fontes(linha('nota', '4', 'data:text/html,x'), linha('pagina', 'a b"')),
    ).toEqual([{ fonte: 'AllMusic', nota: '4/5' }])
  })

  it('de duas páginas, a do formato completo e a do disco original', () => {
    expect(
      fontes(
        linha('pagina', 'x/ok-computer-oknotok/radiohead'),
        linha('pagina', 'x/ok-computer/radiohead'),
        linha('pagina', 'x/ok'),
      )[0].url,
    ).toBe('https://www.allmusic.com/album/x/ok-computer/radiohead')
  })
})
