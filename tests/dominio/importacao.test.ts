import { describe, expect, it } from 'vitest'
import type { AlbumDaBuscaMB } from '../../src/api/musicbrainz'
import type { AlbumDoIndice } from '../../src/api/indice'
import { CsvCortado, lerCsv } from '../../src/dominio/csv'
import {
  acharNoIndice,
  ArquivoRecusado,
  candidatoDaBusca,
  desfazerEscapes,
  escolher,
  lerArquivo,
  porTitulo,
  textoDoArquivo,
  tituloSemEdicao,
  type Candidato,
  type DiscoDoArquivo,
} from '../../src/dominio/importacao'
import { normalizar } from '../../src/dominio/texto'
import bruta from '../fixtures/musicbrainz/albuns-por-nome.json'

const CABECALHO_RYM =
  'RYM Album, First Name,Last Name,First Name localized, Last Name localized,Title,Release_Date,Rating,Ownership,Purchase Date,Media Type,Review'
const rym = (...linhas: string[]) => [CABECALHO_RYM, ...linhas].join('\n')

describe('lerCsv', () => {
  it('lê aspas, vírgula e quebra de linha dentro do campo', () => {
    expect(lerCsv('a,b\r\n"x, ""y""\nz", "2"\r\n')).toEqual([
      ['a', 'b'],
      ['x, "y"\nz', '2'],
    ])
  })

  it('aceita aspas soltas, campos vazios e o ponto e vírgula do Excel', () => {
    expect(lerCsv('a;b;c\n"diz "oi" a ela";;\n\n')).toEqual([
      ['a', 'b', 'c'],
      ['diz "oi" a ela', '', ''],
    ])
  })

  it('aspas que não fecham são um arquivo cortado', () => {
    expect(() => lerCsv('a,b\n"x,1')).toThrow(CsvCortado)
  })
})

describe('lerArquivo', () => {
  it('do Rate Your Music: nota de 1 a 10 em estrelas, resenha e desejo', () => {
    const lido = lerArquivo(
      rym(
        '"1","Chico","Buarque","","","Constru&ccedil;&atilde;o","1971","9","o","","LP","Um ""clássico""."',
        '"2","","\\u{30cf}\\u{30c1}","","Hachi","Bremen","2015","0","w","","",""',
        '"3","","Fennesz","","","Venice","2004","0","o","","",""',
      ),
    )
    expect(lido).toEqual({
      origem: 'rym',
      ignorados: 1,
      discos: [
        {
          titulo: 'Construção',
          artistas: ['Chico Buarque'],
          ano: 1971,
          nota: 4.5,
          resenha: 'Um "clássico".',
        },
        {
          titulo: 'Bremen',
          artistas: ['ハチ', 'Hachi'],
          ano: 2015,
          desejo: true,
        },
      ],
    })
  })

  const faixas = (
    artista: string,
    album: string,
    quantas: number,
    prefixo = 'Faixa',
  ) =>
    Array.from(
      { length: quantas },
      (_, i) =>
        `1700000000,"9 Jun 2023, 17:16","${artista}",,"${album}",,"${prefixo} ${i}",`,
    )

  it('do Last.fm: junta as edições e deixa de fora quem tem poucas faixas', () => {
    const lido = lerArquivo(
      [
        'uts,utc_time,artist,artist_mbid,album,album_mbid,track,track_mbid',
        ...faixas('Weezer', 'Pinkerton', 5),
        ...faixas('Radiohead', 'In Rainbows', 4),
        ...faixas('Radiohead', 'In Rainbows (Deluxe Edition)', 4, 'Extra'),
        ...faixas('Radiohead', 'Kid A', 4),
      ].join('\n'),
    )
    expect(lido.ignorados).toBe(1)
    expect(lido.discos).toEqual([
      {
        titulo: 'In Rainbows',
        artistas: ['Radiohead'],
        ano: null,
        reproducoes: 8,
      },
      {
        titulo: 'Pinkerton',
        artistas: ['Weezer'],
        ano: null,
        reproducoes: 5,
      },
    ])
  })

  it('do lastfm-to-csv, sem os nomes das colunas', () => {
    const lido = lerArquivo(
      [
        'Radiohead,Kid A,Idioteque,',
        ...Array.from(
          { length: 5 },
          (_, i) => `Radiohead,Kid A,Faixa ${i},09 Jun 2023 17:16`,
        ),
      ].join('\n'),
    )
    expect(lido.discos).toEqual([
      expect.objectContaining({ titulo: 'Kid A', reproducoes: 6 }),
    ])
  })

  it.each([
    ['', /vazio/],
    ['nome,idade\nAna,3', /não é do Rate Your Music nem do Last\.fm/],
    [rym('"3","","Fennesz","","","Venice","2004","0","o","","",""'), /nenhum/],
    [`${CABECALHO_RYM}\n"1","","Fen`, /cortado/],
  ])('recusa com um motivo: %j', (texto, motivo) => {
    expect(() => lerArquivo(texto)).toThrow(ArquivoRecusado)
    expect(() => lerArquivo(texto)).toThrow(motivo)
  })
})

it('desfazerEscapes resolve o que conhece e deixa o resto', () => {
  expect(desfazerEscapes('R&oacute;s &amp; &Oslash; &#39;x&#x27; &foo;')).toBe(
    "Rós & Ø 'x' &foo;",
  )
})

it('tituloSemEdicao tira só a edição', () => {
  expect(tituloSemEdicao('Blue (Deluxe Edition) [2021 Remaster]')).toBe('Blue')
  expect(tituloSemEdicao('Rumours - Super Deluxe')).toBe('Rumours')
  expect(tituloSemEdicao('(What’s the Story) Morning Glory?')).toBe(
    '(What’s the Story) Morning Glory?',
  )
  expect(tituloSemEdicao('Racional (Vol. 1)')).toBe('Racional (Vol. 1)')
})

it('textoDoArquivo lê UTF-8 e o texto do Windows', () => {
  expect(textoDoArquivo(new TextEncoder().encode('Construção').buffer)).toBe(
    'Construção',
  )
  expect(textoDoArquivo(new Uint8Array([0x43, 0xe3, 0x6f]).buffer)).toBe('Cão')
})

describe('escolher, com a resposta gravada do MusicBrainz', () => {
  const candidatos = (bruta['release-groups'] as AlbumDaBuscaMB[])
    .map(candidatoDaBusca)
    .filter((c): c is Candidato => c !== null)
  const achar = (
    titulo: string,
    artista: string,
    ano: number | null,
  ): ReturnType<typeof escolher> =>
    escolher({ titulo, artistas: [artista], ano } as DiscoDoArquivo, candidatos)

  it('o ano separa os discos de mesmo nome', () => {
    expect(achar('Weezer', 'Weezer', 1994)).toMatchObject({
      certo: true,
      retrato: { data: '1994-05-10' },
    })
    expect(achar('Weezer', 'Weezer', 2001)).toMatchObject({
      certo: true,
      retrato: { ano: 2001 },
    })
  })

  it('dois no mesmo ano, ou sem o ano, ficam para a pessoa conferir', () => {
    expect(achar('Weezer [Teal Album]', 'Weezer', 2019)?.certo).toBe(false)
    expect(achar('Weezer', 'Weezer', null)?.certo).toBe(false)
  })

  it('o disco original ganha da coletânea de mesmo nome', () => {
    expect(achar('Construção', 'Chico Buarque', null)).toMatchObject({
      certo: true,
      retrato: { ano: 1971, artista: 'Chico Buarque' },
    })
  })

  it('o álbum ganha do single, e "&" vale por "and"', () => {
    expect(achar('Purple Rain', 'Prince & The Revolution', 1984)?.certo).toBe(
      true,
    )
  })

  it('entre o single do ano exato e o álbum do ano seguinte, a pessoa confere', () => {
    const ordem = (n: number, ano: number): Candidato => ({
      ordem: n,
      artistas: ['Banda'],
      retrato: {
        albumId: `${ano}`,
        titulo: 'Nome',
        artista: 'Banda',
        artistaId: 'b',
        ano,
        data: `${ano}`,
      },
    })
    expect(
      escolher({ titulo: 'Nome', artistas: ['Banda'], ano: 1996 }, [
        ordem(3, 1996),
        ordem(0, 1997),
      ]),
    ).toMatchObject({ certo: false, retrato: { ano: 1997 } })
  })

  it('ano distante pede conferência; outro artista não vale', () => {
    expect(achar('OK Computer', 'Radiohead', 2009)?.certo).toBe(false)
    expect(achar('OK Computer', 'Muse', 1997)).toBeNull()
  })
})

it('acharNoIndice não decide sozinho um disco com o nome da banda', () => {
  const album = (nome: string, artista: string, ano: number) =>
    ({
      mbid: nome,
      nome,
      nomeSemAcentos: normalizar(nome),
      artista,
      artistaMbid: 'a',
      ano,
      posicao: 1,
    }) satisfies AlbumDoIndice
  const indice = porTitulo([
    album('Weezer', 'Weezer', 1994),
    album('Pinkerton', 'Weezer', 1996),
  ])
  const disco = (titulo: string, ano: number | null) => ({
    titulo,
    artistas: ['Weezer'],
    ano,
  })
  expect(acharNoIndice(disco('Pinkerton', null), indice)?.certo).toBe(true)
  expect(acharNoIndice(disco('Weezer', null), indice)).toBeNull()
  expect(acharNoIndice(disco('Weezer', 1994), indice)?.certo).toBe(true)
  // O de um ano depois pode ser outro disco, que o índice não tem.
  expect(acharNoIndice(disco('Weezer', 1995), indice)).toBeNull()
})
