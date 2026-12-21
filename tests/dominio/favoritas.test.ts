import { describe, expect, it } from 'vitest'
import original from '../fixtures/musicbrainz/faixas-ok-computer.json'
import digital from '../fixtures/musicbrainz/faixas-ok-computer-digital-2016.json'
import oknotok from '../fixtures/musicbrainz/faixas-ok-computer-oknotok.json'
import type { EdicaoComFaixasMB } from '../../src/api/musicbrainz'
import { faixasDaEdicao, type Faixa } from '../../src/dominio/faixas'
import {
  favoritasNaEdicao,
  mesmaFaixa,
  tituloSemRemaster,
} from '../../src/dominio/favoritas'

const faixasDe = (edicao: unknown) =>
  faixasDaEdicao(edicao as EdicaoComFaixasMB).flatMap((d) => d.faixas)

const faixa = (gravacaoId: string, titulo: string): Faixa => ({
  faixaId: `faixa-${gravacaoId}`,
  gravacaoId,
  numero: '1',
  posicao: 1,
  titulo,
  duracao: null,
})

const ALBUM = 'ok-computer'
const guardada = (gravacaoId: string, titulo: string, albumId = ALBUM) => ({
  albumId,
  gravacaoId,
  retrato: { titulo },
})

/** As faixas da edição que aparecem com ♥, pelo título. */
const comCoracao = (
  faixas: Faixa[],
  favoritas: ReturnType<typeof guardada>[],
) => {
  const achadas = favoritasNaEdicao(ALBUM, faixas, favoritas)
  return faixas.filter((f) => achadas.has(f.faixaId)).map((f) => f.titulo)
}

describe('favoritasNaEdicao (história 39)', () => {
  it('OK Computer: o ♥ dado na edição de 1997 aparece na digital e na OKNOTOK', () => {
    // Let Down, na edição de 1997; o título guardado não ajuda de propósito.
    const letDown = faixasDe(original)[4]
    expect(letDown.titulo).toBe('Let Down')
    const favoritas = [guardada(letDown.gravacaoId, 'outro título')]
    for (const edicao of [original, digital, oknotok])
      expect(comCoracao(faixasDe(edicao), favoritas)).toEqual(['Let Down'])
  })

  it('OK Computer: o ♥ numa faixa bônus da OKNOTOK não aparece na edição de 1997', () => {
    const favoritas = [guardada('d48778df-68a1-43ed-a4e0-b82f09bccf86', 'Lift')]
    expect(comCoracao(faixasDe(oknotok), favoritas)).toEqual(['Lift'])
    expect(comCoracao(faixasDe(original), favoritas)).toEqual([])
  })

  it('sem a gravação na edição, casa pelo título, sem o sufixo de remaster', () => {
    expect(
      comCoracao(
        [
          faixa('nova', 'Águas de Março (2011 Remaster)'),
          faixa('b', 'Corcovado'),
        ],
        [guardada('antiga', 'Aguas de março')],
      ),
    ).toEqual(['Águas de Março (2011 Remaster)'])
  })

  it('com a gravação na edição, o título igual de outra faixa não ganha ♥', () => {
    const achadas = favoritasNaEdicao(
      ALBUM,
      [faixa('a', 'Introdução'), faixa('b', 'Introdução')],
      [guardada('b', 'Introdução')],
    )
    expect([...achadas.keys()]).toEqual(['faixa-b'])
  })

  it('a mesma gravação duas vezes na edição ganha o ♥ nas duas', () => {
    const [a, b] = [faixa('a', 'Airbag'), faixa('a', 'Airbag')]
    b.faixaId = 'faixa-repetida'
    const achadas = favoritasNaEdicao(ALBUM, [a, b], [guardada('a', 'Airbag')])
    expect([...achadas.keys()]).toEqual(['faixa-a', 'faixa-repetida'])
  })

  it('pelo título, só a primeira faixa com aquele nome ganha ♥', () => {
    const achadas = favoritasNaEdicao(
      ALBUM,
      [faixa('a', 'Come Together'), faixa('b', 'Come Together')],
      [guardada('antiga', 'Come Together')],
    )
    expect([...achadas.keys()]).toEqual(['faixa-a'])
  })

  it('o ♥ de outro disco vale pela gravação, e nunca só pelo título', () => {
    const deOutro = [guardada('mesma', 'Creep', 'coletanea')]
    expect(comCoracao([faixa('mesma', 'Creep')], deOutro)).toEqual(['Creep'])
    expect(comCoracao([faixa('regravada', 'Creep')], deOutro)).toEqual([])
  })

  it('uma versão ao vivo ou demo não é a mesma faixa', () => {
    expect(
      comCoracao(
        [faixa('a', 'Airbag (live)'), faixa('b', 'Airbag (demo)')],
        [guardada('antiga', 'Airbag')],
      ),
    ).toEqual([])
  })

  it('dois ♥ que caem na mesma faixa vêm juntos, para tirar os dois de uma vez', () => {
    const favoritas = [
      guardada('antiga', 'Airbag'),
      guardada('nova', 'Airbag - Remastered'),
    ]
    const achadas = favoritasNaEdicao(
      ALBUM,
      [faixa('nova', 'Airbag')],
      favoritas,
    )
    expect(achadas.get('faixa-nova')).toEqual(favoritas)
  })

  it('um título só de símbolos não casa com outro', () => {
    expect(
      comCoracao([faixa('a', '!!!')], [guardada('antiga', '???')]),
    ).toEqual([])
    expect(
      comCoracao([faixa('a', '???')], [guardada('antiga', '???')]),
    ).toEqual(['???'])
  })
})

describe('mesmaFaixa (decisão 0025)', () => {
  const daEdicao = (
    edicaoId: string,
    ...faixa: Parameters<typeof guardada>
  ) => ({ ...guardada(...faixa), edicaoId })

  it('a mesma gravação é a mesma faixa, até em outro disco', () => {
    expect(
      mesmaFaixa(
        daEdicao('1997', 'a', 'Creep'),
        daEdicao('2008', 'a', 'Creep (2008)', 'coletanea'),
      ),
    ).toBe(true)
  })

  it('em outra edição do álbum, vale o título sem o sufixo de remaster', () => {
    const antiga = daEdicao('1969', 'a', 'Come Together')
    const remaster = 'Come Together - Remastered 2009'
    expect(mesmaFaixa(antiga, daEdicao('2009', 'b', remaster))).toBe(true)
    expect(mesmaFaixa(antiga, daEdicao('2009', 'b', 'Something'))).toBe(false)
    expect(
      mesmaFaixa(antiga, daEdicao('2000', 'b', 'Come Together', 'coletanea')),
    ).toBe(false)
  })

  it('duas faixas de mesmo título na mesma edição são duas faixas', () => {
    expect(
      mesmaFaixa(
        daEdicao('1997', 'a', 'Introdução'),
        daEdicao('1997', 'b', 'Introdução'),
      ),
    ).toBe(false)
  })
})

describe('tituloSemRemaster', () => {
  it('tira o sufixo de remaster, com ou sem ano', () => {
    for (const titulo of [
      'Airbag - Remastered 2011',
      'Airbag - 2011 Remaster',
      'Airbag – Remastered',
      'Airbag (Remaster)',
      'Airbag (2011 Remastered Version)',
      'Airbag (Remastered 2011)',
      'Airbag [2011 Digital Remaster]',
      'Airbag (remasterizado em 2011)',
    ])
      expect(tituloSemRemaster(titulo)).toBe('Airbag')
  })

  it('deixa o resto do título como está', () => {
    for (const titulo of [
      'Exit Music (for a Film)',
      'Polyethylene (Parts 1 & 2)',
      'Airbag (live)',
      'Remaster',
      'Master of Puppets',
    ])
      expect(tituloSemRemaster(titulo)).toBe(titulo)
  })
})
