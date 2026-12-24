import { describe, expect, it } from 'vitest'
import {
  assinaturaDaPlaylist,
  casarFaixa,
  emLotes,
  idDoAlbum,
  lerPosicao,
  mesmoTitulo,
  normalizarTitulo,
  semRepetir,
  type FaixaDoSpotify,
} from '../../src/dominio/spotifyFaixas'

const faixa = (
  disco: number,
  numero: number,
  nome: string,
): FaixaDoSpotify => ({
  uri: `spotify:track:${String(disco)}${String(numero).padStart(21, '0')}`,
  nome,
  disco,
  numero,
})

const DISCO = [
  faixa(1, 1, 'Airbag'),
  faixa(1, 2, 'Paranoid Android'),
  faixa(1, 3, 'Subterranean Homesick Alien - Remastered'),
  faixa(2, 1, 'Lift'),
]

describe('normalizarTitulo e mesmoTitulo', () => {
  it('ignora acento, caixa, pontuação, parênteses e o sufixo depois de " - "', () => {
    expect(normalizarTitulo('Águas de Março (Ao Vivo)')).toBe('aguas de marco')
    expect(normalizarTitulo('Airbag - Remastered 2009')).toBe('airbag')
    expect(normalizarTitulo('Rock & Roll')).toBe('rock and roll')
  })

  it('aceita um sufixo a mais, mas não outra faixa', () => {
    expect(mesmoTitulo('Lift', 'Lift [2017 version]')).toBe(true)
    expect(mesmoTitulo('Let Down', 'Let It Be')).toBe(false)
    expect(mesmoTitulo('', 'Airbag')).toBe(false)
  })
})

describe('lerPosicao', () => {
  it('lê "disco.faixa" e só a faixa, no disco 1', () => {
    expect(lerPosicao('2.5')).toEqual({ disco: 2, numero: 5 })
    expect(lerPosicao('7')).toEqual({ disco: 1, numero: 7 })
    expect(lerPosicao('A1')).toBeNull()
    expect(lerPosicao('1.2.3')).toBeNull()
  })
})

describe('casarFaixa', () => {
  it('na mesma edição, vale a posição conferida pelo título', () => {
    expect(
      casarFaixa(
        DISCO,
        { posicao: '1.3', titulo: 'Subterranean Homesick Alien' },
        true,
      ),
    ).toBe(DISCO[2].uri)
    expect(casarFaixa(DISCO, { posicao: '2.1', titulo: 'Lift' }, true)).toBe(
      DISCO[3].uri,
    )
  })

  it('se a posição traz outra faixa, procura pelo título', () => {
    expect(
      casarFaixa(DISCO, { posicao: '1.1', titulo: 'Paranoid Android' }, true),
    ).toBe(DISCO[1].uri)
  })

  it('noutra edição, só pelo título; sem título igual, nada', () => {
    expect(casarFaixa(DISCO, { posicao: '9.9', titulo: 'Airbag' }, false)).toBe(
      DISCO[0].uri,
    )
    expect(
      casarFaixa(DISCO, { posicao: '1.1', titulo: 'Karma Police' }, false),
    ).toBeNull()
  })
})

describe('os auxiliares das playlists', () => {
  it('tira o id do álbum de um link normalizado', () => {
    expect(
      idDoAlbum('https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE'),
    ).toBe('6dVIqQ8qmQ5GBnJ9shOYGE')
    expect(idDoAlbum('https://exemplo.com')).toBeNull()
  })

  it('a assinatura muda com o nome e com as faixas', () => {
    const a = assinaturaDaPlaylist('Lista', ['x', 'y'])
    expect(assinaturaDaPlaylist('Lista', ['x', 'y'])).toBe(a)
    expect(assinaturaDaPlaylist('Outra', ['x', 'y'])).not.toBe(a)
    expect(assinaturaDaPlaylist('Lista', ['y', 'x'])).not.toBe(a)
  })

  it('tira repetidas e vazias, e corta em lotes', () => {
    expect(semRepetir(['a', null, 'b', 'a'])).toEqual(['a', 'b'])
    expect(emLotes([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })
})
