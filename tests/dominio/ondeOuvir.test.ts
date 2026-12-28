import { describe, expect, it } from 'vitest'
import { edicaoExibida, edicoesDoAlbum } from '../../src/dominio/edicoes'
import {
  codigosDeBarras,
  juntarLugares,
  ondeOuvir,
  separarLugares,
} from '../../src/dominio/ondeOuvir'
import type { EdicaoMB } from '../../src/api/musicbrainz'
import okComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'

const lugares = (edicoes: EdicaoMB[], data: string, id?: string) => {
  const album = edicoesDoAlbum(edicoes, data, id)
  const exibida = edicaoExibida(album, id)!
  return ondeOuvir({
    edicoes: album.emOrdem,
    exibidas: exibida.equivalentes,
    exibeAOriginal: exibida === album.original,
  })
}

const edicao = (
  id: string,
  date: string,
  links: Array<[string, string]>,
  title = 'Disco',
): EdicaoMB => ({
  id,
  title,
  date,
  status: 'Official',
  media: [{ format: `F${id}`, 'track-count': 10 }],
  relations: links.map(([type, resource]) => ({ type, url: { resource } })),
})

/** Os endereços que sobram de cada link numa edição só. */
const limpos = (...links: Array<[string, string]>) =>
  lugares([edicao('1', '1990', links)], '1990').map((l) => l.url)

describe('ondeOuvir (decisão 0064)', () => {
  it('OK Computer: um link por serviço, em ordem alfabética, sem o Spotify', () => {
    const lista = lugares(okComputer.releases as EdicaoMB[], '1997-05-21')
    const nomes = lista.map((l) => l.servico)
    expect(nomes).toEqual([...nomes].sort())
    expect(nomes).toContain('Deezer')
    expect(nomes).toContain('Apple Music')
    expect(nomes).not.toContain('Spotify')
    expect(new Set(nomes).size).toBe(nomes.length)
  })

  it('limpa o endereço de cada serviço', () => {
    expect(
      limpos(
        ['streaming', 'https://music.amazon.com/albums/B01DPRPZV8?ref=x'],
        ['streaming', 'https://music.apple.com/us/album/ok/1097861387?uo=4'],
        ['purchase for download', 'https://radiohead.bandcamp.com/album/ok-c'],
        ['free streaming', 'https://www.deezer.com/en/album/14879699'],
        ['streaming', 'https://www.qobuz.com/gb-en/album/ok/0634904078164'],
        ['streaming', 'https://listen.tidal.com/album/58990510'],
        [
          'free streaming',
          'https://www.youtube.com/playlist?list=OLAK5uy_nEGbRK3',
        ],
      ),
    ).toEqual([
      'https://music.amazon.com/albums/B01DPRPZV8',
      'https://geo.music.apple.com/album/1097861387',
      'https://radiohead.bandcamp.com/album/ok-c',
      'https://www.deezer.com/album/14879699',
      'https://open.qobuz.com/album/0634904078164',
      'https://tidal.com/album/58990510',
      'https://music.youtube.com/playlist?list=OLAK5uy_nEGbRK3',
    ])
  })

  it('deixa de fora a loja, a faixa, a playlist de alguém e o site parecido', () => {
    expect(
      limpos(
        ['purchase for download', 'https://music.apple.com/us/album/1/2'],
        ['streaming', 'https://www.deezer.com/track/1'],
        ['free streaming', 'https://www.youtube.com/playlist?list=PL123'],
        ['free streaming', 'https://www.youtube.com/watch?v=abc'],
        ['streaming', 'https://deezer.com.exemplo.com/album/1'],
        ['streaming', 'javascript:alert(1)'],
        ['free streaming', 'https://open.spotify.com/album/1'],
      ),
    ).toEqual([])
  })

  it('na original, o mesmo disco vem antes da reedição, que leva aviso', () => {
    const edicoes = [
      edicao('1', '1990-01-01', []),
      edicao(
        '2',
        '2005',
        [
          ['streaming', 'https://www.deezer.com/album/2'],
          ['streaming', 'https://tidal.com/album/2'],
        ],
        'Disco (deluxe)',
      ),
      edicao('3', '2010', [['streaming', 'https://www.deezer.com/album/3']]),
    ]
    const lista = lugares(edicoes, '1990-01-01')
    expect(lista[0]).toEqual({
      servico: 'Deezer',
      url: 'https://www.deezer.com/album/3',
    })
    expect(lista[1].url).toBe('https://tidal.com/album/2')
    expect(lista[1].outraEdicao?.marca).toBe('Edição especial')
    // Na edição especial, só os links dela, sem aviso.
    expect(lugares(edicoes, '1990-01-01', '2')).toEqual([
      { servico: 'Deezer', url: 'https://www.deezer.com/album/2' },
      { servico: 'Tidal', url: 'https://tidal.com/album/2' },
    ])
  })

  it('um link encerrado não entra', () => {
    const encerrada = edicao('1', '1990', [
      ['streaming', 'https://tidal.com/album/2'],
    ])
    encerrada.relations![0].ended = true
    expect(lugares([encerrada], '1990')).toEqual([])
  })
})

describe('Escutar (decisão 0083)', () => {
  const comCodigo = (
    id: string,
    date: string,
    barcode: string,
    title?: string,
  ) => ({
    ...edicao(id, date, [], title),
    media: [{ format: 'CD', 'track-count': 10 }],
    barcode,
  })
  const codigos = (edicoes: EdicaoMB[], id?: string) => {
    const album = edicoesDoAlbum(edicoes, '1990', id)
    const exibida = edicaoExibida(album, id)!
    return codigosDeBarras({
      edicoes: album.emOrdem,
      exibidas: exibida.equivalentes,
      exibeAOriginal: exibida === album.original,
    })
  }
  const edicoes = [
    comCodigo('1', '1990', '111111111111'),
    {
      ...comCodigo('2', '2016', '222222222222'),
      media: [{ format: 'Digital Media', 'track-count': 10 }],
    },
    comCodigo('3', '2010', '333333333333', 'Disco (Deluxe Edition)'),
    comCodigo('4', '1990', '000000000000'),
  ]

  it('os códigos são os do mesmo disco, nunca os de outra edição', () => {
    expect(codigos(edicoes)).toEqual(['111111111111', '222222222222'])
    expect(codigos(edicoes, '3')).toEqual(['333333333333'])
  })

  it('o Spotify vem primeiro, e o da Apple só entra se faltava', () => {
    const lugar = (servico: string) => ({ servico, url: servico })
    const nomes = (lista: Array<{ servico: string }>) =>
      lista.map((l) => l.servico)
    const deezer = [lugar('Deezer'), lugar('Tidal')]
    expect(nomes(juntarLugares(lugar('Spotify'), deezer, 'x'))).toEqual([
      'Spotify',
      'Apple Music',
      'Deezer',
      'Tidal',
    ])
    expect(juntarLugares(null, [lugar('Apple Music')], 'x')).toEqual([
      lugar('Apple Music'),
    ])
    expect(nomes(separarLugares(deezer).principais)).toEqual(['Deezer'])
    expect(nomes(separarLugares([lugar('Tidal')]).principais)).toEqual([
      'Tidal',
    ])
  })
})
