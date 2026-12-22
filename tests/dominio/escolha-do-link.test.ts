import { describe, expect, it } from 'vitest'
import okComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import blonde from '../fixtures/musicbrainz/edicoes-blonde.json'
import surferRosa from '../fixtures/musicbrainz/edicoes-surfer-rosa.json'
import koiNoYokan from '../fixtures/musicbrainz/edicoes-koi-no-yokan.json'
import { edicoesDoAlbum } from '../../src/dominio/edicoes'
import { escolherLinkDoBotao } from '../../src/dominio/spotify'
import type { EdicaoMB } from '../../src/api/musicbrainz'

const COLADO = 'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC'
const SO_ALBUM = /^https:\/\/open\.spotify\.com\/album\/[A-Za-z0-9]{22}$/

/** As edições do álbum e a escolha do botão com a edição `id` exibida. */
function botao(
  edicoes: unknown[],
  dataDoAlbum: string,
  id: 'original' | string,
  colado?: string,
) {
  const album = edicoesDoAlbum(edicoes as EdicaoMB[], dataDoAlbum)
  const exibida =
    id === 'original'
      ? album.original
      : album.seletor.find((e) => e.edicao.id === id)
  if (!exibida) throw new Error(`edição ${id} não está no seletor`)
  const escolha = escolherLinkDoBotao({ ...album, exibida, colado })
  if (escolha) expect(escolha.url).toMatch(SO_ALBUM)
  return escolha
}

describe('escolherLinkDoBotao (história 34)', () => {
  it('1º: o link colado para a edição exibida', () => {
    const escolha = botao(blonde.releases, '2016-08-20', 'original', COLADO)
    expect(escolha).toMatchObject({ url: COLADO, origem: 'colado' })
    expect(escolha?.edicao.edicao.id).toBe(
      '8294645a-f996-44b6-9060-7f189b9f59f3',
    )
  })

  it('link colado inválido não conta', () => {
    const escolha = botao(
      blonde.releases,
      '2016-08-20',
      'original',
      'https://open.spotify.com/search/blonde',
    )
    expect(escolha?.origem).toBe('edicao')
  })

  it('2º: o link do MusicBrainz da edição exibida', () => {
    expect(botao(blonde.releases, '2016-08-20', 'original')).toMatchObject({
      url: 'https://open.spotify.com/album/3mH6qwIy9crq0I9YQbOuDf',
      origem: 'edicao',
    })
    const oknotok = botao(
      okComputer.releases,
      '1997-05-21',
      'd7881c68-914a-4da3-8a7d-be89f0201307',
    )
    expect(oknotok).toMatchObject({
      url: 'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ',
      origem: 'edicao',
    })
  })

  it('3º: original sem link usa a do mesmo disco, sem pedir aviso (história 36)', () => {
    const escolha = botao(okComputer.releases, '1997-05-21', 'original')
    expect(escolha).toMatchObject({
      url: 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
      origem: 'mesmo-disco',
    })
    expect(escolha?.edicao.edicao.id).toBe(
      '30702389-5c67-4438-9ea0-2351c8de0f1d',
    )
    expect(escolha?.edicao.edicao.date).toBe('2016-04-01')
  })

  it('3º: só com link de remaster, diz que é outra edição e qual é (história 36)', () => {
    const escolha = botao(surferRosa.releases, '1988-03-21', 'original')
    expect(escolha?.origem).toBe('outra-edicao')
    expect(escolha?.edicao.marca).toBe('Remaster')
    expect(escolha?.edicao.edicao.date).toBe('2007-05-29')
  })

  it('edição exibida que não é a original e não tem link: nenhum link', () => {
    // O MiniDisc do OK Computer, sem link.
    expect(
      botao(
        okComputer.releases,
        '1997-05-21',
        'a64e09a7-2f26-4d7a-8505-f2561ad3299b',
      ),
    ).toBeNull()
  })

  it('álbum sem nenhum link: nenhum link, nunca uma busca', () => {
    expect(botao(koiNoYokan.releases, '2012-11-12', 'original')).toBeNull()
  })
})
