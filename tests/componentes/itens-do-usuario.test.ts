import { describe, expect, it } from 'vitest'
import { montarItensDoUsuario } from '../../src/componentes/busca/itensDoUsuario'
import type { BuscaAberta, RetratoDeAlbum } from '../../src/dados/banco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const QUANDO = '2026-12-17T15:00:00.000Z'
const retrato = (albumId: string, titulo: string): RetratoDeAlbum => ({
  albumId,
  titulo,
  artista: 'Radiohead',
  artistaId: RADIOHEAD,
  ano: 1997,
})
const aberta = (
  tipo: BuscaAberta['tipo'],
  alvoId: string,
  nome: string,
  meta = '',
): BuscaAberta => ({
  id: alvoId,
  tipo,
  alvoId,
  retrato: { nome, meta },
  criadoEm: QUANDO,
})
const vazio = {
  biblioteca: [],
  escutas: [],
  artistas: [],
  jornadas: [],
  favoritas: [],
  abertas: [],
}

describe('montarItensDoUsuario', () => {
  it('sem registros, nada', () => {
    expect(montarItensDoUsuario(vazio)).toEqual({
      artistas: [],
      albuns: [],
      musicas: [],
    })
  })

  it('faixas com ♥ e músicas abertas antes; o ♥ vence a linha guardada', () => {
    const itens = montarItensDoUsuario({
      ...vazio,
      favoritas: [
        {
          id: 'f1',
          gravacaoId: 'airbag',
          albumId: 'ok',
          edicaoId: 'ed1',
          retrato: {
            titulo: 'Airbag',
            posicao: '1.1',
            album: retrato('ok', 'OK Computer'),
          },
          criadoEm: QUANDO,
        },
      ],
      abertas: [
        {
          ...aberta('musica', 'airbag', 'Airbag', 'Velho • Radiohead'),
          retrato: {
            nome: 'Airbag',
            meta: 'Velho • Radiohead',
            artistaId: RADIOHEAD,
            albumId: 'ok',
            edicaoId: 'ed0',
          },
        },
        {
          ...aberta('musica', 'creep', 'Creep'),
          retrato: {
            nome: 'Creep',
            meta: 'Pablo Honey • Radiohead',
            artistaId: RADIOHEAD,
            albumId: 'pablo',
            edicaoId: 'ed2',
          },
        },
        // Sem o álbum, a linha não teria aonde levar.
        aberta('musica', 'perdida', 'Perdida'),
      ],
    })
    expect(
      itens.musicas.map((m) => [m.mbid, m.edicaoMbid, m.artista, m.meta]),
    ).toEqual([
      ['airbag', 'ed1', 'Radiohead', undefined],
      ['creep', 'ed2', 'Radiohead', 'Pablo Honey • Radiohead'],
    ])
  })

  it('um disco só com a edição preferida não entra', () => {
    const item = {
      albumId: 'ok',
      edicaoPreferida: 'oknotok',
      retrato: retrato('ok', 'OK Computer'),
      criadoEm: QUANDO,
      alteradoEm: QUANDO,
    }
    const albuns = (extra: object) =>
      montarItensDoUsuario({ ...vazio, biblioteca: [{ ...item, ...extra }] })
        .albuns.length
    expect(albuns({ nota: 0 })).toBe(1)
    expect(albuns({})).toBe(0)
  })

  it('discos da biblioteca e das escutas, um por MBID, com o nome sem acentos', () => {
    const okComputer = retrato('ok', 'OK Computer')
    const itens = montarItensDoUsuario({
      ...vazio,
      biblioteca: [
        {
          albumId: 'ok',
          situacao: 'quero-ouvir',
          retrato: okComputer,
          criadoEm: QUANDO,
          alteradoEm: QUANDO,
        },
      ],
      escutas: [
        {
          id: 'e1',
          albumId: 'ok',
          data: '2026-12-01',
          retrato: okComputer,
          criadoEm: QUANDO,
          alteradoEm: QUANDO,
        },
        {
          id: 'e2',
          albumId: 'amn',
          data: '2026-12-02',
          retrato: retrato('amn', 'Amnésiac'),
          criadoEm: QUANDO,
          alteradoEm: QUANDO,
        },
      ],
    })

    expect(itens.albuns).toEqual([
      {
        mbid: 'ok',
        nome: 'OK Computer',
        nomeSemAcentos: 'ok computer',
        artista: 'Radiohead',
        artistaMbid: RADIOHEAD,
        ano: 1997,
      },
      {
        mbid: 'amn',
        nome: 'Amnésiac',
        nomeSemAcentos: 'amnesiac',
        artista: 'Radiohead',
        artistaMbid: RADIOHEAD,
        ano: 1997,
      },
    ])
  })

  it('artistas Quero ouvir e resultados abertos; o registro vence o nome antigo', () => {
    const itens = montarItensDoUsuario({
      ...vazio,
      artistas: [
        { artistaId: RADIOHEAD, retrato: 'Radiohead', criadoEm: QUANDO },
      ],
      abertas: [
        aberta(
          'artista',
          RADIOHEAD,
          'radiohead (antigo)',
          'Reino Unido • Banda',
        ),
        aberta('artista', 'bjork', 'Björk', 'Islândia • Pessoa'),
        aberta('album', 'kid-a', 'Kid A', '2000 • Radiohead'),
        aberta('musica', 'creep', 'Creep'),
      ],
    })

    expect(itens.artistas).toEqual([
      {
        mbid: RADIOHEAD,
        nome: 'Radiohead',
        nomeSemAcentos: 'radiohead',
        meta: 'Reino Unido • Banda',
      },
      {
        mbid: 'bjork',
        nome: 'Björk',
        nomeSemAcentos: 'bjork',
        meta: 'Islândia • Pessoa',
      },
    ])
    expect(itens.albuns).toEqual([
      {
        mbid: 'kid-a',
        nome: 'Kid A',
        nomeSemAcentos: 'kid a',
        meta: '2000 • Radiohead',
      },
    ])
  })

  it('artista com jornada entra uma vez, mesmo com Quero ouvir', () => {
    const itens = montarItensDoUsuario({
      ...vazio,
      artistas: [
        { artistaId: RADIOHEAD, retrato: 'Radiohead', criadoEm: QUANDO },
      ],
      jornadas: [
        { artistaId: RADIOHEAD, nome: 'Radiohead' },
        { artistaId: 'bjork', nome: 'Björk' },
      ],
    })
    expect(itens.artistas).toEqual([
      { mbid: RADIOHEAD, nome: 'Radiohead', nomeSemAcentos: 'radiohead' },
      { mbid: 'bjork', nome: 'Björk', nomeSemAcentos: 'bjork' },
    ])
  })

  it('um disco aberto que depois ganhou registro mostra o ano e o artista do retrato', () => {
    const itens = montarItensDoUsuario({
      ...vazio,
      abertas: [aberta('album', 'ok', 'Ok Computer', '1997 • radiohead')],
      biblioteca: [
        {
          albumId: 'ok',
          favorito: true,
          retrato: retrato('ok', 'OK Computer'),
          criadoEm: QUANDO,
          alteradoEm: QUANDO,
        },
      ],
    })

    expect(itens.albuns).toHaveLength(1)
    expect(itens.albuns[0].nome).toBe('OK Computer')
    expect(itens.albuns[0].meta).toBeUndefined()
  })
})
