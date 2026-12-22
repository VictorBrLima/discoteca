import { describe, expect, it } from 'vitest'
import okComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import koiNoYokan from '../fixtures/musicbrainz/edicoes-koi-no-yokan.json'
import { linkDaEdicao, normalizarLinkSpotify } from '../../src/dominio/spotify'
import type { EdicaoMB } from '../../src/api/musicbrainz'

const ID = '6dVIqQ8qmQ5GBnJ9shOYGE'
const CANONICO = `https://open.spotify.com/album/${ID}`

describe('normalizarLinkSpotify (história 34)', () => {
  it('aceita o link do álbum e devolve sempre o formato canônico', () => {
    expect(normalizarLinkSpotify(CANONICO)).toBe(CANONICO)
    expect(normalizarLinkSpotify(`open.spotify.com/album/${ID}`)).toBe(CANONICO)
    expect(normalizarLinkSpotify(`  ${CANONICO}  `)).toBe(CANONICO)
  })

  it('aceita o link com intl-xx', () => {
    expect(
      normalizarLinkSpotify(`https://open.spotify.com/intl-pt/album/${ID}`),
    ).toBe(CANONICO)
  })

  it('aceita o formato spotify:album:', () => {
    expect(normalizarLinkSpotify(`spotify:album:${ID}`)).toBe(CANONICO)
  })

  it('ignora parâmetros como ?si=', () => {
    expect(normalizarLinkSpotify(`${CANONICO}?si=abc123XYZ`)).toBe(CANONICO)
  })

  it('recusa link que não é de álbum ou que não é do Spotify', () => {
    expect(
      normalizarLinkSpotify(`https://open.spotify.com/track/${ID}`),
    ).toBeNull()
    expect(
      normalizarLinkSpotify('https://open.spotify.com/search/ok%20computer'),
    ).toBeNull()
    expect(
      normalizarLinkSpotify(`https://exemplo.com/open.spotify.com/album/${ID}`),
    ).toBeNull()
    expect(normalizarLinkSpotify('')).toBeNull()
    expect(normalizarLinkSpotify(undefined)).toBeNull()
  })

  it('recusa ID com tamanho errado', () => {
    expect(
      normalizarLinkSpotify(`https://open.spotify.com/album/${ID}X`),
    ).toBeNull()
    expect(
      normalizarLinkSpotify(
        `https://open.spotify.com/album/${ID.slice(0, 21)}`,
      ),
    ).toBeNull()
  })
})

describe('linkDaEdicao', () => {
  const edicoes = okComputer.releases as EdicaoMB[]
  const porId = (id: string) => edicoes.find((e) => e.id === id)!

  it('devolve o link do Spotify entre as relações da edição', () => {
    expect(linkDaEdicao(porId('d7881c68-914a-4da3-8a7d-be89f0201307'))).toBe(
      'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ',
    )
  })

  it('com mais de um link, fica com o primeiro', () => {
    expect(linkDaEdicao(porId('30702389-5c67-4438-9ea0-2351c8de0f1d'))).toBe(
      CANONICO,
    )
  })

  it('sem link do Spotify, devolve null', () => {
    for (const edicao of koiNoYokan.releases as EdicaoMB[])
      expect(linkDaEdicao(edicao)).toBeNull()
    expect(linkDaEdicao({})).toBeNull()
  })
})

describe('linkDaEdicao: links encerrados', () => {
  it('OK Computer (2016): vale o link ativo, em qualquer ordem da resposta', () => {
    const edicao = okComputer.releases.find((e) => e.id.startsWith('30702389'))
    const relations = edicao?.relations ?? []
    const ativo = 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE'
    expect(linkDaEdicao({ relations })).toBe(ativo)
    expect(linkDaEdicao({ relations: [...relations].reverse() })).toBe(ativo)
  })

  it('só com link encerrado, a edição não tem link', () => {
    expect(
      linkDaEdicao({
        relations: [
          {
            type: 'free streaming',
            ended: true,
            url: {
              resource: 'https://open.spotify.com/album/7dxKtc08dYeRVHt3p9CZJn',
            },
          },
        ],
      }),
    ).toBeNull()
  })
})
