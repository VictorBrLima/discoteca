import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'

const disco = (titulo: string, ano: number): RetratoDeAlbum => ({
  albumId: titulo,
  titulo,
  artista: 'Alguém',
  artistaId: 'a1',
  ano,
  data: String(ano),
})
const NO = disco('Nó na orelha', 2011)
const RAP = disco('Rap é Compromisso', 2000)
const DADOS = {
  nome: 'Rap',
  discos: [NO, RAP],
  ordem: 'propria',
  montada: true,
} as const
const dados = { ...DADOS, discos: [...DADOS.discos] }

let banco: BancoDoUsuario
let registro: Registro
let relogio: number

beforeEach(() => {
  relogio = Date.parse('2026-12-28T12:00:00.000Z')
  banco = new BancoDoUsuario(`teste-proprias-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, {
    persistir: undefined,
    agora: () => new Date((relogio += 1000)),
  })
})
afterEach(async () => {
  await banco.delete()
})
const guardada = (id: string) => banco.jornadasProprias.get(id)

describe('guardar uma jornada própria (decisão 0083)', () => {
  it('cria e depois edita a mesma', async () => {
    const { jornada } = await registro.guardarJornadaPropria(dados)
    await registro.guardarJornadaPropria(
      { ...dados, nome: 'Rap nacional' },
      jornada.id,
    )
    expect(await banco.jornadasProprias.count()).toBe(1)
    expect(await guardada(jornada.id)).toMatchObject({
      nome: 'Rap nacional',
      criadoEm: jornada.criadoEm,
      discos: [NO, RAP],
    })
  })

  it('recusa com a mensagem da tela, sem gravar nada', async () => {
    await expect(
      registro.guardarJornadaPropria({ ...dados, discos: [NO] }),
    ).rejects.toThrow('Escolha pelo menos dois discos.')
    expect(await banco.jornadasProprias.count()).toBe(0)
  })

  it('não recria a que outro aparelho apagou', async () => {
    await expect(
      registro.guardarJornadaPropria(dados, 'sumiu'),
    ).rejects.toThrow('Esta jornada não existe mais.')
    expect(await banco.jornadasProprias.count()).toBe(0)
  })

  it('o Desfazer da primeira edição não apaga a segunda', async () => {
    const { jornada } = await registro.guardarJornadaPropria(dados)
    const primeira = await registro.guardarJornadaPropria(
      { ...dados, nome: 'Um' },
      jornada.id,
    )
    const segunda = await registro.guardarJornadaPropria(
      { ...dados, nome: 'Dois' },
      jornada.id,
    )
    await primeira.desfazer()
    expect((await guardada(jornada.id))?.nome).toBe('Dois')
    await segunda.desfazer()
    expect((await guardada(jornada.id))?.nome).toBe('Um')
  })

  it('apagar deixa as escutas, e o Desfazer traz a jornada de volta', async () => {
    const { jornada } = await registro.guardarJornadaPropria(dados)
    await registro.registrarEscuta(NO, { data: '2026-12-01', nota: 4 })
    const desfazer = await registro.apagarJornadaPropria(jornada.id)
    expect(await guardada(jornada.id)).toBeUndefined()
    expect(await banco.escutas.count()).toBe(1)
    await desfazer()
    expect(await guardada(jornada.id)).toEqual(jornada)
  })

  it('uma data corrigida chega à jornada sem levar o motivo', async () => {
    const { jornada } = await registro.guardarJornadaPropria({
      ...dados,
      discos: [{ ...NO, motivo: 'Metade rap.' }, RAP],
    })
    await registro.atualizarRetratos([{ ...NO, data: '2011-04-25' }])
    expect((await guardada(jornada.id))?.discos).toEqual([
      { ...NO, data: '2011-04-25', motivo: 'Metade rap.' },
      RAP,
    ])
  })
})
