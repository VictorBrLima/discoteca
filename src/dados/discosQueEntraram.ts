// Um disco que veio da Apple e depois entrou no MusicBrainz (decisão 0080):
// tudo o que a pessoa guardou passa para o disco de lá. O id da escuta não
// muda, e o que ela publicou continua no ar.

import type { MusicBrainz } from '../api/musicbrainz'
import {
  discoQueEntrou,
  COMECO_DO_DISCO,
  ehDaLoja,
  mesmaFaixa,
} from '../dominio/loja'
import type { DiscoDoArtista } from '../dominio/discografia'
import { edicoesDoAlbum } from '../dominio/edicoes'
import { faixasDaEdicao, type DiscoDaEdicao } from '../dominio/faixas'
import { retratoDoDisco } from '../dominio/registro'
import type {
  BancoDoUsuario,
  ItemDaBiblioteca,
  RetratoDeAlbum,
  RetratoDeFaixa,
} from './banco'

interface Troca {
  de: string
  para: RetratoDeAlbum
}

/** A edição original do disco, com as faixas: aonde vão os ♥ e as anotações. */
interface Original {
  edicaoId: string
  discos: DiscoDaEdicao[]
}

/** Os discos da Apple, deste artista, em que a pessoa guardou alguma coisa. */
async function guardadosDoArtista(
  banco: BancoDoUsuario,
  artistaId: string,
): Promise<Map<string, string>> {
  const { escutas, biblioteca, favoritas, anotacoes, listas, itensLista } =
    banco
  const retratos: RetratoDeAlbum[] = [
    ...(
      await escutas.where('albumId').startsWith(COMECO_DO_DISCO).toArray()
    ).map((e) => e.retrato),
    ...(
      await biblioteca.where('albumId').startsWith(COMECO_DO_DISCO).toArray()
    ).map((i) => i.retrato),
    ...(
      await favoritas.where('albumId').startsWith(COMECO_DO_DISCO).toArray()
    ).map((f) => f.retrato.album),
    ...(
      await anotacoes.where('albumId').startsWith(COMECO_DO_DISCO).toArray()
    ).map((a) => a.retrato.album),
    ...(await itensLista.filter((i) => ehDaLoja(i.albumId)).toArray()).map(
      (i) => i.retrato.album,
    ),
    ...(await listas.toArray()).flatMap((l) => l.discos ?? []),
    ...(await banco.jornadasProprias.toArray()).flatMap((j) => j.discos),
  ]
  const jornada = await banco.jornadas.get(artistaId)
  return new Map([
    ...(jornada?.discos ?? [])
      .filter((d) => ehDaLoja(d.id))
      .map((d) => [d.id, d.titulo] as const),
    ...retratos
      .filter((r) => ehDaLoja(r.albumId) && r.artistaId === artistaId)
      .map((r) => [r.albumId, r.titulo] as const),
  ])
}

/** O disco tem ♥, anotação, item de lista ou link, que são de uma edição. */
async function temFaixas(
  { favoritas, anotacoes, itensLista, linksSpotify }: BancoDoUsuario,
  albumId: string,
): Promise<boolean> {
  const quantos = await Promise.all([
    favoritas.where('albumId').equals(albumId).count(),
    anotacoes.where('albumId').equals(albumId).count(),
    linksSpotify.where('albumId').equals(albumId).count(),
    itensLista.filter((i) => i.albumId === albumId).count(),
  ])
  return quantos.some((n) => n > 0)
}

async function lerOriginal(
  musicbrainz: Pick<MusicBrainz, 'edicoes' | 'faixas'>,
  { albumId, data }: RetratoDeAlbum,
): Promise<Original> {
  const edicoes = (await musicbrainz.edicoes(albumId)).dado
  const edicaoId = edicoesDoAlbum(edicoes, data).original?.edicao.id
  // Um disco sem edições ainda está pela metade: fica para outra visita.
  if (!edicaoId) throw new Error('O disco ainda não tem edições.')
  const faixas = (await musicbrainz.faixas(edicaoId)).dado
  return { edicaoId, discos: faixasDaEdicao(faixas) }
}

/**
 * Passa para o MusicBrainz o que estava nos discos da Apple e já entrou lá.
 * Lança, sem mudar nada do disco, se faltar uma resposta: a próxima visita
 * tenta de novo.
 */
export async function trocarDiscosQueEntraram(
  banco: BancoDoUsuario,
  musicbrainz: Pick<MusicBrainz, 'album' | 'edicoes' | 'faixas'>,
  artista: { id: string; nome: string },
  discos: readonly DiscoDoArtista[],
): Promise<void> {
  if (!discos.some((d) => !ehDaLoja(d.id))) return
  for (const [de, titulo] of await guardadosDoArtista(banco, artista.id)) {
    // O título guardado não diz se era um single; só se pergunta quando há
    // algum disco com ele.
    if (
      !discoQueEntrou({ titulo, single: true }, discos) &&
      !discoQueEntrou({ titulo, single: false }, discos)
    )
      continue
    const single =
      (await musicbrainz.album(de)).dado['primary-type'] === 'Single'
    const disco = discoQueEntrou({ titulo, single }, discos)
    if (!disco) continue
    const troca = { de, para: retratoDoDisco(disco, artista.nome, artista.id) }
    const original = (await temFaixas(banco, de))
      ? await lerOriginal(musicbrainz, troca.para)
      : undefined
    await trocar(banco, troca, original)
  }
}

/**
 * A hora de antes, só um instante depois: o servidor aceita a troca, e ela não
 * passa por cima do que a pessoa mudou em outro aparelho desde então.
 */
const logoDepois = (alteradoEm: string): string =>
  new Date(Date.parse(alteradoEm) + 1).toISOString()

async function trocar(
  banco: BancoDoUsuario,
  { de, para }: Troca,
  original: Original | undefined,
): Promise<void> {
  const {
    escutas,
    biblioteca,
    favoritas,
    anotacoes,
    listas,
    itensLista,
    linksSpotify,
    jornadas,
    jornadasProprias,
    rankings,
    revelacoes,
    buscasAbertas,
    configuracoes,
  } = banco
  const id = para.albumId
  /** Os campos da faixa no disco novo; a que não se acha só muda de disco. */
  const naNova = <T extends { gravacaoId: string; retrato: RetratoDeFaixa }>(
    antiga: T,
  ): T => {
    const achada =
      original && mesmaFaixa(antiga.retrato.titulo, original.discos)
    return {
      ...antiga,
      albumId: id,
      ...(achada && {
        gravacaoId: achada.gravacaoId,
        edicaoId: original.edicaoId,
      }),
      retrato: {
        ...antiga.retrato,
        ...(achada && { posicao: achada.posicao }),
        album: para,
      },
    }
  }
  const trocarId = (lista: readonly string[]) => [
    ...new Set(lista.map((x) => (x === de ? id : x))),
  ]

  const tabelas = [
    escutas,
    biblioteca,
    favoritas,
    anotacoes,
    listas,
    itensLista,
    linksSpotify,
    jornadas,
    jornadasProprias,
    rankings,
    revelacoes,
    buscasAbertas,
    configuracoes,
  ]
  await banco.transaction('rw', tabelas, async () => {
    await escutas
      .where('albumId')
      .equals(de)
      .modify((e) => {
        e.albumId = id
        e.retrato = para
        e.alteradoEm = logoDepois(e.alteradoEm)
      })

    const item = await biblioteca.get(de)
    if (item) {
      // A edição preferida era a da Apple. Com o disco novo já guardado, vale
      // o que mudou por último, e um completa o outro.
      const { edicaoPreferida: _, ...resto } = item
      const doNovo = await biblioteca.get(id)
      const novoPorCima =
        doNovo !== undefined && doNovo.alteradoEm >= item.alteradoEm
      const junto: ItemDaBiblioteca = {
        ...(novoPorCima ? { ...resto, ...doNovo } : { ...doNovo, ...resto }),
        albumId: id,
        retrato: para,
        alteradoEm: logoDepois(
          novoPorCima ? doNovo.alteradoEm : item.alteradoEm,
        ),
      }
      await biblioteca.delete(de)
      if (
        doNovo ||
        junto.situacao ||
        junto.favorito ||
        junto.nota !== undefined
      )
        await biblioteca.put(junto)
    }

    for (const antiga of await favoritas
      .where('albumId')
      .equals(de)
      .toArray()) {
      const nova = naNova(antiga)
      const repetida = await favoritas
        .where('gravacaoId')
        .equals(nova.gravacaoId)
        .filter((f) => f.id !== antiga.id)
        .first()
      if (repetida) await favoritas.delete(antiga.id)
      else await favoritas.put(nova)
    }
    for (const antiga of await anotacoes
      .where('albumId')
      .equals(de)
      .toArray()) {
      const nova = {
        ...naNova(antiga),
        alteradoEm: logoDepois(antiga.alteradoEm),
      }
      const jaTem =
        nova.gravacaoId !== antiga.gravacaoId &&
        (await anotacoes.get(nova.gravacaoId))
      // Duas anotações da mesma faixa: a do disco novo fica, e a outra também,
      // onde estava, para nenhum texto se perder.
      if (jaTem) {
        await anotacoes.put({
          ...antiga,
          albumId: id,
          retrato: { ...antiga.retrato, album: para },
          alteradoEm: logoDepois(antiga.alteradoEm),
        })
        continue
      }
      await anotacoes.delete(antiga.gravacaoId)
      await anotacoes.put(nova)
    }
    for (const antigo of await itensLista
      .filter((i) => i.albumId === de)
      .toArray()) {
      const novo = naNova(antigo)
      const repetido = await itensLista
        .where('listaId')
        .equals(antigo.listaId)
        .filter((i) => i.id !== antigo.id && i.gravacaoId === novo.gravacaoId)
        .first()
      if (repetido) await itensLista.delete(antigo.id)
      else await itensLista.put(novo)
    }
    for (const antigo of await linksSpotify
      .where('albumId')
      .equals(de)
      .toArray()) {
      if (!original) continue
      await linksSpotify.delete(antigo.edicaoId)
      if (!(await linksSpotify.get(original.edicaoId)))
        await linksSpotify.put({
          ...antigo,
          albumId: id,
          edicaoId: original.edicaoId,
        })
    }

    await listas
      .filter((l) => l.discos?.some((d) => d.albumId === de) === true)
      .modify((l) => {
        const jaTem = l.discos!.some((d) => d.albumId === id)
        l.discos = l.discos!.flatMap((d) =>
          d.albumId !== de ? [d] : jaTem ? [] : [para],
        )
        l.alteradoEm = logoDepois(l.alteradoEm)
      })
    await jornadasProprias
      .filter((j) => j.discos.some((d) => d.albumId === de))
      .modify((j) => {
        const jaTem = j.discos.some((d) => d.albumId === id)
        j.discos = j.discos.flatMap((d) =>
          // O motivo é da pessoa e fica.
          d.albumId !== de ? [d] : jaTem ? [] : [{ ...d, ...para }],
        )
        j.alteradoEm = logoDepois(j.alteradoEm)
      })
    await jornadas
      .filter((j) => j.discos.some((d) => d.id === de))
      .modify((j) => {
        const jaTem = j.discos.some((d) => d.id === id)
        j.discos = j.discos.flatMap((d) =>
          d.id !== de ? [d] : jaTem ? [] : [{ ...d, id }],
        )
      })
    await rankings
      .filter((r) => r.ordem.includes(de))
      .modify((r) => {
        r.ordem = trocarId(r.ordem)
        r.alteradoEm = logoDepois(r.alteradoEm)
      })
    const revelado = await revelacoes.get(`disco:${de}`)
    if (revelado) {
      await revelacoes.delete(revelado.alvo)
      await revelacoes.put({ ...revelado, alvo: `disco:${id}` })
    }
    await buscasAbertas
      .filter((b) => b.alvoId === de || b.retrato.albumId === de)
      .delete()
    const vitrine = await configuracoes.get('vitrine')
    if (Array.isArray(vitrine?.valor) && vitrine.valor.includes(de))
      await configuracoes.put({
        ...vitrine,
        valor: trocarId(vitrine.valor as string[]),
        ...(vitrine.alteradoEm && {
          alteradoEm: logoDepois(vitrine.alteradoEm),
        }),
      })
  })
}
