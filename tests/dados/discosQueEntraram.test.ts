import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type {
  AlbumMB,
  EdicaoComFaixasMB,
  EdicaoMB,
} from '../../src/api/musicbrainz'
import { BancoDoUsuario } from '../../src/dados/banco'
import { trocarDiscosQueEntraram } from '../../src/dados/discosQueEntraram'
import { criarRegistro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { idDaLoja } from '../../src/dominio/loja'
import { retratoDoDisco } from '../../src/dominio/registro'

const ARTISTA = { id: '68b2a83f-6a7c-4a90-bee8-028784ab59c9', nome: 'Alberto' }
const DE = idDaLoja('disco', 1)
const PARA = '11111111-1111-4111-8111-111111111111'
const antigo = retratoDoDisco(
  { id: DE, titulo: 'Tutorial de Ebó', data: '2024-08-01' },
  ARTISTA.nome,
  ARTISTA.id,
)
const discos = discosDaDiscografia([
  {
    id: PARA,
    title: 'Tutorial de Ebó',
    'primary-type': 'Album',
    'first-release-date': '2024-07-30',
  },
])
const faixa = (n: number, titulo: string) => ({
  gravacaoId: idDaLoja('faixa', n),
  albumId: DE,
  edicaoId: idDaLoja('edicao', 1),
  retrato: { titulo, posicao: `1.${n}`, album: antigo },
})

let banco: BancoDoUsuario
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-entraram-${crypto.randomUUID()}`)
})
afterEach(() => banco.delete())

const musicbrainz = (tipo = 'Album') => ({
  album: vi.fn(async () => ({
    vencido: false,
    dado: { id: DE, title: 'Tutorial de Ebó', 'primary-type': tipo } as AlbumMB,
  })),
  edicoes: vi.fn(async () => ({
    vencido: false,
    dado: [{ id: 'edicao-mb', title: 'Tutorial de Ebó' }] as EdicaoMB[],
  })),
  faixas: vi.fn(async () => ({
    vencido: false,
    dado: {
      id: 'edicao-mb',
      title: 'Tutorial de Ebó',
      media: [
        {
          position: 1,
          tracks: [
            {
              id: 't',
              number: '1',
              position: 1,
              title: 'Maracujá',
              length: null,
              recording: { id: 'gravacao-mb', title: 'Maracujá' },
            },
          ],
        },
      ],
    } as EdicaoComFaixasMB,
  })),
})

it('a escuta, a nota, o ♥, a anotação e as listas passam para o disco novo', async () => {
  const registro = criarRegistro(banco)
  const { escuta } = await registro.registrarEscuta(antigo, {
    data: '2026-12-01',
    nota: 4.5,
    resenha: 'Bom demais',
  })
  await registro.alternarFavorito(antigo)
  await registro.favoritarFaixa(faixa(1, 'Maracujá'))
  await registro.anotarFaixa(faixa(1, 'Maracujá'), { texto: 'abre bem' })
  await registro.criarLista('Faixas', faixa(1, 'Maracujá'))
  await registro.criarListaDeDiscos('Discos', antigo)

  await trocarDiscosQueEntraram(banco, musicbrainz(), ARTISTA, discos)

  // O id da escuta fica: é a chave do que foi publicado.
  expect(await banco.escutas.get(escuta.id)).toMatchObject({
    albumId: PARA,
    nota: 4.5,
    resenha: 'Bom demais',
    data: '2026-12-01',
    retrato: { albumId: PARA, data: '2024-07-30' },
  })
  expect(await banco.biblioteca.toArray()).toMatchObject([
    { albumId: PARA, favorito: true, nota: 4.5 },
  ])
  const naNova = {
    gravacaoId: 'gravacao-mb',
    albumId: PARA,
    edicaoId: 'edicao-mb',
    retrato: { album: { albumId: PARA } },
  }
  expect(await banco.favoritas.toArray()).toMatchObject([naNova])
  expect(await banco.anotacoes.toArray()).toMatchObject([
    { ...naNova, texto: 'abre bem' },
  ])
  expect(await banco.itensLista.toArray()).toMatchObject([naNova])
  const listas = await banco.listas.toArray()
  expect(listas.flatMap((l) => l.discos ?? []).map((d) => d.albumId)).toEqual([
    PARA,
  ])
})

it('a faixa que não se acha só muda de disco', async () => {
  await criarRegistro(banco).favoritarFaixa(faixa(9, 'Só na Apple'))
  await trocarDiscosQueEntraram(banco, musicbrainz(), ARTISTA, discos)
  expect(await banco.favoritas.toArray()).toMatchObject([
    { albumId: PARA, gravacaoId: idDaLoja('faixa', 9) },
  ])
})

it('o que já estava no disco novo vence', async () => {
  const registro = criarRegistro(banco)
  await registro.darNota(antigo, 2)
  await registro.alternarFavorito(antigo)
  await registro.darNota({ ...antigo, albumId: PARA }, 5)
  await trocarDiscosQueEntraram(banco, musicbrainz(), ARTISTA, discos)
  expect(await banco.biblioteca.toArray()).toMatchObject([
    { albumId: PARA, nota: 5, favorito: true },
  ])
})

it('sem as faixas do MusicBrainz, nada muda, e dá para tentar de novo', async () => {
  const registro = criarRegistro(banco)
  await registro.darNota(antigo, 4)
  await registro.favoritarFaixa(faixa(1, 'Maracujá'))
  const fora = musicbrainz()
  fora.faixas.mockRejectedValueOnce(new Error('fora'))
  await expect(
    trocarDiscosQueEntraram(banco, fora, ARTISTA, discos),
  ).rejects.toThrow()
  expect(await banco.biblioteca.get(DE)).toMatchObject({ nota: 4 })
  await trocarDiscosQueEntraram(banco, fora, ARTISTA, discos)
  expect(await banco.biblioteca.get(PARA)).toMatchObject({ nota: 4 })
})

it('com os discos ainda na Apple, ou de outro artista, nada muda', async () => {
  await criarRegistro(banco).darNota(antigo, 4)
  await trocarDiscosQueEntraram(
    banco,
    musicbrainz(),
    ARTISTA,
    discosDaDiscografia([{ id: DE, title: 'Tutorial de Ebó' }]),
  )
  await trocarDiscosQueEntraram(
    banco,
    musicbrainz(),
    { id: 'outro', nome: 'Outro' },
    discos,
  )
  expect(await banco.biblioteca.get(DE)).toMatchObject({ nota: 4 })
})

it('a troca não fica mais nova que uma mudança feita em outro aparelho', async () => {
  await criarRegistro(banco).registrarEscuta(antigo, { nota: 3 })
  const antes = (await banco.escutas.toArray())[0].alteradoEm
  await trocarDiscosQueEntraram(banco, musicbrainz(), ARTISTA, discos)
  const [escuta] = await banco.escutas.toArray()
  expect(Date.parse(escuta.alteradoEm) - Date.parse(antes)).toBe(1)
})

it('entre as duas notas, vale a que mudou por último', async () => {
  const registro = criarRegistro(banco)
  await registro.darNota({ ...antigo, albumId: PARA }, 3)
  await new Promise((r) => setTimeout(r, 5))
  await registro.darNota(antigo, 5)
  await trocarDiscosQueEntraram(banco, musicbrainz(), ARTISTA, discos)
  expect(await banco.biblioteca.toArray()).toMatchObject([
    { albumId: PARA, nota: 5 },
  ])
})

it('as notas de um single não vão para o álbum de mesmo nome', async () => {
  await criarRegistro(banco).darNota(antigo, 4)
  await trocarDiscosQueEntraram(banco, musicbrainz('Single'), ARTISTA, discos)
  expect(await banco.biblioteca.get(DE)).toMatchObject({ nota: 4 })
})

it('na jornada criada pela pessoa, o disco troca no mesmo lugar, com o motivo', async () => {
  const outro = { ...antigo, albumId: 'outro', titulo: 'Outro' }
  const registro = criarRegistro(banco)
  await registro.guardarJornadaPropria({
    nome: 'Minha',
    discos: [{ ...antigo, motivo: 'abre bem' }, outro],
    ordem: 'propria',
    montada: true,
  })

  await trocarDiscosQueEntraram(banco, musicbrainz(), ARTISTA, discos)

  const [jornada] = await banco.jornadasProprias.toArray()
  expect(jornada.discos).toMatchObject([
    { albumId: PARA, data: '2024-07-30', motivo: 'abre bem' },
    { albumId: 'outro' },
  ])
})
