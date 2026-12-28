import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import {
  criarRegistro,
  LIMITE_DE_BUSCAS_ABERTAS,
  type Registro,
} from '../../src/dados/registro'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const OK_COMPUTER: RetratoDeAlbum = {
  albumId: 'b1392450-e666-3926-a536-22c65f834433',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: RADIOHEAD,
  ano: 1997,
}

let banco: BancoDoUsuario
let registro: Registro
let persistir: ReturnType<typeof vi.fn<() => Promise<boolean>>>

beforeEach(() => {
  banco = new BancoDoUsuario('teste-registro')
  persistir = vi.fn(() => Promise.resolve(true))
  // Um minuto a mais a cada leitura do relógio, a partir de 17 dez 2026, 15h.
  let minutos = 0
  let ids = 0
  registro = criarRegistro(banco, {
    agora: () => new Date(2026, 11, 17, 15, minutos++),
    novoId: () => `id-${++ids}`,
    persistir,
  })
})
afterEach(async () => {
  await banco.delete()
})

const suaNota = async () =>
  (await banco.biblioteca.get(OK_COMPUTER.albumId))?.nota

describe('registrarEscuta', () => {
  it('grava o dia, a nota, a resenha e o retrato; desfazer apaga a escuta', async () => {
    const { escuta, desfazer } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
      nota: 4.5,
      resenha: 'Paranoid Android ainda assusta.',
    })

    expect(await banco.escutas.get(escuta.id)).toMatchObject({
      albumId: OK_COMPUTER.albumId,
      data: '2026-12-17',
      nota: 4.5,
      resenha: 'Paranoid Android ainda assusta.',
      retrato: OK_COMPUTER,
    })
    await desfazer()
    expect(await banco.escutas.count()).toBe(0)
  })

  it('escuta sem nota e sem resenha é válida e não guarda os campos', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-10',
    })

    const gravada = await banco.escutas.get(escuta.id)
    expect(gravada).not.toHaveProperty('nota')
    expect(gravada).not.toHaveProperty('resenha')
    expect(await suaNota()).toBeUndefined()
  })

  it('sem data, é um disco já conhecido: a nota de um dia certo vale mais', async () => {
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-01', nota: 4 })
    const { escuta, suaNota: mudou } = await registro.registrarEscuta(
      OK_COMPUTER,
      { nota: 2 },
    )
    expect(await banco.escutas.get(escuta.id)).not.toHaveProperty('data')
    expect(mudou).toBeUndefined()
    expect(await suaNota()).toBe(4)
  })

  it('registrarConhecidos pula o que já tem escuta e desfaz de uma vez', async () => {
    const kidA = { ...OK_COMPUTER, albumId: 'kid-a', titulo: 'Kid A' }
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-01' })
    const { quantos, desfazer } = await registro.registrarConhecidos([
      { retrato: OK_COMPUTER, nota: 3 },
      { retrato: kidA, nota: 4.5 },
    ])
    expect(quantos).toBe(1)
    expect((await banco.biblioteca.get('kid-a'))?.nota).toBe(4.5)
    expect(await suaNota()).toBeUndefined()

    await desfazer()
    expect(await banco.escutas.count()).toBe(1)
    expect(await banco.biblioteca.count()).toBe(0)
  })

  it('trazerDiscos não muda nada do que já está aqui', async () => {
    const outro = (albumId: string) => ({ ...OK_COMPUTER, albumId })
    await registro.darNota(OK_COMPUTER, 2)
    await registro.registrarEscuta(outro('ouvido'), { data: '2026-12-01' })
    await registro.definirSituacao(outro('ouvindo'), 'ouvindo')
    const { ouvidos, queroOuvir, desfazer } = await registro.trazerDiscos(
      [
        { retrato: OK_COMPUTER, nota: 5, resenha: 'Imenso.' },
        { retrato: outro('ouvido'), nota: 1 },
        { retrato: outro('novo'), nota: 4 },
      ],
      [outro('ouvido'), outro('ouvindo'), outro('desejo')],
    )
    expect({ ouvidos, queroOuvir }).toEqual({ ouvidos: 2, queroOuvir: 1 })
    expect(await suaNota()).toBe(2)
    expect((await banco.biblioteca.get('novo'))?.nota).toBe(4)
    expect((await banco.biblioteca.get('ouvindo'))?.situacao).toBe('ouvindo')
    expect((await banco.biblioteca.get('desejo'))?.situacao).toBe('quero-ouvir')

    // A escuta que a pessoa mudou antes de desfazer fica, com a nota.
    const doNovo = (await banco.escutas.where({ albumId: 'novo' }).first())!
    await registro.editarEscuta(doNovo.id, { data: '2026-12-02', nota: 4 })
    await desfazer()
    expect(await banco.escutas.count()).toBe(2)
    expect((await banco.biblioteca.get('novo'))?.nota).toBe(4)
    expect(await suaNota()).toBe(2)
    expect(await banco.biblioteca.get('desejo')).toBeUndefined()
  })

  it('a mais recente com nota atualiza Sua nota; desfazer volta as duas', async () => {
    await registro.darNota(OK_COMPUTER, 3)
    const { desfazer } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
      nota: 0.5,
    })

    expect(await suaNota()).toBe(0.5)
    await desfazer()
    expect(await suaNota()).toBe(3)
    expect(await banco.escutas.count()).toBe(0)
  })

  it('diz a nova Sua nota só quando a escuta a mudou', async () => {
    const registrar = async (data: string, nota?: 0.5 | 3 | 4) =>
      (await registro.registrarEscuta(OK_COMPUTER, { data, nota })).suaNota

    expect(await registrar('2026-12-10', 3)).toBe(3)
    expect(await registrar('2026-12-11', 3)).toBeUndefined()
    expect(await registrar('2026-12-12')).toBeUndefined()
    expect(await registrar('2026-12-01', 4)).toBeUndefined()
    expect(await registrar('2026-12-13', 0.5)).toBe(0.5)
  })

  it('uma escuta antiga registrada agora não muda Sua nota', async () => {
    await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-16',
      nota: 4,
    })
    await registro.registrarEscuta(OK_COMPUTER, {
      data: '2025-03-01',
      nota: 1,
    })

    expect(await suaNota()).toBe(4)
  })

  it('recusa dia futuro, e nota fora das meias estrelas, sem gravar', async () => {
    await expect(
      registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-18' }),
    ).rejects.toThrow('A data da escuta não pode ser no futuro.')
    await expect(
      registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-17', nota: 3.2 }),
    ).rejects.toThrow('A nota vai de 0,5 a 5, em meias estrelas.')

    expect(await banco.escutas.count()).toBe(0)
  })

  it('a resenha não tem limite de tamanho (decisão 0058)', async () => {
    const resenha = 'a'.repeat(20_000)
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-17', resenha })
    expect((await banco.escutas.toArray())[0].resenha).toBe(resenha)
  })
})

describe('editarEscuta e apagarEscuta', () => {
  it('editar muda os campos e a data de alteração; desfazer volta como era', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-15',
      nota: 3,
      resenha: 'Frio.',
    })

    const { desfazer, suaNota: nova } = await registro.editarEscuta(escuta.id, {
      data: '2026-12-14',
      nota: 4,
    })
    expect(nova).toBe(4)

    const editada = await banco.escutas.get(escuta.id)
    expect(editada).toMatchObject({ data: '2026-12-14', nota: 4 })
    expect(editada).not.toHaveProperty('resenha')
    expect(editada!.alteradoEm > escuta.alteradoEm).toBe(true)
    expect(editada!.criadoEm).toBe(escuta.criadoEm)
    expect(await suaNota()).toBe(4)
    await desfazer()
    expect(await banco.escutas.get(escuta.id)).toEqual(escuta)
    expect(await suaNota()).toBe(3)
  })

  it('a escuta com o 0 antigo se edita sem perder a nota; outra não vira 0', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-15',
      nota: 3,
    })
    const comZero = { data: '2026-12-15', nota: 0, resenha: 'Frio.' }
    await expect(registro.editarEscuta(escuta.id, comZero)).rejects.toThrow(
      'A nota vai de 0,5 a 5, em meias estrelas.',
    )

    await banco.escutas.update(escuta.id, { nota: 0 })
    await registro.editarEscuta(escuta.id, comZero)
    expect(await banco.escutas.get(escuta.id)).toMatchObject(comZero)
  })

  it('editar uma escuta apagada no meio do caminho não a traz de volta', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
    })
    await registro.apagarEscuta(escuta.id)
    // Outra aba apagou a escuta logo depois da primeira leitura.
    vi.spyOn(banco.escutas, 'get').mockImplementationOnce((() =>
      Promise.resolve(escuta)) as never)

    await expect(
      registro.editarEscuta(escuta.id, { data: '2026-12-16' }),
    ).rejects.toThrow('Esta escuta não existe mais.')
    expect(await banco.escutas.count()).toBe(0)
  })

  it('apagar a escuta não mexe em Sua nota; desfazer devolve a escuta', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
      nota: 5,
    })

    const desfazer = await registro.apagarEscuta(escuta.id)

    expect(await banco.escutas.count()).toBe(0)
    expect(await suaNota()).toBe(5)
    await desfazer()
    expect(await banco.escutas.get(escuta.id)).toEqual(escuta)
  })
})

describe('definirSituacao', () => {
  it('guarda, troca e tira a situação, sem criar escuta; desfazer volta', async () => {
    await registro.definirSituacao(OK_COMPUTER, 'quero-ouvir')
    const desfazer = await registro.definirSituacao(OK_COMPUTER, 'abandonado')

    expect(await banco.biblioteca.get(OK_COMPUTER.albumId)).toMatchObject({
      situacao: 'abandonado',
      retrato: OK_COMPUTER,
    })
    await desfazer()
    expect((await banco.biblioteca.get(OK_COMPUTER.albumId))?.situacao).toBe(
      'quero-ouvir',
    )
    expect(await banco.escutas.count()).toBe(0)
  })

  it('tirar a única marca do álbum o tira da biblioteca', async () => {
    await registro.definirSituacao(OK_COMPUTER, 'ouvindo')

    await registro.definirSituacao(OK_COMPUTER, undefined)

    expect(await banco.biblioteca.count()).toBe(0)
  })
})

describe('alternarFavorito', () => {
  it('liga e desliga o ♥, sem escuta nem situação; desfazer volta', async () => {
    const ligado = await registro.alternarFavorito(OK_COMPUTER)

    expect(ligado.favorito).toBe(true)
    expect(await banco.biblioteca.get(OK_COMPUTER.albumId)).toMatchObject({
      favorito: true,
    })
    expect(await banco.escutas.count()).toBe(0)

    const desligado = await registro.alternarFavorito(OK_COMPUTER)
    expect(desligado.favorito).toBe(false)
    expect(await banco.biblioteca.count()).toBe(0)

    await desligado.desfazer()
    expect((await banco.biblioteca.get(OK_COMPUTER.albumId))?.favorito).toBe(
      true,
    )
  })
})

describe('darNota', () => {
  it('guarda Sua nota sem marcar como ouvido; desfazer volta', async () => {
    await registro.darNota(OK_COMPUTER, 4)
    const desfazer = await registro.darNota(OK_COMPUTER, 0.5)

    expect(await suaNota()).toBe(0.5)
    expect(await banco.escutas.count()).toBe(0)
    await desfazer()
    expect(await suaNota()).toBe(4)
  })

  it('tirar a nota deixa o álbum sem nota, e sem outra marca sai da biblioteca', async () => {
    await registro.darNota(OK_COMPUTER, 2.5)

    await registro.darNota(OK_COMPUTER, undefined)

    expect(await banco.biblioteca.count()).toBe(0)
  })

  it('recusa nota fora das meias estrelas', async () => {
    await expect(registro.darNota(OK_COMPUTER, 6)).rejects.toThrow(
      'A nota vai de 0,5 a 5, em meias estrelas.',
    )
  })
})

describe('uma nota só até a primeira reescuta (decisão 0082)', () => {
  const notasDasEscutas = async () =>
    (await banco.escutas.orderBy('data').toArray()).map((e) => e.nota)

  it('mudar Sua nota muda a da única escuta; desfazer volta as duas', async () => {
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-01', nota: 4 })
    const desfazer = await registro.darNota(OK_COMPUTER, 5)
    expect(await notasDasEscutas()).toEqual([5])

    await desfazer()
    expect(await notasDasEscutas()).toEqual([4])
    expect(await suaNota()).toBe(4)
  })

  it('a escuta sem nota ganha a que se dá depois, e tirar a nota tira as duas', async () => {
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-01' })
    await registro.darNota(OK_COMPUTER, 3)
    expect(await notasDasEscutas()).toEqual([3])
    await registro.darNota(OK_COMPUTER, undefined)
    expect(await notasDasEscutas()).toEqual([undefined])
  })

  it('depois da reescuta, a nota de cada dia fica', async () => {
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-01', nota: 4 })
    await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-10', nota: 3 })
    await registro.darNota(OK_COMPUTER, 5)
    expect(await notasDasEscutas()).toEqual([4, 3])
  })

  it('uma escuta antiga com nota diferente de Sua nota não é reescrita', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-01',
      nota: 4,
    })
    // Como ficava antes da 0082: só Sua nota mudava.
    await banco.biblioteca.update(escuta.albumId, { nota: 2 })
    await registro.darNota(OK_COMPUTER, 5)
    expect(await notasDasEscutas()).toEqual([4])
    expect(await suaNota()).toBe(5)
  })

  it('tirar a nota no diálogo tira Sua nota; desfazer a devolve', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-01',
      nota: 4,
    })
    const { desfazer } = await registro.editarEscuta(escuta.id, {
      data: '2026-12-01',
      tiraSuaNota: true,
    })
    expect(await notasDasEscutas()).toEqual([undefined])
    expect(await suaNota()).toBeUndefined()
    await desfazer()
    expect(await notasDasEscutas()).toEqual([4])
    expect(await suaNota()).toBe(4)
  })
})

describe('dois Desfazer abertos no mesmo disco', () => {
  it('desfazer o mais antigo não leva a ação mais nova', async () => {
    const desfazerNota = await registro.darNota(OK_COMPUTER, 4)
    const { desfazer: desfazerCoracao } =
      await registro.alternarFavorito(OK_COMPUTER)

    await desfazerNota()
    const item = await banco.biblioteca.get(OK_COMPUTER.albumId)
    expect(item).toMatchObject({ favorito: true })
    expect(item).not.toHaveProperty('nota')

    await desfazerCoracao()
    expect(await banco.biblioteca.count()).toBe(0)
  })

  it('desfazer o mais novo e depois o mais antigo volta ao começo', async () => {
    await registro.definirSituacao(OK_COMPUTER, 'ouvindo')
    const antes = await banco.biblioteca.get(OK_COMPUTER.albumId)
    const desfazerNota = await registro.darNota(OK_COMPUTER, 4)
    const { desfazer: desfazerCoracao } =
      await registro.alternarFavorito(OK_COMPUTER)

    await desfazerCoracao()
    await desfazerNota()

    expect(await banco.biblioteca.get(OK_COMPUTER.albumId)).toEqual(antes)
  })

  it('desfazer uma escuta mantém a nota dada depois dela', async () => {
    const { desfazer } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
      nota: 3,
    })
    await registro.darNota(OK_COMPUTER, 5)

    await desfazer()

    expect(await banco.escutas.count()).toBe(0)
    expect(await suaNota()).toBe(5)
  })

  it('desfazer a edição da escuta volta a resenha e mantém a nota dada depois', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
      nota: 3,
      resenha: 'Antes.',
    })
    const { desfazer } = await registro.editarEscuta(escuta.id, {
      data: '2026-12-17',
      nota: 3,
      resenha: 'Depois.',
    })
    const desfazerNota = await registro.darNota(OK_COMPUTER, 5)

    await desfazer()
    expect(await banco.escutas.get(escuta.id)).toMatchObject({
      nota: 5,
      resenha: 'Antes.',
    })

    await desfazerNota()
    expect(await banco.escutas.get(escuta.id)).toMatchObject({
      nota: 3,
      resenha: 'Antes.',
    })
    expect(await suaNota()).toBe(3)
  })

  it('desfazer o registro não apaga a escuta editada depois', async () => {
    const { escuta, desfazer } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
    })
    await registro.editarEscuta(escuta.id, { data: '2026-12-16' })

    await desfazer()

    expect(await banco.escutas.get(escuta.id)).toMatchObject({
      data: '2026-12-16',
    })
  })
})

describe('alternarArtistaQueroOuvir', () => {
  it('marca e desmarca o artista; desfazer volta', async () => {
    const marcado = await registro.alternarArtistaQueroOuvir(
      RADIOHEAD,
      'Radiohead',
    )

    expect(marcado.marcado).toBe(true)
    expect(await banco.artistasQueroOuvir.get(RADIOHEAD)).toMatchObject({
      retrato: 'Radiohead',
    })
    await marcado.desfazer()
    expect(await banco.artistasQueroOuvir.count()).toBe(0)
  })
})

describe('armazenamento persistente', () => {
  it('é pedido na primeira gravação, uma vez só, e o resultado fica guardado', async () => {
    await registro.darNota(OK_COMPUTER, 4)
    await registro.alternarFavorito(OK_COMPUTER)

    await vi.waitFor(async () =>
      expect(await banco.configuracoes.get('persistencia')).toEqual({
        chave: 'persistencia',
        valor: 'concedida',
      }),
    )
    expect(persistir).toHaveBeenCalledTimes(1)
  })

  it('a gravação não espera a resposta do navegador', async () => {
    // O Firefox pergunta à pessoa: a promessa fica pendente até ela responder.
    persistir.mockReturnValue(new Promise(() => {}))

    const resposta = await Promise.race([
      registro.darNota(OK_COMPUTER, 4).then(() => 'gravou'),
      new Promise((r) => setTimeout(r, 500, 'parada')),
    ])

    expect(resposta).toBe('gravou')
  })

  it('se guardar a resposta falha, a gravação vale e a próxima tenta de novo', async () => {
    vi.spyOn(banco.configuracoes, 'put').mockImplementationOnce((() =>
      Promise.reject(new Error('sem espaço'))) as never)

    await registro.darNota(OK_COMPUTER, 4)
    await vi.waitFor(() =>
      expect(banco.configuracoes.put).toHaveBeenCalledOnce(),
    )
    await registro.alternarFavorito(OK_COMPUTER)

    expect(await banco.biblioteca.get(OK_COMPUTER.albumId)).toMatchObject({
      nota: 4,
      favorito: true,
    })
    await vi.waitFor(async () =>
      expect((await banco.configuracoes.get('persistencia'))?.valor).toBe(
        'concedida',
      ),
    )
  })

  it('recusado, fica guardado como recusado', async () => {
    persistir.mockResolvedValue(false)

    await registro.darNota(OK_COMPUTER, 4)

    await vi.waitFor(async () =>
      expect((await banco.configuracoes.get('persistencia'))?.valor).toBe(
        'recusada',
      ),
    )
  })

  it('sem a API no navegador, fica guardado como indisponível', async () => {
    const semApi = criarRegistro(banco, { persistir: undefined })

    await semApi.darNota(OK_COMPUTER, 4)

    await vi.waitFor(async () =>
      expect((await banco.configuracoes.get('persistencia'))?.valor).toBe(
        'indisponivel',
      ),
    )
  })
})

describe('atualizarRetratos', () => {
  it('troca o retrato das escutas e da biblioteca, sem criar registros', async () => {
    const { escuta } = await registro.registrarEscuta(OK_COMPUTER, {
      data: '2026-12-17',
    })
    await registro.darNota(OK_COMPUTER, 4)
    const novo = { ...OK_COMPUTER, titulo: 'OK Computer (corrigido)' }

    await registro.atualizarRetratos([
      novo,
      { ...OK_COMPUTER, albumId: 'sem-registro' },
    ])

    expect((await banco.escutas.get(escuta.id))?.retrato).toEqual(novo)
    expect((await banco.biblioteca.get(OK_COMPUTER.albumId))?.retrato).toEqual(
      novo,
    )
    expect(await banco.biblioteca.count()).toBe(1)
  })
})

describe('guardarBuscaAberta', () => {
  const RETRATO = { nome: 'Radiohead', meta: 'Reino Unido • Banda' }

  it('guarda o resultado aberto com o retrato e a hora', async () => {
    await registro.guardarBuscaAberta('artista', RADIOHEAD, RETRATO)

    expect(await banco.buscasAbertas.toArray()).toEqual([
      {
        id: 'id-1',
        tipo: 'artista',
        alvoId: RADIOHEAD,
        retrato: RETRATO,
        criadoEm: new Date(2026, 11, 17, 15, 0).toISOString(),
      },
    ])
  })

  it('abrir de novo o mesmo resultado troca o registro, sem repetir', async () => {
    await registro.guardarBuscaAberta('artista', RADIOHEAD, RETRATO)
    await registro.guardarBuscaAberta('artista', RADIOHEAD, {
      ...RETRATO,
      foto: 'Radiohead.jpg',
    })

    const abertas = await banco.buscasAbertas.toArray()
    expect(abertas).toHaveLength(1)
    expect(abertas[0]).toMatchObject({
      id: 'id-2',
      retrato: { foto: 'Radiohead.jpg' },
    })
  })

  it(`lembra só os ${LIMITE_DE_BUSCAS_ABERTAS} mais recentes`, async () => {
    for (let i = 0; i <= LIMITE_DE_BUSCAS_ABERTAS; i++)
      await registro.guardarBuscaAberta('album', `disco-${i}`, {
        nome: `Disco ${i}`,
        meta: '',
      })

    expect(await banco.buscasAbertas.count()).toBe(LIMITE_DE_BUSCAS_ABERTAS)
    expect(
      await banco.buscasAbertas.where('alvoId').equals('disco-0').count(),
    ).toBe(0)
  })
})

const faixaDe = (gravacaoId: string, titulo: string) => ({
  gravacaoId,
  albumId: OK_COMPUTER.albumId,
  edicaoId: 'edicao-1997',
  retrato: { titulo, posicao: '5', album: OK_COMPUTER },
})
const comCoracao = async () =>
  (await banco.favoritas.toArray()).map((f) => f.gravacaoId).sort()

describe('♥ da faixa (história 38)', () => {
  it('guarda a gravação com o álbum, a edição e o retrato; desfazer tira', async () => {
    const letDown = faixaDe('let-down', 'Let Down')
    const desfazer = await registro.favoritarFaixa(letDown)

    expect(await banco.favoritas.toArray()).toEqual([
      expect.objectContaining(letDown),
    ])
    // Dar ♥ a uma faixa não registra nada no disco (história 51).
    expect(await banco.escutas.count()).toBe(0)
    expect(await banco.biblioteca.count()).toBe(0)
    await desfazer()
    expect(await banco.favoritas.count()).toBe(0)
  })

  it('dar ♥ duas vezes à mesma gravação guarda um só', async () => {
    await registro.favoritarFaixa(faixaDe('let-down', 'Let Down'))
    const desfazer = await registro.favoritarFaixa({
      ...faixaDe('let-down', 'Let Down'),
      edicaoId: 'edicao-2017',
    })

    expect(await comCoracao()).toEqual(['let-down'])
    // O segundo toque não mudou nada, então o desfazer dele também não.
    await desfazer()
    expect(await comCoracao()).toEqual(['let-down'])
  })

  it('tirar leva todos os ♥ da faixa; desfazer devolve como eram', async () => {
    await registro.favoritarFaixa(faixaDe('antiga', 'Airbag'))
    await registro.favoritarFaixa(faixaDe('nova', 'Airbag'))
    await registro.favoritarFaixa(faixaDe('lucky', 'Lucky'))
    const antes = await banco.favoritas.orderBy('id').toArray()

    const desfazer = await registro.desfavoritarFaixa([
      antes[0].id,
      antes[1].id,
    ])
    expect(await comCoracao()).toEqual(['lucky'])
    await desfazer()
    expect(await banco.favoritas.orderBy('id').toArray()).toEqual(antes)
  })

  it('desfazer depois de dar o ♥ de novo não repete a faixa', async () => {
    const letDown = faixaDe('let-down', 'Let Down')
    await registro.favoritarFaixa(letDown)
    const [{ id }] = await banco.favoritas.toArray()
    const desfazer = await registro.desfavoritarFaixa([id])
    await registro.favoritarFaixa(letDown)

    await desfazer()
    expect(await comCoracao()).toEqual(['let-down'])
  })
})

describe('preferirEdicao (história 35)', () => {
  it('guarda a edição sem mexer nas outras marcas; a original tira a escolha', async () => {
    await registro.darNota(OK_COMPUTER, 4)
    await registro.preferirEdicao(OK_COMPUTER, 'oknotok')
    expect(await banco.biblioteca.get(OK_COMPUTER.albumId)).toMatchObject({
      nota: 4,
      edicaoPreferida: 'oknotok',
    })

    await registro.preferirEdicao(OK_COMPUTER, undefined)
    const item = await banco.biblioteca.get(OK_COMPUTER.albumId)
    expect(item).not.toHaveProperty('edicaoPreferida')
    expect(item?.nota).toBe(4)
  })

  it('desfazer uma nota mantém a edição escolhida depois dela', async () => {
    const desfazer = await registro.darNota(OK_COMPUTER, 4)
    await registro.preferirEdicao(OK_COMPUTER, 'oknotok')
    await desfazer()
    const item = await banco.biblioteca.get(OK_COMPUTER.albumId)
    expect(item?.edicaoPreferida).toBe('oknotok')
    expect(item).not.toHaveProperty('nota')
  })
})

describe('link colado (histórias 36 e 37)', () => {
  const ID = '6dVIqQ8qmQ5GBnJ9shOYGE'
  const LINK = `https://open.spotify.com/album/${ID}`
  const OUTRO = 'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ'
  const EDICAO = {
    albumId: OK_COMPUTER.albumId,
    edicaoId: 'cd-1997',
    equivalentes: ['cd-1997', 'cd-us'],
  }
  const links = async () =>
    (await banco.linksSpotify.toArray()).map((l) => [l.edicaoId, l.url])

  it('guarda o link limpo, por edição; desfazer apaga', async () => {
    const desfazer = await registro.colarLink(
      EDICAO,
      ` https://open.spotify.com/intl-pt/album/${ID}?si=abc `,
    )
    expect(await links()).toEqual([['cd-1997', LINK]])
    await desfazer()
    expect(await links()).toEqual([])
  })

  it('recusa o que não é link de álbum, sem gravar', async () => {
    for (const texto of [
      '',
      'ok computer',
      `https://open.spotify.com/track/${ID}`,
      'https://open.spotify.com/search/ok%20computer',
    ])
      await expect(registro.colarLink(EDICAO, texto)).rejects.toThrow(
        'Cole o link de um álbum do Spotify, como https://open.spotify.com/album/…',
      )
    expect(await links()).toEqual([])
  })

  it('colar outro troca o da edição e o das equivalentes; desfazer devolve', async () => {
    await registro.colarLink({ ...EDICAO, edicaoId: 'cd-us' }, LINK)
    const desfazer = await registro.colarLink(EDICAO, OUTRO)
    expect(await links()).toEqual([['cd-1997', OUTRO]])
    await desfazer()
    expect(await links()).toEqual([['cd-us', LINK]])
  })

  it('tirar apaga só o da edição; desfazer devolve', async () => {
    const vinil = {
      ...EDICAO,
      edicaoId: 'vinil',
      equivalentes: ['vinil'],
    }
    await registro.colarLink(EDICAO, LINK)
    await registro.colarLink(vinil, OUTRO)
    const desfazer = await registro.tirarLink(EDICAO)
    expect(await links()).toEqual([['vinil', OUTRO]])
    await desfazer()
    expect(await links()).toEqual([
      ['cd-1997', LINK],
      ['vinil', OUTRO],
    ])
  })

  it('desfazer o mais antigo não apaga o link colado depois', async () => {
    const desfazer = await registro.colarLink(EDICAO, LINK)
    await registro.colarLink(EDICAO, OUTRO)
    await desfazer()
    expect(await links()).toEqual([['cd-1997', OUTRO]])
  })
})

describe('atualizarRetratos nas faixas com ♥', () => {
  it('troca o retrato do álbum e mantém o da faixa', async () => {
    await registro.favoritarFaixa(faixaDe('let-down', 'Let Down'))
    const novo = { ...OK_COMPUTER, titulo: 'OK Computer!' }
    await registro.atualizarRetratos([novo])
    expect((await banco.favoritas.toArray())[0].retrato).toEqual({
      titulo: 'Let Down',
      posicao: '5',
      album: novo,
    })
  })
})

describe('A nota e a anotação da faixa (decisão 0047)', () => {
  const RETRATO_DO_DISCO: RetratoDeAlbum = {
    albumId: 'rg-1',
    titulo: 'OK Computer',
    artista: 'Radiohead',
    artistaId: 'a-1',
    ano: 1997,
  }
  const LUCKY = {
    gravacaoId: 'lucky',
    albumId: 'rg-1',
    edicaoId: 'ed-1',
    retrato: { titulo: 'Lucky', posicao: '1.11', album: RETRATO_DO_DISCO },
  }

  it('recusa nota fora da escala e texto longo demais', async () => {
    await expect(registro.anotarFaixa(LUCKY, { nota: 0 })).rejects.toThrow(
      'A nota vai de 0,5 a 5',
    )
    await expect(
      registro.anotarFaixa(LUCKY, { texto: 'a'.repeat(2001) }),
    ).rejects.toThrow('A anotação tem no máximo 2.000 caracteres.')
    expect(await banco.anotacoes.count()).toBe(0)
  })

  it('vazia, some; o Desfazer volta a anterior', async () => {
    await registro.anotarFaixa(LUCKY, { nota: 4, texto: 'Boa' })
    const desfazer = await registro.anotarFaixa(LUCKY, { texto: '  ' })
    expect(await banco.anotacoes.count()).toBe(0)
    await desfazer()
    expect(await banco.anotacoes.get('lucky')).toMatchObject({
      nota: 4,
      texto: 'Boa',
    })
  })

  it('o retrato do disco se atualiza junto', async () => {
    await registro.anotarFaixa(LUCKY, { nota: 4 })
    await registro.atualizarRetratos([{ ...RETRATO_DO_DISCO, ano: 1998 }])
    expect((await banco.anotacoes.get('lucky'))?.retrato.album.ano).toBe(1998)
  })
})
