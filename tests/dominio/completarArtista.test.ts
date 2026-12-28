import { expect, it } from 'vitest'
import type { ArtistaMB } from '../../src/api/musicbrainz'
import {
  dadosDoArtista,
  dataDigitada,
  faltasDoArtista,
  faltasEmFrase,
  fichaCompleta,
  pedeConvite,
} from '../../src/dominio/completarArtista'

const vazio: ArtistaMB = { id: 'a', name: 'Alberto', type: 'Person' }
const lido = {
  artista: vazio,
  daComunidade: {},
  temFoto: false,
  temBiografia: false,
  discosSemData: 2,
}

it('diz tudo o que falta; o que foi aceito deixa de faltar', () => {
  expect(faltasDoArtista(lido)).toEqual([
    'foto',
    'biografia',
    'inicio',
    'origem',
    'genero',
    'discos',
  ])
  expect(
    faltasDoArtista({
      ...lido,
      temFoto: true,
      discosSemData: 0,
      daComunidade: { bio: { texto: 'x' }, genero: 'MPB', inicio: '1980' },
    }),
  ).toEqual(['origem'])
})

it('sem saber da biografia, ela não é falta', () => {
  expect(faltasDoArtista({ ...lido, temBiografia: undefined })).not.toContain(
    'biografia',
  )
})

it('só uma data ou uma origem a menos não pede o convite', () => {
  expect(pedeConvite(['inicio', 'origem', 'genero'])).toBe(false)
  expect(pedeConvite(['inicio', 'foto'])).toBe(true)
})

it('a banda se forma, a pessoa nasce', () => {
  expect(faltasEmFrase(['foto', 'inicio'], 'Group')).toBe(
    'a foto e a data de formação',
  )
  expect(faltasEmFrase(['inicio'], 'Person')).toBe('a data de nascimento')
})

it('o dado da fonte vence o da comunidade', () => {
  const ficha = fichaCompleta(
    { ...vazio, area: { name: 'Brasil' }, 'life-span': { begin: '1981' } },
    dadosDoArtista([
      {
        id: '1',
        albumId: 'a',
        campo: 'artista_origem',
        valor: { nome: 'Rio' },
      },
      {
        id: '2',
        albumId: 'a',
        campo: 'artista_inicio',
        valor: { data: '1980' },
      },
      {
        id: '3',
        albumId: 'a',
        campo: 'artista_genero',
        valor: { nome: 'MPB' },
      },
    ]),
  )
  expect(ficha).toMatchObject({
    origem: 'Brasil',
    inicio: '1981',
    generos: ['MPB'],
  })
})

it.each([
  ['10/5/2014', '2014-05-10'],
  [' 05/2014 ', '2014-05'],
  ['2014', '2014'],
  ['31/02/2014', null],
  ['13/2014', null],
  ['11/05/2014', '2014-05-11'],
  ['01/01/2030', null],
  ['2030', null],
  ['maio de 2014', null],
  ['0999', null],
])('a data digitada %s vira %s', (texto, esperado) => {
  expect(dataDigitada(texto, '2026-12-28')).toBe(esperado)
})
