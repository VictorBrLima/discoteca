import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BancoDoUsuario, type Escuta } from '../../src/dados/banco'
import {
  limparDadosDoNavegador,
  sincronizar,
} from '../../src/dados/sincronizacao'
import { ServidorFalso } from './servidorFalso'

const RETRATO = {
  albumId: 'a1',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'r1',
  ano: 1997,
}

function escuta(id: string, alteradoEm: string, nota?: number): Escuta {
  return {
    id,
    albumId: 'a1',
    data: '2026-12-20',
    ...(nota === undefined ? {} : { nota }),
    retrato: RETRATO,
    criadoEm: '2026-12-20T10:00:00.000Z',
    alteradoEm,
  }
}

let celular: BancoDoUsuario
let computador: BancoDoUsuario
let servidor: ServidorFalso

beforeEach(() => {
  celular = new BancoDoUsuario(`teste-sinc-celular-${crypto.randomUUID()}`)
  computador = new BancoDoUsuario(`teste-sinc-pc-${crypto.randomUUID()}`)
  servidor = new ServidorFalso()
})

afterEach(async () => {
  await celular.delete()
  await computador.delete()
})

const AGORA = new Date('2026-12-24T15:00:00.000Z')

describe('sincronizar', () => {
  it('na primeira vez, sobe tudo o que estava no navegador, menos o que é do aparelho', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await celular.favoritas.add({
      id: 'f1',
      gravacaoId: 'g1',
      albumId: 'a1',
      edicaoId: 'ed1',
      retrato: { titulo: 'Airbag', posicao: '1.1', album: RETRATO },
      criadoEm: '2026-12-20T10:00:00.000Z',
    })
    await celular.configuracoes.bulkPut([
      { chave: 'sempreMostrarCritica', valor: true },
      { chave: 'persistencia', valor: 'concedida' },
      { chave: 'notificarLancamentos', valor: true },
    ])

    const resumo = await sincronizar(celular, servidor, 'conta-1', AGORA)

    expect(resumo).toEqual({ enviados: 3, recebidos: 0, primeira: true })
    expect([...servidor.linhas.keys()].sort()).toEqual([
      'configuracoes/sempreMostrarCritica',
      'escutas/e1',
      'favoritas/f1',
    ])
    // A favorita não tem alteradoEm: vale a hora da rodada.
    expect(servidor.linhas.get('favoritas/f1')?.alterado_em).toBe(
      AGORA.toISOString(),
    )
    expect(servidor.linhas.get('escutas/e1')?.alterado_em).toBe(
      '2026-12-20T10:00:00.000Z',
    )
  })

  it('o outro aparelho recebe, e uma rodada sem mudança não sobe nada', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    const resumo = await sincronizar(computador, servidor, 'conta-1', AGORA)
    expect(resumo).toMatchObject({ enviados: 0, recebidos: 1, primeira: true })
    expect(await computador.escutas.get('e1')).toMatchObject({ nota: 4 })

    servidor.envios = []
    expect(await sincronizar(computador, servidor, 'conta-1', AGORA)).toEqual({
      enviados: 0,
      recebidos: 0,
      primeira: false,
    })
    expect(servidor.envios).toEqual([])
  })

  it('apagar num aparelho apaga no outro', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)
    await sincronizar(computador, servidor, 'conta-1', AGORA)

    await celular.escutas.delete('e1')
    await sincronizar(celular, servidor, 'conta-1', AGORA)
    expect(servidor.linhas.get('escutas/e1')).toMatchObject({
      excluido: true,
      dados: null,
    })
    expect(await celular.espelho.count()).toBe(0)

    await sincronizar(computador, servidor, 'conta-1', AGORA)
    expect(await computador.escutas.get('e1')).toBeUndefined()
  })

  it('vale a mudança mais nova: a mais velha é recusada e troca pela do servidor', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)
    await sincronizar(computador, servidor, 'conta-1', AGORA)

    // Os dois mudam a nota sem rede; o computador mudou depois.
    await celular.escutas.put(escuta('e1', '2026-12-22T10:00:00.000Z', 2))
    await computador.escutas.put(escuta('e1', '2026-12-23T10:00:00.000Z', 5))
    await sincronizar(computador, servidor, 'conta-1', AGORA)
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    expect(await celular.escutas.get('e1')).toMatchObject({ nota: 5 })
    expect(servidor.linhas.get('escutas/e1')?.dados).toMatchObject({ nota: 5 })
  })

  it('uma mudança daqui ainda não enviada não é trocada pelo que desce', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)
    await sincronizar(computador, servidor, 'conta-1', AGORA)
    await celular.escutas.put(escuta('e1', '2026-12-21T10:00:00.000Z', 3))
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    // O computador mudou depois e ainda não subiu: o que desce é mais velho.
    await computador.escutas.put(escuta('e1', '2026-12-22T10:00:00.000Z', 1))
    servidor.falhar = true
    await expect(
      sincronizar(computador, servidor, 'conta-1', AGORA),
    ).rejects.toThrow()
    servidor.falhar = false
    await sincronizar(computador, servidor, 'conta-1', AGORA)

    expect(await computador.escutas.get('e1')).toMatchObject({ nota: 1 })
    expect(servidor.linhas.get('escutas/e1')?.dados).toMatchObject({ nota: 1 })
  })

  it('apagar sem rede perde para uma edição feita depois no outro aparelho', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)
    await sincronizar(computador, servidor, 'conta-1', AGORA)

    await computador.escutas.put(escuta('e1', '2026-12-21T10:00:00.000Z', 5))
    await sincronizar(computador, servidor, 'conta-1', AGORA)
    // O celular apagou antes de receber a edição, e só sincroniza depois.
    await celular.escutas.delete('e1')
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    expect(await celular.escutas.get('e1')).toMatchObject({ nota: 5 })
    expect(servidor.linhas.get('escutas/e1')?.excluido).toBe(false)
  })

  it('um registro alterado sem mudar o alteradoEm sobe mesmo assim', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)
    // Como a lista de discos da jornada, que muda sem mudar a data.
    await celular.escutas.update('e1', { resenha: 'Nova' })
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    expect(await celular.escutas.get('e1')).toMatchObject({ resenha: 'Nova' })
    expect(servidor.linhas.get('escutas/e1')?.dados).toMatchObject({
      resenha: 'Nova',
    })
  })

  it('com outra conta guardada, apaga os dados dela antes de descer os da nova', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    const outro = new ServidorFalso()
    const resumo = await sincronizar(celular, outro, 'conta-2', AGORA)

    expect(resumo).toMatchObject({ enviados: 0, primeira: true })
    expect(await celular.escutas.count()).toBe(0)
    expect(outro.linhas.size).toBe(0)
    expect((await celular.configuracoes.get('sincronizacao'))?.valor).toEqual({
      conta: 'conta-2',
      recebidoAte: undefined,
    })
  })
})

describe('limparDadosDoNavegador', () => {
  it('apaga as tabelas e o espelho, e guarda só o que é do aparelho', async () => {
    await celular.escutas.add(escuta('e1', '2026-12-20T10:00:00.000Z', 4))
    await celular.configuracoes.bulkPut([
      { chave: 'persistencia', valor: 'concedida' },
      { chave: 'sempreMostrarCritica', valor: true },
    ])
    await sincronizar(celular, servidor, 'conta-1', AGORA)

    await limparDadosDoNavegador(celular)

    expect(await celular.escutas.count()).toBe(0)
    expect(await celular.espelho.count()).toBe(0)
    expect(await celular.configuracoes.toArray()).toEqual([
      { chave: 'persistencia', valor: 'concedida' },
    ])
  })
})
