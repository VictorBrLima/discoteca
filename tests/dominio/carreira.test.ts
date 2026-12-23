import { describe, expect, it } from 'vitest'
import type { ArtistaMB, GrupoComCreditoMB } from '../../src/api/musicbrainz'
import {
  premiosDaResposta,
  type RespostaDosPremios,
} from '../../src/api/wikidata'
import type { Favorita } from '../../src/dados/banco'
import {
  aplicarOrdem,
  estudoDoArtista,
  faixasDosMelhores,
  integrantes,
  nomeDosMelhores,
  ordemPelasNotas,
  participacoesDoArtista,
  premiosOrdenados,
  primeirasFrases,
  ramificacoes,
  viradas,
  type DiscoDoRanking,
} from '../../src/dominio/carreira'
import radioheadGravado from '../fixtures/musicbrainz/artista-radiohead.json'
import thomGravado from '../fixtures/musicbrainz/artista-thom-yorke.json'
import participacoesGravadas from '../fixtures/musicbrainz/participacoes-radiohead.json'
import premiosGravados from '../fixtures/wikidata/premios-radiohead.json'

const radiohead = radioheadGravado as unknown as ArtistaMB
const thom = thomGravado as unknown as ArtistaMB
const RADIOHEAD = radiohead.id
const THOM = thom.id

describe('premiosOrdenados', () => {
  it('põe os mais recentes primeiro, com a obra premiada', () => {
    const premios = premiosOrdenados(
      premiosDaResposta(premiosGravados as RespostaDosPremios),
    )
    expect(premios.length).toBeGreaterThan(0)
    const anos = premios.map((p) => p.ano ?? 0)
    expect(anos).toEqual([...anos].sort((a, b) => b - a))
    expect(premios.some((p) => p.obra === 'OK Computer')).toBe(true)
  })

  it('tira as repetidas, deixa os sem ano no fim e o prêmio antes da indicação', () => {
    const premio = { id: 'Q1', nome: 'Grammy', obra: null }
    expect(
      premiosOrdenados([
        { ...premio, tipo: 'indicacao', ano: 2001 },
        { ...premio, tipo: 'premio', ano: null },
        { ...premio, tipo: 'premio', ano: 2001 },
        { ...premio, tipo: 'premio', ano: 2001 },
        { ...premio, tipo: 'premio', ano: 1998, nome: null },
      ]).map((p) => `${p.tipo} ${p.ano}`),
    ).toEqual(['premio 2001', 'indicacao 2001', 'premio null'])
  })
})

describe('participacoesDoArtista', () => {
  const grupos = participacoesGravadas['release-groups'] as GrupoComCreditoMB[]

  it('fica só com os discos em que o artista não é o primeiro crédito', () => {
    const lista = participacoesDoArtista(grupos, RADIOHEAD)
    expect(lista.length).toBeGreaterThan(0)
    expect(lista.length).toBeLessThan(grupos.length)
    expect(lista.map((p) => p.credito)).toContain('Thom Yorke feat. Radiohead')
  })

  it('vem em ordem de lançamento, com o tipo de cada disco', () => {
    const lista = participacoesDoArtista(grupos, RADIOHEAD)
    const datas = lista.map((p) => p.disco.data ?? '9999')
    expect(datas).toEqual([...datas].sort())
    expect(lista.every((p) => p.disco.tipo === 'remix')).toBe(true)
  })
})

describe('estudoDoArtista', () => {
  const artigo = {
    introducao: ['Intro.'],
    secoes: [
      { titulo: 'História', nivel: 2, paragrafos: ['Geral.'] },
      {
        titulo: '1985–1993: começo',
        nivel: 3,
        paragrafos: ['Começo.', 'Mais.'],
      },
      { titulo: '1997: OK Computer', nivel: 3, paragrafos: ['Auge.'] },
      { titulo: 'Detalhe', nivel: 4, paragrafos: ['Fundo.'] },
      { titulo: 'Estilo musical', nivel: 2, paragrafos: ['Estilo.'] },
      { titulo: 'Legado', nivel: 2, paragrafos: ['L1.', 'L2.', 'L3.'] },
    ],
  }

  it('faz de cada subtítulo da história uma fase, com o primeiro parágrafo', () => {
    expect(estudoDoArtista(artigo).fases).toEqual([
      { titulo: '1985–1993: começo', texto: 'Começo.' },
      { titulo: '1997: OK Computer', texto: 'Auge.' },
    ])
  })

  it('cai para o estilo sem seção de influências e corta o legado em dois', () => {
    const estudo = estudoDoArtista(artigo)
    expect(estudo.influencias).toEqual(['Estilo.'])
    expect(estudo.legado).toEqual(['L1.', 'L2.'])
  })

  it('uma seção de legado e influência entra só no legado', () => {
    const estudo = estudoDoArtista({
      introducao: [],
      secoes: [
        { titulo: 'Influências', nivel: 2, paragrafos: ['Inf.'] },
        { titulo: 'Legado e influência', nivel: 2, paragrafos: ['Leg.'] },
      ],
    })
    expect(estudo.influencias).toEqual(['Inf.'])
    expect(estudo.legado).toEqual(['Leg.'])
  })

  it('devolve partes vazias quando o artigo não as tem', () => {
    expect(estudoDoArtista({ introducao: ['Só.'], secoes: [] })).toEqual({
      fases: [],
      influencias: [],
      legado: [],
    })
  })
})

describe('primeirasFrases', () => {
  it('corta nas frases, sem partir números nem iniciais minúsculas', () => {
    expect(
      primeirasFrases('Um. Dois tem 1.5 mil. Três! “Quatro” veio. Cinco.', 3),
    ).toBe('Um. Dois tem 1.5 mil. Três!')
  })
})

describe('viradas', () => {
  it('acha a maior subida e a maior queda entre discos com nota', () => {
    const { subida, queda } = viradas([
      { id: 'a', titulo: 'A', nota: 3 },
      { id: 'b', titulo: 'B', nota: undefined },
      { id: 'c', titulo: 'C', nota: 5 },
      { id: 'd', titulo: 'D', nota: 4.5 },
      { id: 'e', titulo: 'E', nota: 2 },
    ])
    expect(subida).toMatchObject({
      disco: { id: 'c' },
      anterior: { id: 'a' },
      diferenca: 2,
    })
    expect(queda).toMatchObject({ disco: { id: 'e' }, diferenca: -2.5 })
  })

  it('sem mudança, nenhuma', () => {
    expect(
      viradas([
        { id: 'a', titulo: 'A', nota: 4 },
        { id: 'b', titulo: 'B', nota: 4 },
      ]),
    ).toEqual({ subida: null, queda: null })
  })
})

describe('ranking', () => {
  const disco = (
    id: string,
    nota: number | undefined,
    escutas: number,
    data: string,
  ): DiscoDoRanking => ({
    id,
    titulo: id,
    data,
    nota,
    escutas,
  })
  const discos = [
    disco('pablo', 4, 1, '1995'),
    disco('ok', 5, 1, '1997'),
    disco('kid', 4, 3, '2000'),
    disco('hail', undefined, 2, '2003'),
    disco('amnesiac', 4, 1, '2001'),
  ]

  it('ordena por nota, depois escutas, depois lançamento', () => {
    expect(ordemPelasNotas(discos).map((d) => d.id)).toEqual([
      'ok',
      'kid',
      'pablo',
      'amnesiac',
      'hail',
    ])
  })

  it('segue a ordem salva e põe os que entraram depois no fim', () => {
    expect(
      aplicarOrdem(discos, ['hail', 'sumiu', 'pablo']).map((d) => d.id),
    ).toEqual(['hail', 'pablo', 'ok', 'kid', 'amnesiac'])
  })
})

describe('ramificações', () => {
  it('lê os integrantes sem repetir', () => {
    const nomes = integrantes(radiohead).map((i) => i.nome)
    expect(nomes).toEqual([...new Set(nomes)])
    expect(nomes).toContain('Thom Yorke')
  })

  it('traz os integrantes e os outros grupos deles, sem o próprio artista nem o nome antigo', () => {
    const lista = ramificacoes(radiohead, new Map([[THOM, thom]]))
    const nomes = lista.map((r) => r.nome)
    expect(nomes).toEqual([...new Set(nomes)])
    expect(nomes).not.toContain('Radiohead')
    expect(nomes).not.toContain('On a Friday')
    expect(lista).toContainEqual(
      expect.objectContaining({
        nome: 'The Smile',
        ligacao: 'Grupo de Thom Yorke',
      }),
    )
    expect(lista).toContainEqual(
      expect.objectContaining({ nome: 'Thom Yorke', ligacao: 'Integrante' }),
    )
  })

  it('um artista solo mostra os grupos de que fez parte', () => {
    const nomes = ramificacoes(thom, new Map()).map((r) => r.nome)
    expect(nomes).toContain('Radiohead')
    expect(nomes).toContain('The Smile')
    expect(nomes).toEqual([...new Set(nomes)])
  })
})

describe('Melhores de', () => {
  it('dá nome à lista dentro do limite', () => {
    expect(nomeDosMelhores('Radiohead')).toBe('Melhores de Radiohead')
    const longo = nomeDosMelhores('A'.repeat(80))
    expect([...longo]).toHaveLength(60)
    expect(longo.endsWith('…')).toBe(true)
  })

  it('ordena as favoritas do artista por lançamento e posição, uma por gravação', () => {
    const fav = (
      gravacaoId: string,
      albumId: string,
      data: string,
      posicao: string,
      artistaId = RADIOHEAD,
    ): Favorita => ({
      id: `${gravacaoId}-${albumId}`,
      gravacaoId,
      albumId,
      edicaoId: 'e',
      criadoEm: '2026-01-01',
      retrato: {
        titulo: gravacaoId,
        posicao,
        album: {
          albumId,
          titulo: albumId,
          artista: 'x',
          artistaId,
          ano: Number(data.slice(0, 4)),
          data,
        },
      },
    })
    expect(
      faixasDosMelhores(
        [
          fav('idioteque', 'kid', '2000-10-02', '1.8'),
          fav('airbag', 'ok', '1997-05-21', '1.1'),
          fav('optimistic', 'kid', '2000-10-02', '1.6'),
          fav('outra', 'x', '1990', '1.1', 'outro-artista'),
          fav('airbag', 'ok', '1997-05-21', '1.1'),
          fav('lucky', 'ok', '1997-05-21', '1.11'),
          fav('paranoid', 'ok', '1997-05-21', '1.2'),
        ],
        RADIOHEAD,
      ).map((f) => f.gravacaoId),
    ).toEqual(['airbag', 'paranoid', 'lucky', 'optimistic', 'idioteque'])
  })
})
