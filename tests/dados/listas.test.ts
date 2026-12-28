// As listas de faixas (histórias 40, 41 e 78; decisão 0025) e de discos
// (decisão 0065) no banco.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import { importarBackup } from '../../src/dados/backup'
import { lerBackup } from '../../src/dados/validarBackup'
import { TABELAS } from '../../src/dados/banco'
import { LIMITE_DE_DISCOS_NA_LISTA } from '../../src/dominio/colecoes'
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

describe('ligarRanking (decisão 0092)', () => {
  it('liga e desliga sem mexer no resto; recusa a lista que sumiu', async () => {
    const { lista } = await registro.criarLista('Calmas')
    await registro.ligarRanking(lista.id, true)
    const ligada = await banco.listas.get(lista.id)
    expect(ligada).toMatchObject({ nome: 'Calmas', ranking: true })
    expect(ligada?.alteradoEm).not.toBe(lista.alteradoEm)
    await registro.ligarRanking(lista.id, false)
    expect(await banco.listas.get(lista.id)).toEqual({
      ...lista,
      alteradoEm: expect.any(String),
    })
    await expect(registro.ligarRanking('sumiu', true)).rejects.toThrow(
      'Esta lista não existe mais.',
    )
  })

  it('desfazer o nome, depois, mantém o ranking', async () => {
    const id = await criar('A')
    const desfazer = await registro.renomearLista(id, 'B')
    await registro.ligarRanking(id, true)
    await desfazer()
    expect(await banco.listas.get(id)).toMatchObject({
      nome: 'A',
      ranking: true,
    })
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

describe('as listas de discos (decisão 0065)', () => {
  const disco = (albumId: string): RetratoDeAlbum => ({
    ...OK_COMPUTER,
    albumId,
    titulo: albumId,
  })
  const ids = async (listaId: string) =>
    (await banco.listas.get(listaId))?.discos?.map((d) => d.albumId)
  const criarCom = async (...discos: string[]) => {
    const { lista } = await registro.criarListaDeDiscos('Da vida')
    await registro.porDiscosNaLista(lista.id, discos.map(disco))
    return lista.id
  }

  it('um disco repetido fica onde está; desfazer volta o de antes', async () => {
    const id = await criarCom('a', 'b')
    const desfazer = await registro.porDiscosNaLista(id, [
      disco('a'),
      disco('c'),
    ])
    expect(await ids(id)).toEqual(['a', 'b', 'c'])
    await desfazer()
    expect(await ids(id)).toEqual(['a', 'b'])
  })

  it('o Desfazer volta só o que ele mudou, mesmo com outra mudança depois', async () => {
    const id = await criarCom('a', 'b')
    const desfazer = await registro.tirarDiscoDaLista(id, 'a')
    await registro.porDiscosNaLista(id, [disco('c')])
    await desfazer()
    expect(await ids(id)).toEqual(['a', 'b', 'c'])
    const nome = await registro.renomearLista(id, 'Outra')
    await registro.moverDiscoNaLista(id, 'c', 1)
    await nome()
    expect(await nomes()).toEqual(['Da vida'])
    expect(await ids(id)).toEqual(['a', 'c', 'b'])
  })

  it('leva o disco ao lugar e ignora um lugar que não existe', async () => {
    const id = await criarCom('a', 'b', 'c')
    await registro.moverDiscoNaLista(id, 'c', 0)
    expect(await ids(id)).toEqual(['c', 'a', 'b'])
    await registro.moverDiscoNaLista(id, 'a', -1)
    expect(await ids(id)).toEqual(['c', 'a', 'b'])
  })

  it('recusa acima do limite e numa lista de faixas', async () => {
    const id = await criarCom(
      ...Array.from({ length: LIMITE_DE_DISCOS_NA_LISTA }, (_, i) => `d${i}`),
    )
    await expect(
      registro.porDiscosNaLista(id, [disco('mais')]),
    ).rejects.toThrow('Uma lista tem até 300 discos.')
    await expect(
      registro.porDiscosNaLista(await criar('Faixas'), [disco('a')]),
    ).rejects.toThrow('Esta lista não existe mais.')
  })

  it('os retratos novos do MusicBrainz chegam à lista', async () => {
    const id = await criarCom('a', 'b')
    await registro.atualizarRetratos([{ ...disco('b'), titulo: 'Novo' }])
    expect((await banco.listas.get(id))?.discos?.map((d) => d.titulo)).toEqual([
      'a',
      'Novo',
    ])
  })

  it('vão e voltam no backup; um disco repetido é recusado', async () => {
    const id = await criarCom('a', 'b')
    const lista = (await banco.listas.get(id))!
    const arquivo = (listas: unknown[]) =>
      JSON.stringify({
        formato: 'discoteca-backup',
        versao: 1,
        exportadoEm: '2026-12-20T12:00:00.000Z',
        dados: {
          ...Object.fromEntries(TABELAS.map((t) => [t, []])),
          listas,
          configuracoes: [{ chave: 'vitrinePublica', valor: 'seguidos' }],
        },
      })
    const backup = lerBackup(arquivo([lista]))
    await banco.configuracoes.put({ chave: 'vitrinePublica', valor: 'ninguem' })
    await importarBackup(banco, backup)
    expect(await banco.listas.toArray()).toEqual([lista])
    // Importar não volta a mostrar os cinco discos.
    expect((await banco.configuracoes.get('vitrinePublica'))?.valor).toBe(
      'ninguem',
    )
    expect(() =>
      lerBackup(
        arquivo([{ ...lista, discos: [lista.discos![0], lista.discos![0]] }]),
      ),
    ).toThrow(/tabela listas, registro 1, campo discos/)
  })
})

describe('mudar a ordem das faixas (decisão 0090)', () => {
  it('faixas com a mesma hora também trocam, e a nova entra no fim', async () => {
    const { lista } = await registro.criarLista('Calmas')
    const criadoEm = '2026-12-28T10:00:00.000Z'
    const album = {
      albumId: 'd',
      titulo: 'D',
      artista: 'A',
      artistaId: 'a',
      ano: 2000,
    }
    await banco.itensLista.bulkAdd(
      ['1', '2', '3'].map((id) => ({
        id,
        listaId: lista.id,
        gravacaoId: `g${id}`,
        albumId: 'd',
        edicaoId: 'e',
        retrato: { titulo: id, posicao: `1.${id}`, album },
        criadoEm,
      })),
    )
    const ordem = async () =>
      (await banco.itensLista.where('listaId').equals(lista.id).toArray())
        .sort((a, b) => (a.criadoEm < b.criadoEm ? -1 : 1))
        .map((i) => i.id)
    await registro.moverFaixaNaLista(lista.id, '3', 0)
    expect(await ordem()).toEqual(['3', '1', '2'])
    await registro.moverFaixaNaLista(lista.id, '3', 1)
    expect(await ordem()).toEqual(['1', '3', '2'])
    // Um lugar que não existe não muda nada.
    await registro.moverFaixaNaLista(lista.id, '3', 9)
    expect(await ordem()).toEqual(['1', '3', '2'])
  })
})
