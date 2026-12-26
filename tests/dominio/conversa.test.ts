import { describe, expect, it } from 'vitest'
import type { CurtidaRecebida } from '../../src/conta/comunidade'
import type { AvisoDaConversa } from '../../src/conta/conversa'
import { conversasDe } from '../../src/conta/supabaseConversa'
import type { Nota, RetratoDeAlbum } from '../../src/dados/banco'
import { juntarAvisos } from '../../src/dominio/avisosDaComunidade'
import { compararGosto, nomeDoGosto } from '../../src/dominio/gosto'

const BIA = { id: '', arroba: 'bia' }
const CAIO = { id: '', arroba: 'caio' }

describe('conversasDe', () => {
  const linha = (id: string, resposta_a: string | null = null) => ({
    id,
    resposta_a,
    texto: id,
    criado_em: '',
    autor_id: 'u',
    arroba: 'bia',
    nome: null,
    foto: null,
    curtidas: 0,
    curti: false,
  })

  it('põe as respostas embaixo, da primeira à última', () => {
    const conversas = conversasDe([
      linha('r2', 'a'),
      linha('b'),
      linha('r1', 'a'),
      linha('a'),
      // O começo desta conversa não veio.
      linha('solta', 'antiga'),
    ])
    expect(conversas.map((c) => [c.id, c.respostas.map((r) => r.id)])).toEqual([
      ['b', []],
      ['a', ['r1', 'r2']],
      ['antiga', ['solta']],
    ])
    expect(conversas[2].semComeco).toBe(true)
  })

  it('um apagado vem sem autor nem texto', () => {
    const [c] = conversasDe([
      { ...linha('a'), texto: null, autor_id: null, arroba: null },
    ])
    expect(c.autor).toBeUndefined()
    expect(c.texto).toBeUndefined()
  })
})

describe('juntarAvisos', () => {
  const curtida = (
    quem: typeof BIA,
    em: string,
    publicacaoId = 'p1',
  ): CurtidaRecebida => ({
    publicacaoId,
    quem,
    titulo: 'Kid A',
    tipo: 'resenha',
    em,
  })

  it('as curtidas na mesma coisa viram um aviso, com a data da mais nova', () => {
    const conversa: AvisoDaConversa[] = [
      {
        tipo: 'resposta',
        em: '2026-12-02',
        albumId: 'g1',
        titulo: 'Kid A',
        quem: BIA,
        comentarioId: 'c9',
        texto: 'Oi',
      },
      {
        tipo: 'retirado',
        em: '2026-12-01',
        albumId: 'g1',
        titulo: 'Kid A',
        motivo: 'Spam',
      },
    ]
    const avisos = juntarAvisos(
      [
        curtida(BIA, '2026-12-03'),
        curtida(CAIO, '2026-12-05'),
        curtida(BIA, '2026-12-04', 'p2'),
      ],
      conversa,
    )
    expect(
      avisos.map((a) => [a.tipo, a.em, a.quem.map((q) => q.arroba)]),
    ).toEqual([
      ['resenha', '2026-12-05', ['caio', 'bia']],
      ['resenha', '2026-12-04', ['bia']],
      ['resposta', '2026-12-02', ['bia']],
      ['retirado', '2026-12-01', []],
    ])
    expect(avisos[2].para).toBe('/album/g1?aba=comunidade&comentario=c9')
  })
})

describe('compararGosto', () => {
  const retrato = (albumId: string) =>
    ({ albumId, titulo: albumId, artista: 'x' }) as RetratoDeAlbum
  const comparar = (pares: [Nota, Nota][]) =>
    compararGosto(
      new Map(pares.map(([minha], i) => [`d${i}`, minha])),
      pares.map(([, nota], i) => ({ nota, retrato: retrato(`d${i}`) })),
    )

  it('cada meia estrela tira 20 pontos, sem passar de zero', () => {
    const g = comparar([
      [5, 5],
      [4, 4.5],
      [3, 4],
      [1, 5],
      [2, 2],
    ])
    expect(g.percentual).toBe(68)
    expect(g.concordam.map((d) => d.retrato.albumId)).toEqual([
      'd0',
      'd1',
      'd4',
    ])
    expect(g.discordam.map((d) => d.retrato.albumId)).toEqual(['d3'])
  })

  it('com menos de cinco discos, só conta quantos', () => {
    const g = comparar([
      [5, 5],
      [4, 4],
    ])
    expect(g).toEqual({ emComum: 2, concordam: [], discordam: [] })
  })

  it('duas notas do mesmo disco: vale a mais nova, e ele conta uma vez', () => {
    const g = compararGosto(new Map([['d0', 5]]), [
      { nota: 5, retrato: retrato('d0') },
      { nota: 1, retrato: retrato('d0') },
    ])
    expect(g.emComum).toBe(1)
  })

  it('dá nome ao resultado', () => {
    expect([100, 70, 50, 20].map(nomeDoGosto)).toEqual([
      'Gosto muito parecido',
      'Gosto parecido',
      'Gosto com diferenças',
      'Gosto bem diferente',
    ])
  })
})
