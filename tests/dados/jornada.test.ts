import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import { lerJornada, lerJornadas } from '../../src/dados/consultasDaJornada'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const HOJE = '2026-12-19'
const DISCOS = discosDaDiscografia(gruposDaRadiohead)
const PABLO_HONEY = 'cd76f76b-ff15-3784-a71d-4da3078a6851'
const THE_BENDS = 'b8048f24-c026-3398-b23a-b5e50716cbc7'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'

const retrato = (albumId: string): RetratoDeAlbum => ({
  albumId,
  titulo: DISCOS.find((d) => d.id === albumId)?.titulo ?? albumId,
  artista: 'Radiohead',
  artistaId: RADIOHEAD,
  ano: null,
})

let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  banco = new BancoDoUsuario('teste-jornada')
  let minutos = 0
  let ids = 0
  registro = criarRegistro(banco, {
    agora: () => new Date(2026, 11, 19, 15, minutos++),
    novoId: () => `id-${++ids}`,
    persistir: undefined,
  })
})
afterEach(async () => {
  await banco.delete()
})

const comecar = (modo: 'essencial' | 'completo' | 'arqueologo' = 'essencial') =>
  registro.comecarJornada({
    artistaId: RADIOHEAD,
    nome: 'Radiohead',
    modo,
    discos: DISCOS,
  })
const ouvir = (albumId: string) =>
  registro.registrarEscuta(retrato(albumId), { data: HOJE })
const ler = () => lerJornada(banco, RADIOHEAD, HOJE)
const proximo = async () => (await ler())?.proximo?.titulo

describe('começar a jornada (história 26)', () => {
  it('sem jornada, não há nada para ler', async () => {
    expect(await ler()).toBeNull()
    expect(await lerJornadas(banco, HOJE)).toEqual([])
  })

  it('o próximo é o disco de estúdio mais antigo, com a posição e o progresso', async () => {
    await comecar()
    expect(await ler()).toMatchObject({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      proximo: { id: PABLO_HONEY, titulo: 'Pablo Honey' },
      posicao: 1,
      ouvidos: 0,
      total: 9,
    })
  })

  it('escutas de antes da jornada contam', async () => {
    await ouvir(PABLO_HONEY)
    await comecar()
    expect(await ler()).toMatchObject({
      proximo: { id: THE_BENDS },
      posicao: 2,
      ouvidos: 1,
    })
  })

  it('começar de novo uma jornada que já existe não muda nada', async () => {
    await comecar('completo')
    await comecar('essencial')
    expect((await ler())?.modo).toBe('completo')
  })
})

describe('próximo disco sempre certo (história 29)', () => {
  it('registrar anda; desfazer volta', async () => {
    await comecar()
    const { desfazer } = await ouvir(PABLO_HONEY)
    expect(await proximo()).toBe('The Bends')
    await desfazer()
    expect(await proximo()).toBe('Pablo Honey')
  })

  it('pula o Abandonado, que continua no total', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    await registro.definirSituacao(retrato(THE_BENDS), 'abandonado')
    expect(await ler()).toMatchObject({
      proximo: { id: OK_COMPUTER },
      posicao: 3,
      ouvidos: 1,
      abandonados: 1,
      total: 9,
    })
    await registro.definirSituacao(retrato(THE_BENDS), undefined)
    expect(await proximo()).toBe('The Bends')
  })

  it('apagar a última escuta devolve o disco à jornada', async () => {
    await comecar()
    const { escuta } = await ouvir(PABLO_HONEY)
    await registro.apagarEscuta(escuta.id)
    expect(await proximo()).toBe('Pablo Honey')
  })

  it('tudo ouvido: sem próximo, e sem abandonados', async () => {
    await comecar()
    for (const d of DISCOS.filter((d) => d.tipo === 'estudio'))
      await ouvir(d.id)
    expect(await ler()).toMatchObject({
      proximo: null,
      posicao: null,
      ouvidos: 9,
      abandonados: 0,
    })
  })
})

describe('trocar de modo (história 27)', () => {
  it('muda o total e mantém as escutas', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    await registro.trocarModo(RADIOHEAD, 'arqueologo')
    const jornada = await ler()
    expect(jornada?.modo).toBe('arqueologo')
    expect(jornada?.total).toBeGreaterThan(9)
    expect(jornada?.ouvidos).toBe(1)
    expect(await banco.escutas.count()).toBe(1)
  })

  it('desfazer volta só o modo: a discografia relida no meio fica', async () => {
    await comecar()
    const antes = await banco.jornadas.get(RADIOHEAD)
    const desfazer = await registro.trocarModo(RADIOHEAD, 'completo')
    const relida = DISCOS.slice(0, 50)
    await registro.atualizarDiscosDaJornada(RADIOHEAD, 'Radiohead', relida)
    await desfazer()
    const depois = await banco.jornadas.get(RADIOHEAD)
    expect(depois?.modo).toBe('essencial')
    expect(depois?.alteradoEm).toBe(antes?.alteradoEm)
    expect(depois?.discos).toHaveLength(50)
  })

  it('desfazer não mexe numa jornada parada depois da troca', async () => {
    await comecar()
    const desfazer = await registro.trocarModo(RADIOHEAD, 'completo')
    await registro.pararJornada(RADIOHEAD)
    await desfazer()
    expect(await banco.jornadas.get(RADIOHEAD)).toBeUndefined()
  })
})

describe('parar a jornada (decisão 0021)', () => {
  it('apaga só a jornada; desfazer a devolve igual', async () => {
    await comecar('completo')
    await ouvir(PABLO_HONEY)
    const antes = await banco.jornadas.get(RADIOHEAD)
    const desfazer = await registro.pararJornada(RADIOHEAD)
    expect(await ler()).toBeNull()
    expect(await banco.escutas.count()).toBe(1)
    await desfazer()
    expect(await banco.jornadas.get(RADIOHEAD)).toEqual(antes)
  })

  it('começar de novo retoma o progresso', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    await registro.pararJornada(RADIOHEAD)
    await comecar()
    expect(await ler()).toMatchObject({ ouvidos: 1, posicao: 2 })
  })

  it('desfazer não troca uma jornada começada depois', async () => {
    await comecar('completo')
    const desfazer = await registro.pararJornada(RADIOHEAD)
    await comecar('essencial')
    await desfazer()
    expect((await ler())?.modo).toBe('essencial')
  })
})

describe('a lista de discos segue a discografia', () => {
  it('um disco novo entra na jornada que já existe', async () => {
    await registro.comecarJornada({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      discos: DISCOS.filter((d) => d.id !== THE_BENDS),
    })
    expect((await ler())?.total).toBe(8)
    await registro.atualizarDiscosDaJornada(RADIOHEAD, 'Radiohead', DISCOS)
    expect((await ler())?.total).toBe(9)
  })

  it('sem jornada, não cria nenhuma', async () => {
    await registro.atualizarDiscosDaJornada(RADIOHEAD, 'Radiohead', DISCOS)
    expect(await banco.jornadas.count()).toBe(0)
  })

  it('uma discografia que veio vazia não apaga a lista guardada', async () => {
    await comecar()
    await registro.atualizarDiscosDaJornada(RADIOHEAD, 'Radiohead', [])
    expect((await ler())?.total).toBe(9)
  })
})

describe('lerJornadas (história 80)', () => {
  it('a mexida por último vem primeiro, seja começo ou escuta', async () => {
    await comecar()
    await registro.comecarJornada({
      artistaId: 'outro',
      nome: 'Outro',
      modo: 'essencial',
      discos: [{ id: 'o1', titulo: 'O1', data: '2001', tipo: 'estudio' }],
    })
    const nomes = async () =>
      (await lerJornadas(banco, HOJE)).map((j) => j.nome)
    expect(await nomes()).toEqual(['Outro', 'Radiohead'])
    await ouvir(PABLO_HONEY)
    expect(await nomes()).toEqual(['Radiohead', 'Outro'])
  })
})
