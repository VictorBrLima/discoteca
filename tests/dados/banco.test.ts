import { renderHook } from '@testing-library/react'
import Dexie from 'dexie'
import { createElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  BancoDoUsuario,
  TABELAS,
  type Escuta,
  type ItemDaBiblioteca,
  type RetratoDeAlbum,
} from '../../src/dados/banco'
import {
  ContextoBanco,
  ContextoRegistro,
  useBanco,
  useRegistro,
} from '../../src/dados/contextoBanco'
import { criarRegistro } from '../../src/dados/registro'

const OK_COMPUTER: RetratoDeAlbum = {
  albumId: 'b1392450-e666-3926-a536-22c65f834433',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
  ano: 1997,
}
const KID_A: RetratoDeAlbum = {
  ...OK_COMPUTER,
  albumId: 'b8048f24-c026-3398-b23a-b5e50716cbc7',
  titulo: 'Kid A',
  ano: 2000,
}
const AGORA = '2026-12-17T12:00:00.000Z'

let banco: BancoDoUsuario

beforeEach(() => {
  banco = new BancoDoUsuario('teste-banco')
})
afterEach(async () => {
  await banco.delete()
})

describe('BancoDoUsuario, versão 8', () => {
  it('tem as 11 tabelas da fase-1.md, os rankings da Fase 4, as trilhas da Fase 5 e os seguidos da Fase 6, as anotações das faixas e as jornadas próprias, e o espelho da Fase 8 e as faixas do Spotify da Fase 10 fora do backup', async () => {
    await banco.open()

    expect(banco.verno).toBe(8)
    const chaves = Object.fromEntries(
      banco.tables.map((t) => [t.name, t.schema.primKey.keyPath]),
    )
    expect(chaves).toEqual({
      escutas: 'id',
      jornadas: 'artistaId',
      biblioteca: 'albumId',
      favoritas: 'id',
      listas: 'id',
      itensLista: 'id',
      artistasQueroOuvir: 'artistaId',
      linksSpotify: 'edicaoId',
      revelacoes: 'alvo',
      buscasAbertas: 'id',
      configuracoes: 'chave',
      rankings: 'artistaId',
      trilhas: 'trilhaId',
      seguidos: 'artistaId',
      anotacoes: 'gravacaoId',
      jornadasProprias: 'id',
      espelho: 'id',
      faixasSpotify: 'gravacaoId',
    })
    expect([...TABELAS, 'espelho', 'faixasSpotify'].sort()).toEqual(
      Object.keys(chaves).sort(),
    )
  })

  it('um banco da versão 1 sobe para a 8 sem perder as escutas', async () => {
    const nome = `teste-migracao-${crypto.randomUUID()}`
    const antigo = new Dexie(nome)
    antigo.version(1).stores({ escutas: 'id, albumId, data' })
    await antigo.table('escutas').add({
      id: 'e1',
      albumId: OK_COMPUTER.albumId,
      data: '2026-01-01',
      retrato: OK_COMPUTER,
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    antigo.close()
    const novo = new BancoDoUsuario(nome)
    expect(await novo.escutas.count()).toBe(1)
    expect(await novo.rankings.count()).toBe(0)
    expect(await novo.trilhas.count()).toBe(0)
    expect(await novo.seguidos.count()).toBe(0)
    expect(await novo.espelho.count()).toBe(0)
    expect(await novo.faixasSpotify.count()).toBe(0)
    expect(await novo.anotacoes.count()).toBe(0)
    expect(await novo.jornadasProprias.count()).toBe(0)
    expect(novo.verno).toBe(8)
    await novo.delete()
  })

  it.each([6, 7])(
    'da versão %i para a 8, a sincronização recebe tudo de novo',
    async (versao) => {
      const nome = `teste-migracao-${crypto.randomUUID()}`
      const antigo = new Dexie(nome)
      antigo.version(versao).stores({ configuracoes: 'chave' })
      await antigo.table('configuracoes').bulkAdd([
        {
          chave: 'sincronizacao',
          valor: { conta: 'c1', recebidoAte: AGORA },
        },
        { chave: 'boasVindas', valor: true },
      ])
      antigo.close()
      const novo = new BancoDoUsuario(nome)
      expect(await novo.configuracoes.toArray()).toEqual([
        { chave: 'boasVindas', valor: true },
        { chave: 'sincronizacao', valor: { conta: 'c1' } },
      ])
      await novo.delete()
    },
  )

  it('acha as escutas de um disco pelo albumId', async () => {
    const escuta = (id: string, retrato: RetratoDeAlbum): Escuta => ({
      id,
      albumId: retrato.albumId,
      data: '2026-12-17',
      retrato,
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await banco.escutas.bulkAdd([
      escuta('e1', OK_COMPUTER),
      escuta('e2', KID_A),
      escuta('e3', OK_COMPUTER),
    ])

    const doDisco = await banco.escutas
      .where('albumId')
      .equals(OK_COMPUTER.albumId)
      .primaryKeys()
    expect(doDisco.sort()).toEqual(['e1', 'e3'])
  })

  it('acha os discos de um artista na biblioteca pelo retrato', async () => {
    const item = (retrato: RetratoDeAlbum): ItemDaBiblioteca => ({
      albumId: retrato.albumId,
      nota: 4.5,
      retrato,
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await banco.biblioteca.bulkAdd([
      item(OK_COMPUTER),
      item(KID_A),
      item({ ...OK_COMPUTER, albumId: 'outro', artistaId: 'outro-artista' }),
    ])

    const doArtista = await banco.biblioteca
      .where('retrato.artistaId')
      .equals(OK_COMPUTER.artistaId)
      .primaryKeys()
    expect(doArtista.sort()).toEqual(
      [OK_COMPUTER.albumId, KID_A.albumId].sort(),
    )
  })
})

describe('useBanco', () => {
  it('devolve o banco que o app forneceu', () => {
    const embrulho = ({ children }: { children: ReactNode }) =>
      createElement(ContextoBanco, { value: banco }, children)

    const { result } = renderHook(() => useBanco(), { wrapper: embrulho })

    expect(result.current).toBe(banco)
  })

  it('fora do app, avisa que precisa estar dentro de <App>', () => {
    expect(() => renderHook(() => useBanco())).toThrow(
      'useBanco precisa estar dentro de <App>.',
    )
  })
})

describe('useRegistro', () => {
  it('devolve o registro que o app forneceu', () => {
    const registro = criarRegistro(banco, { persistir: undefined })
    const embrulho = ({ children }: { children: ReactNode }) =>
      createElement(ContextoRegistro, { value: registro }, children)

    const { result } = renderHook(() => useRegistro(), { wrapper: embrulho })

    expect(result.current).toBe(registro)
  })

  it('fora do app, avisa que precisa estar dentro de <App>', () => {
    expect(() => renderHook(() => useRegistro())).toThrow(
      'useRegistro precisa estar dentro de <App>.',
    )
  })
})
