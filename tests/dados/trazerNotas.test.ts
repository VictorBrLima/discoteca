import { describe, expect, it, vi } from 'vitest'
import type { AlbumDaBuscaMB, DiscoPorNome } from '../../src/api/musicbrainz'
import { procurarDiscos } from '../../src/dados/trazerNotas'
import type { DiscoDoArquivo } from '../../src/dominio/importacao'

const grupo = (titulo: string, data: string): AlbumDaBuscaMB => ({
  id: `${titulo}-${data}`,
  title: titulo,
  score: 100,
  'primary-type': 'Album',
  'secondary-types': [],
  'first-release-date': data,
  'artist-credit': [{ name: 'Banda', artist: { id: 'b', name: 'Banda' } }],
})
const disco = (titulo: string, ano: number | null): DiscoDoArquivo => ({
  titulo,
  artistas: ['Banda'],
  ano,
  nota: 4,
})

function procurar(
  discos: DiscoDoArquivo[],
  responder: (pedido: readonly DiscoPorNome[]) => {
    grupos: AlbumDaBuscaMB[]
    completo: boolean
  },
) {
  const albunsPorNome = vi.fn(async (pedido: readonly DiscoPorNome[]) =>
    responder(pedido),
  )
  const avancos: number[] = []
  const resultado = procurarDiscos(
    { indice: { obter: async () => null }, musicbrainz: { albunsPorNome } },
    discos,
    (feitos) => avancos.push(feitos),
  )
  return { resultado, albunsPorNome, avancos }
}

describe('procurarDiscos', () => {
  it('pede com o ano e, para os que não vieram, de novo sem ele', async () => {
    const { resultado, albunsPorNome, avancos } = procurar(
      [disco('Um', 1990), disco('Dois', 1980), disco('Três', 1970)],
      (pedido) => ({
        completo: true,
        grupos: pedido[0].anos
          ? [grupo('Um', '1991')]
          : [grupo('Dois', '1995')],
      }),
    )
    const { achados, naoAchados } = await resultado
    expect(albunsPorNome.mock.calls.map(([p]) => p.map((d) => d.anos))).toEqual(
      [
        [
          [1989, 1991],
          [1979, 1981],
          [1969, 1971],
        ],
        [undefined, undefined],
      ],
    )
    expect(achados.map((a) => [a.disco.titulo, a.certo])).toEqual([
      ['Um', true],
      ['Dois', false],
    ])
    expect(naoAchados.map((d) => d.titulo)).toEqual(['Três'])
    expect(avancos).toEqual([0, 1, 3])
  })

  it('com a resposta cortada, pergunta um por um', async () => {
    const { resultado, albunsPorNome } = procurar(
      [disco('Um', null), disco('Dois', null)],
      (pedido) =>
        pedido.length > 1
          ? { completo: false, grupos: [grupo('Um', '1999')] }
          : {
              completo: true,
              grupos: [grupo('Um', '1990'), grupo('Um', '1999')],
            },
    )
    const { achados, naoAchados } = await resultado
    expect(albunsPorNome).toHaveBeenCalledTimes(3)
    // Sozinho, apareceu outro de mesmo nome: a pessoa confere.
    expect(achados).toMatchObject([{ certo: false, retrato: { ano: 1990 } }])
    expect(naoAchados).toHaveLength(1)
  })

  it('desiste depois de três pedidos sem resposta', async () => {
    const { resultado, albunsPorNome } = procurar(
      Array.from({ length: 50 }, (_, i) => disco(`Disco ${i}`, 1990)),
      () => {
        throw new Error('fora do ar')
      },
    )
    expect((await resultado).semResposta).toHaveLength(50)
    expect(albunsPorNome).toHaveBeenCalledTimes(3)
  })
})
