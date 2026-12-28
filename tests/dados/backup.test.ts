import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { exportarBackup, guardarUltimaExportacao } from '../../src/dados/backup'
import { lerBackup } from '../../src/dados/validarBackup'
import { BancoDoUsuario, TABELAS } from '../../src/dados/banco'

const RETRATO = {
  albumId: 'b1392450-e666-3926-a536-22c65f834433',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
  ano: 1997,
}
// 17 dez 2026, 23h30 no horário local: o nome usa o dia local.
const AGORA = new Date(2026, 11, 17, 23, 30)

let banco: BancoDoUsuario
beforeEach(() => {
  banco = new BancoDoUsuario('teste-backup')
})
afterEach(async () => {
  await banco.delete()
})

describe('exportarBackup', () => {
  it('leva uma cópia dos comentários, que a importação aceita', async () => {
    const comentario = {
      albumId: 'a',
      titulo: 'Kid A',
      artista: 'Radiohead',
      texto: 'Que disco.',
      resposta: false,
      criadoEm: AGORA.toISOString(),
    }
    const { conteudo } = await exportarBackup(banco, AGORA, [comentario])
    expect(JSON.parse(conteudo).comentarios).toEqual([comentario])
    expect(() => lerBackup(conteudo)).not.toThrow()
  })

  it('sem registros, todas as tabelas vazias, no formato da versão 1', async () => {
    const { nome, conteudo } = await exportarBackup(banco, AGORA)

    expect(nome).toBe('discoteca-backup-2026-12-17.json')
    const backup = JSON.parse(conteudo)
    expect(backup).toEqual({
      formato: 'discoteca-backup',
      versao: 1,
      exportadoEm: AGORA.toISOString(),
      dados: Object.fromEntries(TABELAS.map((t) => [t, []])),
    })
  })

  it('leva os registros de cada tabela, e só as tabelas do usuário', async () => {
    await banco.escutas.put({
      id: 'e1',
      albumId: RETRATO.albumId,
      data: '2026-12-01',
      nota: 4.5,
      resenha: 'Ainda me pega.',
      retrato: RETRATO,
      criadoEm: '2026-12-01T12:00:00.000Z',
      alteradoEm: '2026-12-01T12:00:00.000Z',
    })
    await banco.biblioteca.put({
      albumId: RETRATO.albumId,
      favorito: true,
      retrato: RETRATO,
      criadoEm: '2026-12-01T12:00:00.000Z',
      alteradoEm: '2026-12-01T12:00:00.000Z',
    })
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'concedida' })

    const { dados } = JSON.parse((await exportarBackup(banco, AGORA)).conteudo)

    expect(Object.keys(dados)).toEqual([...TABELAS])
    expect(dados.escutas).toEqual([
      expect.objectContaining({
        id: 'e1',
        nota: 4.5,
        resenha: 'Ainda me pega.',
      }),
    ])
    expect(dados.biblioteca).toEqual([
      expect.objectContaining({ albumId: RETRATO.albumId, favorito: true }),
    ])
    expect(dados.configuracoes).toEqual([
      { chave: 'persistencia', valor: 'concedida' },
    ])
  })

  it('a hora só vai para ultimaExportacao quando a tela confirma', async () => {
    const { exportadoEm } = await exportarBackup(banco, AGORA)
    expect(await banco.configuracoes.get('ultimaExportacao')).toBeUndefined()

    await guardarUltimaExportacao(banco, exportadoEm)

    expect(await banco.configuracoes.get('ultimaExportacao')).toEqual({
      chave: 'ultimaExportacao',
      valor: AGORA.toISOString(),
    })
  })
})
