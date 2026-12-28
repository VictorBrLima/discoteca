import { describe, expect, it } from 'vitest'
import type { DiscoDaJornadaPropria } from '../../src/dados/banco'
import {
  alternarDisco,
  codigoDoLink,
  conferirJornada,
  levarAoLugar,
  porLancamento,
  progressoDaJornadaPropria,
  resumoDosDiscos,
  rotaDoLink,
  textoDaOrdem,
} from '../../src/dominio/jornadasProprias'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { retratoDoDisco } from '../../src/dominio/registro'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'

const disco = (
  titulo: string,
  data: string | null,
  motivo?: string,
): DiscoDaJornadaPropria => ({
  albumId: titulo,
  titulo,
  artista: 'Alguém',
  artistaId: 'a1',
  ano: data === null ? null : Number(data.slice(0, 4)),
  data,
  ...(motivo && { motivo }),
})
const RAIO_X = disco('Raio-x do Brasil', '1993')
const RAP = disco('Rap é Compromisso', '2000')
const NO = disco('Nó na orelha', '2011')
const AMARELO = disco('AmarElo', '2019-10-31')
const titulos = (discos: readonly DiscoDaJornadaPropria[]) =>
  discos.map((d) => d.titulo)

describe('a ordem de uma jornada própria (decisão 0089)', () => {
  it('põe os discos da Radiohead na ordem em que saíram', () => {
    const discos = discosDaDiscografia(gruposDaRadiohead)
      .filter((d) => d.tipo === 'estudio')
      .map((d) => retratoDoDisco(d, 'Radiohead', 'r'))
    expect(
      porLancamento([...discos].reverse())
        .slice(0, 4)
        .map((d) => d.titulo),
    ).toEqual(['Pablo Honey', 'The Bends', 'OK Computer', 'Kid A'])
  })

  it('um disco sem data fica no fim', () => {
    expect(titulos(porLancamento([disco('Demo', null), NO, RAP]))).toEqual([
      'Rap é Compromisso',
      'Nó na orelha',
      'Demo',
    ])
  })

  it('sem ordem da pessoa, o disco novo entra no ano dele', () => {
    expect(titulos(alternarDisco({ discos: [RAIO_X, NO] }, RAP))).toEqual([
      'Raio-x do Brasil',
      'Rap é Compromisso',
      'Nó na orelha',
    ])
  })

  it('com a ordem da pessoa montada, entra no fim', () => {
    expect(
      titulos(alternarDisco({ discos: [NO, RAIO_X], montada: true }, RAP)),
    ).toEqual(['Nó na orelha', 'Raio-x do Brasil', 'Rap é Compromisso'])
  })

  it('um disco que já está sai', () => {
    expect(alternarDisco({ discos: [RAIO_X, NO] }, NO)).toEqual([RAIO_X])
  })

  it('leva ao lugar pedido, e um número alto demais vale o último', () => {
    expect(levarAoLugar(['a', 'b', 'c', 'd'], 3, 0)).toEqual([
      'd',
      'a',
      'b',
      'c',
    ])
    expect(levarAoLugar(['a', 'b', 'c'], 0, 98)).toEqual(['b', 'c', 'a'])
    expect(levarAoLugar(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
  })
})

describe('o próximo disco de uma jornada própria', () => {
  const contexto = (ouvidos: string[] = [], abandonados: string[] = []) => ({
    comEscuta: new Set(ouvidos),
    abandonados: new Set(abandonados),
    hoje: '2026-12-28',
  })
  const discos = [AMARELO, NO, RAIO_X]

  it('segue a ordem da pessoa', () => {
    const p = progressoDaJornadaPropria(
      { discos, ordem: 'propria' },
      contexto(['AmarElo']),
    )
    expect(p.proximo?.titulo).toBe('Nó na orelha')
    expect(p).toMatchObject({ posicao: 2, ouvidos: 1, total: 3 })
    expect(p.estados).toEqual(['ouvido', 'atual', 'falta'])
  })

  it('na ordem de lançamento, começa pelo mais antigo', () => {
    const p = progressoDaJornadaPropria(
      { discos, ordem: 'lancamento' },
      contexto(),
    )
    expect(p.proximo?.titulo).toBe('Raio-x do Brasil')
  })

  it('pula o abandonado e o que ainda não saiu, que contam no total', () => {
    const p = progressoDaJornadaPropria(
      { discos: [disco('Futuro', '2027-03'), NO, RAP], ordem: 'propria' },
      contexto([], ['Nó na orelha']),
    )
    expect(p.proximo?.titulo).toBe('Rap é Compromisso')
    expect(p).toMatchObject({ posicao: 3, total: 3 })
  })

  it('com tudo ouvido, não há próximo', () => {
    const p = progressoDaJornadaPropria(
      { discos, ordem: 'propria' },
      contexto(titulos(discos)),
    )
    expect(p).toMatchObject({ proximo: null, posicao: null, ouvidos: 3 })
  })
})

describe('os textos da jornada', () => {
  it('diz quantos discos e de que anos', () => {
    expect(resumoDosDiscos([AMARELO, RAIO_X])).toBe('2 discos, de 1993 a 2019')
    expect(resumoDosDiscos([NO, disco('Outro', '2011')])).toBe(
      '2 discos, de 2011',
    )
    expect(resumoDosDiscos([disco('Demo', null)])).toBe('1 disco')
  })

  it('só fala da ordem própria quando é ela que vale', () => {
    const fraseDaOrdem = 'do mais fácil ao mais difícil'
    expect(textoDaOrdem({ ordem: 'propria', fraseDaOrdem })).toBe(
      'Ordem escolhida por você: do mais fácil ao mais difícil',
    )
    expect(textoDaOrdem({ ordem: 'lancamento', fraseDaOrdem })).toBe(
      'Ordem de lançamento',
    )
  })
})

describe('conferir a jornada antes de guardar', () => {
  const base = {
    nome: ' Rap ',
    discos: [RAIO_X, NO],
    ordem: 'lancamento' as const,
  }

  it('tira os espaços e o que ficou em branco', () => {
    expect(
      conferirJornada({
        ...base,
        descricao: '  ',
        discos: [
          { ...RAIO_X, motivo: ' ' },
          { ...NO, motivo: ' Metade rap. ' },
        ],
      }),
    ).toEqual({
      dados: {
        nome: 'Rap',
        ordem: 'lancamento',
        discos: [RAIO_X, { ...NO, motivo: 'Metade rap.' }],
      },
    })
  })

  it('diz em que passo está o que falta', () => {
    expect(conferirJornada({ ...base, nome: ' ' })).toEqual({
      onde: 'nome',
      recusa: 'Dê um nome à jornada.',
    })
    expect(conferirJornada({ ...base, discos: [NO] })).toEqual({
      onde: 'discos',
      recusa: 'Escolha pelo menos dois discos.',
    })
    expect(
      conferirJornada({
        ...base,
        discos: [RAIO_X, { ...NO, motivo: 'a'.repeat(281) }],
      }),
    ).toMatchObject({ onde: 'ordem' })
  })
})

describe('o link da jornada (decisão 0107)', () => {
  const codigo = '0123456789abcdef0123456789abcdef'

  it('leva o nome para se ler e o código para valer', () => {
    const rota = rotaDoLink('Rap nacional: o começo!', codigo)
    expect(rota).toBe(`/jornada?ver=rap-nacional-o-comeco-${codigo}`)
    expect(
      codigoDoLink(new URLSearchParams(rota.split('?')[1]).get('ver')),
    ).toBe(codigo)
    expect(rotaDoLink('日本', codigo)).toBe(`/jornada?ver=${codigo}`)
  })

  it('cortado ou sem código, não é um link', () => {
    expect(codigoDoLink(null)).toBeNull()
    expect(codigoDoLink(codigo.slice(1))).toBeNull()
    expect(codigoDoLink(`rap${codigo}`)).toBeNull()
  })
})
