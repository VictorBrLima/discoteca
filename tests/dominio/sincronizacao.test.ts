import { describe, expect, it } from 'vitest'
import {
  jsonEstavel,
  marcaDe,
  mudancasLocais,
  recebimentoDesde,
} from '../../src/dominio/sincronizacao'

describe('marcaDe', () => {
  it('não depende da ordem dos campos nem dos indefinidos', () => {
    expect(jsonEstavel({ b: 1, a: [2, { d: 3, c: undefined }] })).toBe(
      '{"a":[2,{"d":3}],"b":1}',
    )
    expect(marcaDe({ a: 1, b: 'x' })).toBe(marcaDe({ b: 'x', a: 1 }))
    expect(marcaDe({ a: 1 })).not.toBe(marcaDe({ a: 2 }))
  })
})

describe('mudancasLocais', () => {
  const agora = '2026-12-24T15:00:00.000Z'

  it('sobe o novo e o alterado, não o igual, e marca o apagado', () => {
    const igual = { id: 'e1', nota: 4 }
    const espelho = new Map([
      ['escutas/e1', { marca: marcaDe(igual) }],
      ['escutas/e2', { marca: marcaDe({ id: 'e2', nota: 1 }) }],
      [
        'escutas/e3',
        { marca: marcaDe({ id: 'e3' }), alterado: '2026-12-20T10:00:00+00:00' },
      ],
    ])
    const mudancas = mudancasLocais(
      [
        { tabela: 'escutas', chave: 'e1', dados: igual },
        {
          tabela: 'escutas',
          chave: 'e2',
          dados: { id: 'e2', nota: 2, alteradoEm: '2026-12-23T00:00:00.000Z' },
        },
        { tabela: 'favoritas', chave: 'f1', dados: { id: 'f1' } },
      ],
      espelho,
      agora,
    )
    expect(mudancas).toEqual([
      {
        tabela: 'escutas',
        chave: 'e2',
        dados: { id: 'e2', nota: 2, alteradoEm: '2026-12-23T00:00:00.000Z' },
        excluido: false,
        alterado_em: '2026-12-23T00:00:00.000Z',
      },
      {
        tabela: 'favoritas',
        chave: 'f1',
        dados: { id: 'f1' },
        excluido: false,
        alterado_em: agora,
      },
      {
        tabela: 'escutas',
        chave: 'e3',
        dados: null,
        excluido: true,
        // Vence a versão conhecida, não uma edição feita depois noutro aparelho.
        alterado_em: '2026-12-20T10:00:00.001Z',
      },
    ])
  })

  it('um registro que mudou sem mudar a data leva a hora da rodada', () => {
    const espelho = new Map([
      [
        'jornadas/r1',
        {
          marca: marcaDe({ discos: [1] }),
          alterado: '2026-12-20T10:00:00+00:00',
        },
      ],
    ])
    const [mudanca] = mudancasLocais(
      [
        {
          tabela: 'jornadas',
          chave: 'r1',
          dados: { discos: [1, 2], alteradoEm: '2026-12-20T10:00:00.000Z' },
        },
      ],
      espelho,
      agora,
    )
    expect(mudanca.alterado_em).toBe(agora)
  })

  it('uma chave com barra continua inteira no apagado', () => {
    const espelho = new Map([['revelacoes/disco:a/b', { marca: 'x' }]])
    expect(mudancasLocais([], espelho, agora)[0]).toMatchObject({
      tabela: 'revelacoes',
      chave: 'disco:a/b',
    })
  })
})

describe('recebimentoDesde', () => {
  it('pede tudo na primeira vez e volta um minuto nas outras', () => {
    expect(recebimentoDesde(undefined)).toBe('1970-01-01T00:00:00.000Z')
    expect(recebimentoDesde('2026-12-24T12:00:30.123456+00:00')).toBe(
      '2026-12-24T11:59:30.123Z',
    )
  })
})
