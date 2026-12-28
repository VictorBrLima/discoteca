// @vitest-environment node
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import {
  rodada,
  type BancoDoCatalogo,
  type ItemDaFila,
} from '../../scripts/funcao-catalogo/rodada'
import { servidor } from '../msw/servidor'

describe('a função atualizar-catalogo (0077)', () => {
  function bancoFalso(fila: ItemDaFila[]) {
    const feito: string[] = []
    const banco: BancoDoCatalogo = {
      pegar: async (tipos) => {
        const i = fila.findIndex((item) => tipos.includes(item.tipo))
        return i < 0 ? null : fila.splice(i, 1)[0]
      },
      guardar: async (item) => void feito.push(`guardou ${item.id}`),
      guardarCapa: async (id, caminho) =>
        void feito.push(`capa ${id} ${caminho}`),
      falhou: async (item, desistir) =>
        void feito.push(`${desistir ? 'desistiu' : 'depois'} ${item.id}`),
    }
    return { banco, feito }
  }
  const item = (tipo: ItemDaFila['tipo'], id: string): ItemDaFila => ({
    tipo,
    id,
    prioridade: 0,
  })

  it('esvazia a fila; um que falha não para os outros', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/release-group/:id',
        ({ params }) =>
          params.id === 'bom'
            ? HttpResponse.json({ id: 'bom', title: 'Bom' })
            : new Response(null, { status: params.id === 'sumiu' ? 404 : 503 }),
      ),
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.json({ 'release-count': 0, releases: [] }),
      ),
      http.get(
        'https://coverartarchive.org/release-group/:id/front-250',
        () => new Response(null, { status: 404 }),
      ),
    )
    const { banco, feito } = bancoFalso([
      item('album', 'sumiu'),
      item('album', 'cheio'),
      item('album', 'bom'),
      item('capa', 'c'),
    ])
    const resumo = await rodada(
      banco,
      { filas: {}, esperaBaseMs: 0 },
      () => false,
    )
    expect(resumo).toEqual({ artistas: 0, albuns: 1, capas: 1, falhas: 2 })
    expect(feito.toSorted()).toEqual([
      'capa c null',
      'depois cheio',
      'desistiu sumiu',
      'guardou bom',
    ])
  })

  it('não começa nada depois do tempo', async () => {
    const { banco, feito } = bancoFalso([item('album', 'x')])
    await rodada(banco, { filas: {} }, () => true)
    expect(feito).toEqual([])
  })
})
