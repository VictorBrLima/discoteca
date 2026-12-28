import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  adiarLembrete,
  exportarBackup,
  importarBackup,
  lembrarDoBackup,
  temRegistros,
} from '../../src/dados/backup'
import { BancoDoUsuario, TABELAS } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { BackupInvalido, lerBackup } from '../../src/dados/validarBackup'

const RETRATO = {
  albumId: 'b1392450-e666-3926-a536-22c65f834433',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
  ano: 1997,
  data: '1997-05-21',
}
const FAIXA = {
  gravacaoId: 'g1',
  albumId: RETRATO.albumId,
  edicaoId: 'ed1',
  retrato: { titulo: 'Airbag', posicao: '1.1', album: RETRATO },
}

let banco: BancoDoUsuario
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-importar-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await banco.delete()
})

/** Um registro de cada tabela, pelos caminhos do app. */
async function encher() {
  const r = criarRegistro(banco, { persistir: async () => true })
  await r.registrarEscuta(RETRATO, {
    data: '2026-12-01',
    nota: 4.5,
    resenha: 'Ainda me pega.',
  })
  await r.definirSituacao(RETRATO, 'ouvindo')
  await r.alternarFavorito(RETRATO)
  await r.comecarJornada({
    artistaId: RETRATO.artistaId,
    nome: 'Radiohead',
    modo: 'essencial',
    discos: [
      {
        id: RETRATO.albumId,
        titulo: 'OK Computer',
        data: null,
        tipo: 'estudio',
      },
    ],
  })
  await r.alternarArtistaQueroOuvir('bj', 'Björk')
  await r.guardarBuscaAberta('artista', 'bj', { nome: 'Björk', meta: '' })
  const quando = { criadoEm: '2026-12-01T12:00:00.000Z' }
  await banco.favoritas.add({ id: 'f1', ...FAIXA, ...quando })
  await banco.anotacoes.add({
    ...FAIXA,
    nota: 4.5,
    texto: 'Os sinos.',
    ...quando,
    alteradoEm: quando.criadoEm,
  })
  await banco.listas.add({
    id: 'l1',
    nome: 'L',
    ...quando,
    alteradoEm: quando.criadoEm,
  })
  await banco.itensLista.add({ id: 'i1', listaId: 'l1', ...FAIXA, ...quando })
  await banco.linksSpotify.add({
    edicaoId: 'ed1',
    albumId: RETRATO.albumId,
    url: 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
    ...quando,
  })
  await banco.revelacoes.add({ alvo: `disco:${RETRATO.albumId}`, ...quando })
  await banco.configuracoes.put({ chave: 'visaoDaBiblioteca', valor: 'lista' })
  await banco.rankings.put({
    artistaId: 'a1',
    ordem: ['d1', 'd2'],
    alteradoEm: '2026-12-01T12:00:00.000Z',
  })
  await banco.seguidos.put({
    artistaId: 'a1',
    nome: 'Radiohead',
    seguidoEm: '2026-12-01T12:00:00.000Z',
  })
  await r.guardarJornadaPropria({
    nome: 'Para começar',
    descricao: 'Dois discos.',
    discos: [
      { ...RETRATO, motivo: 'O mais famoso.' },
      { ...RETRATO, albumId: 'd2', ano: 1995 },
    ],
    ordem: 'propria',
    montada: true,
    fraseDaOrdem: 'do novo ao antigo',
  })
  await banco.trilhas.put({
    trilhaId: 'mpb',
    escondidos: ['d3'],
    comecadaEm: '2026-12-01T12:00:00.000Z',
    alteradoEm: '2026-12-01T12:00:00.000Z',
  })
}
const tudo = async () =>
  Object.fromEntries(
    await Promise.all(
      TABELAS.map(async (t) => [t, await banco.table(t).toArray()] as const),
    ),
  )

describe('importarBackup (histórias 85 e 86)', () => {
  it.each(['', '1997', '1997-??-21'])(
    'aceita a data como o MusicBrainz a escreve: "%s"',
    async (data) => {
      await encher()
      await banco.favoritas.update('f1', {
        'retrato.album.data': data,
      } as never)
      const { conteudo } = await exportarBackup(banco)
      expect(() => lerBackup(conteudo)).not.toThrow()
    },
  )

  it('aceita uma escuta sem data e o estudo do artista revelado', async () => {
    await encher()
    await banco.escutas.toCollection().modify((e) => {
      delete e.data
    })
    await banco.revelacoes.add({
      alvo: `estudo-artista:${RETRATO.artistaId}`,
      criadoEm: '2026-12-01T12:00:00.000Z',
    })
    const { conteudo } = await exportarBackup(banco)
    expect(() => lerBackup(conteudo)).not.toThrow()
  })

  it('uma revelação ou preferência já é algo que a importação apagaria', async () => {
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'recusada' })
    await adiarLembrete(banco)
    expect(await temRegistros(banco)).toBe(false)
    await banco.configuracoes.put({
      chave: 'sempreMostrarCritica',
      valor: true,
    })
    expect(await temRegistros(banco)).toBe(true)
    await banco.configuracoes.delete('sempreMostrarCritica')
    await banco.revelacoes.add({
      alvo: 'disco:d1',
      criadoEm: '2026-12-01T12:00:00.000Z',
    })
    expect(await temRegistros(banco)).toBe(true)
  })

  it('o "Depois" do arquivo não cala o lembrete daqui', async () => {
    await encher()
    await adiarLembrete(banco)
    const { conteudo } = await exportarBackup(banco)
    await banco.configuracoes.delete('lembreteAdiadoAte')
    await importarBackup(banco, lerBackup(conteudo))
    expect(await banco.configuracoes.get('lembreteAdiadoAte')).toBeUndefined()
  })

  it('um backup de antes da Fase 4, sem rankings, continua válido', async () => {
    await encher()
    const { conteudo } = await exportarBackup(banco)
    const antigo = JSON.parse(conteudo)
    delete antigo.dados.rankings
    const lido = lerBackup(JSON.stringify(antigo))
    expect(lido.dados.rankings).toEqual([])
  })

  it('um backup de antes da Fase 5, sem trilhas, continua válido', async () => {
    await encher()
    const { conteudo } = await exportarBackup(banco)
    const antigo = JSON.parse(conteudo)
    delete antigo.dados.trilhas
    const lido = lerBackup(JSON.stringify(antigo))
    expect(lido.dados.trilhas).toEqual([])
  })

  it('um backup de antes da Fase 6, sem seguidos, continua válido', async () => {
    await encher()
    const { conteudo } = await exportarBackup(banco)
    const antigo = JSON.parse(conteudo)
    delete antigo.dados.seguidos
    const lido = lerBackup(JSON.stringify(antigo))
    expect(lido.dados.seguidos).toEqual([])
  })

  it('um backup de antes das anotações das faixas continua válido', async () => {
    await encher()
    const { conteudo } = await exportarBackup(banco)
    const antigo = JSON.parse(conteudo)
    delete antigo.dados.anotacoes
    const lido = lerBackup(JSON.stringify(antigo))
    expect(lido.dados.anotacoes).toEqual([])
  })

  it('um backup de antes das jornadas próprias continua válido', async () => {
    await encher()
    const { conteudo } = await exportarBackup(banco)
    const antigo = JSON.parse(conteudo)
    delete antigo.dados.jornadasProprias
    const lido = lerBackup(JSON.stringify(antigo))
    expect(lido.dados.jornadasProprias).toEqual([])
  })

  it('a jornada começada pelo link de alguém volta com o crédito (0107)', async () => {
    await encher()
    const [jornada] = await banco.jornadasProprias.toArray()
    const de = { codigo: 'a1', autor: 'Bia' }
    await banco.jornadasProprias.update(jornada.id, { de })
    const lido = lerBackup((await exportarBackup(banco)).conteudo)
    expect(lido.dados.jornadasProprias[0]).toMatchObject({ de })
  })

  it('recusa uma jornada com o mesmo disco duas vezes', async () => {
    await encher()
    const { conteudo } = await exportarBackup(banco)
    const errado = JSON.parse(conteudo)
    const [jornada] = errado.dados.jornadasProprias
    jornada.discos.push(jornada.discos[0])
    expect(() => lerBackup(JSON.stringify(errado))).toThrow(
      /jornadasProprias, registro 1, campo discos/,
    )
  })

  it('exportar e importar, ida e volta: tudo igual', async () => {
    await encher()
    const antes = await tudo()
    for (const tabela of TABELAS) expect(antes[tabela]).not.toEqual([])
    const { conteudo, exportadoEm } = await exportarBackup(banco)
    for (const t of TABELAS) await banco.table(t).clear()

    await importarBackup(banco, lerBackup(conteudo))

    const depois = await tudo()
    expect({ ...depois, configuracoes: [] }).toEqual({
      ...antes,
      configuracoes: [],
    })
    expect((await banco.configuracoes.get('ultimaExportacao'))?.valor).toBe(
      exportadoEm,
    )
    expect((await banco.configuracoes.get('visaoDaBiblioteca'))?.valor).toBe(
      'lista',
    )
  })

  it('substitui: o que não está no backup sai; a resposta do navegador fica', async () => {
    const vazio = await exportarBackup(banco)
    await encher()
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'recusada' })
    await importarBackup(banco, lerBackup(vazio.conteudo))

    expect(await banco.escutas.count()).toBe(0)
    expect((await banco.configuracoes.get('persistencia'))?.valor).toBe(
      'recusada',
    )
    expect(await banco.configuracoes.get('visaoDaBiblioteca')).toBeUndefined()
  })

  it('os avisos de lançamento passam na conferência e ficam com o navegador (Fase 7)', async () => {
    const avisados = {
      conferidoEm: '2026-12-23T12:00:00.000Z',
      avisos: [
        {
          albumId: 'g1',
          titulo: 'Disco',
          artista: 'Gal Costa',
          artistaId: 'a1',
          data: '2026-12-20',
          achadoEm: '2026-12-23T12:00:00.000Z',
          vistoEm: '2026-12-23T13:00:00.000Z',
        },
      ],
    }
    await banco.configuracoes.bulkPut([
      { chave: 'lancamentosAvisados', valor: avisados },
      { chave: 'notificarLancamentos', valor: true },
    ])
    const { conteudo } = await exportarBackup(banco)
    await banco.configuracoes.put({
      chave: 'notificarLancamentos',
      valor: false,
    })
    await importarBackup(banco, lerBackup(conteudo))
    // A escolha feita neste navegador depois do backup é a que vale.
    expect((await banco.configuracoes.get('notificarLancamentos'))?.valor).toBe(
      false,
    )
  })

  it('uma falha no meio desfaz tudo', async () => {
    await encher()
    const antes = await tudo()
    const backup = lerBackup((await exportarBackup(banco)).conteudo)
    // Passaria só por um erro nosso: a última tabela não aceita o registro.
    backup.dados.configuracoes = [{ semChave: true }]
    await expect(importarBackup(banco, backup)).rejects.toThrow()
    expect(await tudo()).toEqual(antes)
  })
})

describe('lerBackup (história 85)', () => {
  /** O backup cheio, mudado antes de virar texto. */
  // O arquivo é estragado de propósito: aqui qualquer forma serve.
  // oxlint-disable-next-line typescript/no-explicit-any
  async function com(mudar: (backup: any) => void) {
    await encher()
    const backup = JSON.parse((await exportarBackup(banco)).conteudo)
    mudar(backup)
    return () => lerBackup(JSON.stringify(backup))
  }

  it.each([
    ['texto qualquer', 'olá'],
    ['outro JSON', '{"a":1}'],
    ['lista', '[]'],
    ['null', 'null'],
  ])('%s não é um backup', (_, conteudo) => {
    expect(() => lerBackup(conteudo)).toThrow(BackupInvalido)
    expect(() => lerBackup(conteudo)).toThrow(/não é um backup da Discoteca/)
  })

  it('versão desconhecida', async () => {
    expect(await com((b) => (b.versao = 2))).toThrow(/não conhece/)
  })

  it('tabela que falta, tabela desconhecida e registro repetido', async () => {
    expect(await com((b) => delete b.dados.listas)).toThrow(/tabela listas/)
    await banco.delete()
    await banco.open()
    expect(await com((b) => (b.dados.perfil = []))).toThrow(/não conhece/)
    await banco.delete()
    await banco.open()
    expect(await com((b) => b.dados.escutas.push(b.dados.escutas[0]))).toThrow(
      /escutas, registro 2, repetido/,
    )
  })

  // oxlint-disable-next-line typescript/no-explicit-any
  it.each<[string, (dados: any) => void, RegExp]>([
    ['nota fora da escala', (d) => (d.escutas[0].nota = 7), /campo nota/],
    [
      'dia que não existe',
      (d) => (d.escutas[0].data = '2026-02-30'),
      /campo data/,
    ],
    [
      'resenha que não é texto',
      (d) => (d.escutas[0].resenha = 281),
      /campo resenha/,
    ],
    [
      'retrato sem título',
      (d) => delete d.escutas[0].retrato.titulo,
      /campo retrato/,
    ],
    [
      'situação inventada',
      (d) => (d.biblioteca[0].situacao = 'ouvido'),
      /campo situacao/,
    ],
    [
      'tipo de disco inventado',
      (d) => (d.jornadas[0].discos[0].tipo = 'x'),
      /campo discos/,
    ],
    [
      'link que não é do Spotify',
      (d) => (d.linksSpotify[0].url = 'javascript:alert(1)'),
      /campo url/,
    ],
    [
      'id que sai do endereço',
      (d) => (d.favoritas[0].albumId = '../x'),
      /campo albumId/,
    ],
    [
      'configuração desconhecida',
      (d) => d.configuracoes.push({ chave: 'constructor', valor: 1 }),
      /campo valor/,
    ],
  ])('%s', async (_, mudar, mensagem) => {
    expect(await com((b) => mudar(b.dados))).toThrow(mensagem)
  })
})

describe('lembrarDoBackup (história 84)', () => {
  const HOJE = new Date('2026-12-21T12:00:00.000Z')
  const haDias = (dias: number) => new Date(+HOJE - dias * 24 * 60 * 60 * 1000)
  const escutar = (quando: Date) =>
    criarRegistro(banco, {
      persistir: undefined,
      agora: () => quando,
    }).registrarEscuta(RETRATO, { data: '2026-01-01' })
  const exportado = (quando: Date) =>
    banco.configuracoes.put({
      chave: 'ultimaExportacao',
      valor: quando.toISOString(),
    })
  const lembrar = () => lembrarDoBackup(banco, HOJE)

  it('sem registro, nunca', async () => {
    expect(await lembrar()).toBe(false)
  })

  it('mais de 30 dias da exportação, com registro novo desde então', async () => {
    await exportado(haDias(31))
    await escutar(haDias(40))
    expect(await lembrar()).toBe(false)
    await escutar(haDias(2))
    expect(await lembrar()).toBe(true)
    await exportado(haDias(29))
    expect(await lembrar()).toBe(false)
  })

  it('quem nunca exportou conta do primeiro registro', async () => {
    await escutar(haDias(10))
    expect(await lembrar()).toBe(false)
    await escutar(haDias(31))
    expect(await lembrar()).toBe(true)
  })

  it('Depois adia por 7 dias', async () => {
    await escutar(haDias(31))
    await adiarLembrete(banco, haDias(6))
    expect(await lembrar()).toBe(false)
    await adiarLembrete(banco, haDias(8))
    expect(await lembrar()).toBe(true)
  })
})
