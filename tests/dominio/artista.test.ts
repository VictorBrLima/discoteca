import { describe, expect, it } from 'vitest'
import {
  fichaDoArtista,
  linksDoArtista,
  wikidataDoArtista,
  type ArtistaComFichaMB,
  type RelacaoDoArtistaMB,
} from '../../src/dominio/artista'
import beyonceGravada from '../fixtures/musicbrainz/artista-beyonce.json'
import radioheadGravado from '../fixtures/musicbrainz/artista-radiohead.json'

const radiohead = radioheadGravado as ArtistaComFichaMB
const beyonce = beyonceGravada as ArtistaComFichaMB

function integrante(
  nome: string,
  { begin = null, end = null, ended = false } = {} as {
    begin?: string | null
    end?: string | null
    ended?: boolean
  },
): RelacaoDoArtistaMB {
  return {
    type: 'member of band',
    direction: 'backward',
    'target-type': 'artist',
    artist: { id: `id-${nome}`, name: nome },
    begin,
    end,
    ended,
  }
}

function link(type: string, resource: string, ended = false) {
  return { type, 'target-type': 'url', url: { resource }, ended }
}

describe('fichaDoArtista', () => {
  it('Radiohead: origem, início, gêneros mais votados e os cinco integrantes uma vez cada', () => {
    const ficha = fichaDoArtista(radiohead)

    expect(ficha.origem).toBe('Abingdon-on-Thames')
    expect(ficha.inicio).toBe('1991')
    expect(ficha.fim).toBeNull()
    expect(ficha.generos).toEqual([
      'alternative rock',
      'art rock',
      'rock',
      'electronic',
      'experimental rock',
      'indie rock',
    ])
    expect(ficha.integrantesAtuais.map((i) => i.nome)).toEqual([
      'Colin Greenwood',
      'Ed O’Brien',
      'Jonny Greenwood',
      'Philip Selway',
      'Thom Yorke',
    ])
    expect(ficha.integrantesAntigos).toEqual([])
    expect(ficha.grupos).toEqual([])
  })

  it('Beyoncé (pessoa): nascimento, cidade natal e os grupos de que fez parte', () => {
    const ficha = fichaDoArtista(beyonce)

    expect(ficha.inicio).toBe('1981-09-04')
    expect(ficha.origem).toBe('Houston')
    expect(ficha.grupos.map((g) => g.nome)).toContain('Destiny’s Child')
    expect(ficha.integrantesAtuais).toEqual([])
  })

  it('separa atuais e antigos; quem saiu e voltou é atual; anos de entrada e saída', () => {
    const ficha = fichaDoArtista({
      relations: [
        integrante('Ana', { begin: '1990', end: '1995-06', ended: true }),
        integrante('Bia', { begin: '1990' }),
        integrante('Caio', { begin: '1988', end: '1992', ended: true }),
        integrante('Caio', { begin: '2001' }),
        integrante('Davi', { begin: '1993', end: '1999', ended: true }),
        integrante('Davi', { begin: '1990', end: '1991', ended: true }),
      ],
    })

    expect(ficha.integrantesAtuais).toEqual([
      { id: 'id-Caio', nome: 'Caio', desde: 1988, ate: null },
      { id: 'id-Bia', nome: 'Bia', desde: 1990, ate: null },
    ])
    expect(ficha.integrantesAntigos).toEqual([
      { id: 'id-Ana', nome: 'Ana', desde: 1990, ate: 1995 },
      { id: 'id-Davi', nome: 'Davi', desde: 1990, ate: 1999 },
    ])
  })

  it('integrantes sem ano de entrada vêm primeiro, entre si pelo nome', () => {
    const ficha = fichaDoArtista({
      relations: [
        integrante('Zeca', { begin: '1990' }),
        integrante('Lia'),
        integrante('Bruno', { begin: '1985' }),
        integrante('Ari'),
      ],
    })

    expect(ficha.integrantesAtuais.map((i) => i.nome)).toEqual([
      'Ari',
      'Lia',
      'Bruno',
      'Zeca',
    ])
  })

  it('sem gêneros curados, usa as tags mais votadas', () => {
    const ficha = fichaDoArtista({
      genres: [],
      tags: [
        { name: 'mpb', count: 3 },
        { name: 'bossa nova', count: 7 },
      ],
    })

    expect(ficha.generos).toEqual(['bossa nova', 'mpb'])
  })

  it('sem origem de início, usa a área; sem nada, tudo vazio', () => {
    expect(fichaDoArtista({ area: { name: 'Brasil' } }).origem).toBe('Brasil')
    expect(fichaDoArtista({})).toEqual({
      origem: null,
      inicio: null,
      fim: null,
      integrantesAtuais: [],
      integrantesAntigos: [],
      grupos: [],
      generos: [],
    })
  })

  it('a data de fim aparece quando o artista terminou', () => {
    expect(
      fichaDoArtista({
        'life-span': { begin: '1960', end: '1970-04-10', ended: true },
      }).fim,
    ).toBe('1970-04-10')
  })
})

describe('linksDoArtista', () => {
  it('Radiohead: um link por serviço conhecido, na ordem fixa', () => {
    // O canal do YouTube está encerrado no MusicBrainz; o YouTube Music é
    // outro serviço. Nenhum dos dois entra.
    expect(linksDoArtista(radiohead)).toEqual([
      { nome: 'Site oficial', url: 'https://radiohead.com/' },
      {
        nome: 'Spotify',
        url: 'https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdQVPb',
      },
      { nome: 'Instagram', url: 'https://www.instagram.com/radiohead/' },
      { nome: 'X', url: 'https://twitter.com/radiohead' },
      { nome: 'TikTok', url: 'https://www.tiktok.com/@radiohead' },
      { nome: 'Facebook', url: 'https://www.facebook.com/radiohead' },
      { nome: 'Bandcamp', url: 'https://radiohead.bandcamp.com/' },
      { nome: 'SoundCloud', url: 'https://soundcloud.com/radiohead' },
    ])
  })

  it('deixa de fora relações encerradas e serviços desconhecidos', () => {
    expect(
      linksDoArtista({
        relations: [
          link('official homepage', 'https://antigo.example/', true),
          link('social network', 'https://plus.google.com/123'),
          link('social network', 'https://vk.ru/id1'),
          link('social network', 'https://x.com/artista'),
        ],
      }),
    ).toEqual([{ nome: 'X', url: 'https://x.com/artista' }])
  })

  it('só aceita http e https, também no site oficial (o dado vem de edição aberta)', () => {
    expect(
      linksDoArtista({
        relations: [
          link('official homepage', 'javascript:alert(1)'),
          link('official homepage', 'data:text/html,oi'),
          link('official homepage', 'não é endereço'),
          link('social network', 'ftp://instagram.com/artista'),
          link('official homepage', 'http://artista.example/'),
        ],
      }),
    ).toEqual([{ nome: 'Site oficial', url: 'http://artista.example/' }])
  })
})

describe('wikidataDoArtista', () => {
  it('Radiohead: o código Q pela relação do MusicBrainz', () => {
    expect(wikidataDoArtista(radiohead)).toBe('Q44190')
  })

  it('sem relação, ou com endereço que não é de item, não há código', () => {
    expect(wikidataDoArtista({})).toBeNull()
    expect(
      wikidataDoArtista({
        relations: [
          link('wikidata', 'https://www.wikidata.org/wiki/Property:P434'),
          link('wikidata', 'https://www.wikidata.org/wiki/Q1', true),
        ],
      }),
    ).toBeNull()
  })
})
