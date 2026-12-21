// As listas de faixas no banco (histórias 40, 41 e 78; decisão 0025).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import {
  criarRegistro,
  type FaixaParaGuardar,
  type Registro,
} from '../../src/dados/registro'

const OK_COMPUTER: RetratoDeAlbum = {
  albumId: 'ok-computer',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'radiohead',
  ano: 1997,
}
const faixaDe = (gravacaoId: string): FaixaParaGuardar => ({
  gravacaoId,
  albumId: OK_COMPUTER.albumId,
  edicaoId: 'edicao-1997',
  retrato: { titulo: gravacaoId, posicao: '1.5', album: OK_COMPUTER },
})

let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  banco = new BancoDoUsuario('teste-listas')
  let minutos = 0
  registro = criarRegistro(banco, {
    agora: () => new Date(2026, 11, 20, 15, minutos++),
    persistir: undefined,
  })
})
afterEach(async () => {
  await banco.delete()
})

const nomes = async () => (await banco.listas.toArray()).map((l) => l.nome)
/** As gravações da lista, na ordem de inclusão. */
const faixasDe = async (listaId: string) =>
  (
    await banco.itensLista.where('listaId').equals(listaId).sortBy('criadoEm')
  ).map((i) => i.gravacaoId)
const criar = async (nome: string) => (await registro.criarLista(nome)).lista.id

describe('criarLista', () => {
  it('guarda o nome sem os espaços das pontas; desfazer apaga', async () => {
    const { lista, desfazer } = await registro.criarLista('  Para correr ')
    expect(await banco.listas.toArray()).toEqual([lista])
    expect(lista.nome).toBe('Para correr')
    await desfazer()
    expect(await banco.listas.count()).toBe(0)
  })

  it('com uma faixa, já a põe na lista; desfazer apaga as duas', async () => {
    const letDown = faixaDe('let-down')
    const { lista, desfazer } = await registro.criarLista('Calmas', letDown)
    expect(await banco.itensLista.toArray()).toEqual([
      expect.objectContaining({ ...letDown, listaId: lista.id }),
    ])
    // Pôr numa lista não registra nada no disco (história 51).
    expect(await banco.escutas.count()).toBe(0)
    expect(await banco.favoritas.count()).toBe(0)
    await desfazer()
    expect(await banco.listas.count()).toBe(0)
    expect(await banco.itensLista.count()).toBe(0)
  })

  it('aceita nome repetido; recusa vazio e mais de 60 caracteres', async () => {
    await criar('Calmas')
    await criar('Calmas')
    await expect(registro.criarLista('  ')).rejects.toThrow(
      'Dê um nome à lista.',
    )
    await expect(registro.criarLista('a'.repeat(61))).rejects.toThrow(
      'O nome da lista tem no máximo 60 caracteres.',
    )
    expect(await nomes()).toEqual(['Calmas', 'Calmas'])
  })

  it('desfazer não leva a faixa posta nem o nome dado depois', async () => {
    const comFaixa = await registro.criarLista('A')
    await registro.porNaLista(comFaixa.lista.id, faixaDe('lucky'))
    await comFaixa.desfazer()
    expect(await faixasDe(comFaixa.lista.id)).toEqual(['lucky'])
    expect(await nomes()).toEqual(['A'])

    const renomeada = await registro.criarLista('B')
    await registro.renomearLista(renomeada.lista.id, 'C')
    await renomeada.desfazer()
    expect((await nomes()).sort()).toEqual(['A', 'C'])
  })
})

describe('renomearLista', () => {
  it('troca o nome e a data de alteração; desfazer volta como era', async () => {
    const { lista } = await registro.criarLista('Calmas')
    const desfazer = await registro.renomearLista(lista.id, ' Bem calmas ')
    const renomeada = await banco.listas.get(lista.id)
    expect(renomeada).toMatchObject({
      nome: 'Bem calmas',
      criadoEm: lista.criadoEm,
    })
    expect(renomeada?.alteradoEm).not.toBe(lista.alteradoEm)
    await desfazer()
    expect(await banco.listas.get(lista.id)).toEqual(lista)
  })

  it('desfazer o nome mais antigo mantém o mais novo', async () => {
    const id = await criar('A')
    const desfazer = await registro.renomearLista(id, 'B')
    await registro.renomearLista(id, 'C')
    await desfazer()
    expect(await nomes()).toEqual(['C'])
  })

  it('recusa nome vazio e uma lista que não existe mais', async () => {
    const id = await criar('Calmas')
    await expect(registro.renomearLista(id, '')).rejects.toThrow(
      'Dê um nome à lista.',
    )
    await expect(registro.renomearLista('sumiu', 'X')).rejects.toThrow(
      'Esta lista não existe mais.',
    )
    expect(await nomes()).toEqual(['Calmas'])
  })
})

describe('porNaLista e tirarDaLista', () => {
  it('guarda na ordem de inclusão; a mesma faixa cabe em várias listas', async () => {
    const [a, b] = [await criar('A'), await criar('B')]
    await registro.porNaLista(a, faixaDe('lucky'))
    await registro.porNaLista(a, faixaDe('airbag'))
    const desfazer = await registro.porNaLista(b, faixaDe('lucky'))
    expect(await faixasDe(a)).toEqual(['lucky', 'airbag'])
    expect(await faixasDe(b)).toEqual(['lucky'])
    await desfazer()
    expect(await faixasDe(a)).toEqual(['lucky', 'airbag'])
    expect(await faixasDe(b)).toEqual([])
  })

  it('uma vez só em cada lista; o desfazer da repetida não tira nada', async () => {
    const id = await criar('A')
    await registro.porNaLista(id, faixaDe('lucky'))
    const desfazer = await registro.porNaLista(id, faixaDe('lucky'))
    expect(await faixasDe(id)).toEqual(['lucky'])
    await desfazer()
    expect(await faixasDe(id)).toEqual(['lucky'])
  })

  it('uma faixa vinda de um ♥ ganha o seu próprio id em cada lista', async () => {
    const [a, b] = [await criar('A'), await criar('B')]
    await registro.favoritarFaixa(faixaDe('lucky'))
    const [favorita] = await banco.favoritas.toArray()
    await registro.porNaLista(a, favorita)
    await registro.porNaLista(b, favorita)
    expect(await faixasDe(a)).toEqual(['lucky'])
    expect(await faixasDe(b)).toEqual(['lucky'])
    expect(await banco.itensLista.get(favorita.id)).toBeUndefined()
  })

  it('recusa uma lista apagada no meio, sem deixar faixa solta', async () => {
    await expect(
      registro.porNaLista('sumiu', faixaDe('lucky')),
    ).rejects.toThrow('Esta lista não existe mais.')
    expect(await banco.itensLista.count()).toBe(0)
  })

  it('tirar leva só os itens pedidos; desfazer devolve no mesmo lugar', async () => {
    const id = await criar('A')
    for (const g of ['lucky', 'airbag', 'electioneering'])
      await registro.porNaLista(id, faixaDe(g))
    const airbag = await banco.itensLista
      .where('gravacaoId')
      .equals('airbag')
      .first()
    const desfazer = await registro.tirarDaLista([airbag!.id])
    expect(await faixasDe(id)).toEqual(['lucky', 'electioneering'])
    await desfazer()
    expect(await faixasDe(id)).toEqual(['lucky', 'airbag', 'electioneering'])
  })

  it('desfazer o tirar não repete a faixa posta de novo', async () => {
    const id = await criar('A')
    await registro.porNaLista(id, faixaDe('lucky'))
    const [item] = await banco.itensLista.toArray()
    const desfazer = await registro.tirarDaLista([item.id])
    await registro.porNaLista(id, faixaDe('lucky'))
    await desfazer()
    expect(await faixasDe(id)).toEqual(['lucky'])
  })

  it('desfazer o tirar não deixa faixa solta de uma lista apagada', async () => {
    const id = await criar('A')
    await registro.porNaLista(id, faixaDe('lucky'))
    const [item] = await banco.itensLista.toArray()
    const desfazer = await registro.tirarDaLista([item.id])
    await registro.apagarLista(id)
    await desfazer()
    expect(await banco.itensLista.count()).toBe(0)
  })
})

describe('apagarLista', () => {
  it('leva as faixas dela e deixa as outras; desfazer devolve tudo', async () => {
    const [a, b] = [await criar('A'), await criar('B')]
    await registro.porNaLista(a, faixaDe('lucky'))
    await registro.porNaLista(a, faixaDe('airbag'))
    await registro.porNaLista(b, faixaDe('lucky'))
    const antes = await banco.listas.get(a)

    const desfazer = await registro.apagarLista(a)
    expect(await nomes()).toEqual(['B'])
    expect(await banco.itensLista.count()).toBe(1)
    expect(await faixasDe(b)).toEqual(['lucky'])

    await desfazer()
    expect(await banco.listas.get(a)).toEqual(antes)
    expect(await faixasDe(a)).toEqual(['lucky', 'airbag'])
  })
})

describe('atualizarRetratos nas listas', () => {
  it('completa a data do disco e mantém a faixa e os outros discos', async () => {
    const id = await criar('A')
    await registro.porNaLista(id, faixaDe('lucky'))
    const kidA = { ...OK_COMPUTER, albumId: 'kid-a', titulo: 'Kid A' }
    await registro.porNaLista(id, {
      ...faixaDe('idioteque'),
      albumId: kidA.albumId,
      retrato: { titulo: 'idioteque', posicao: '1.8', album: kidA },
    })

    const comData = { ...OK_COMPUTER, data: '1997-05-21' }
    await registro.atualizarRetratos([comData])

    const itens = await banco.itensLista.orderBy('gravacaoId').toArray()
    expect(itens.map((i) => i.retrato)).toEqual([
      { titulo: 'idioteque', posicao: '1.8', album: kidA },
      { titulo: 'lucky', posicao: '1.5', album: comData },
    ])
  })
})
