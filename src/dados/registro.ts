// As operações que gravam o registro do usuário (fase-1.md, Dados do
// usuário; decisão 0019). Cada uma valida pelas regras de src/dominio,
// grava numa transação e devolve o seu desfazer, que o aviso com Desfazer
// chama. Nada grava sem uma chamada explícita (história 51).

import {
  comAsHorasNaOrdem,
  conferirNomeDaLista,
  itensEmOrdem,
  LIMITE_DE_DISCOS_NA_LISTA,
  LIMITE_DO_NOME_DA_LISTA,
  porNoLugar,
} from '../dominio/colecoes'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import {
  conferirJornada,
  type DadosDaJornada,
} from '../dominio/jornadasProprias'
import {
  diaValido,
  escutaAtualizaSuaNota,
  hojeLocal,
  LIMITE_DA_ANOTACAO,
  anotacaoValida,
  notaValida,
  temUmaNotaSo,
} from '../dominio/registro'
import { normalizarLinkSpotify } from '../dominio/spotify'
import type {
  BancoDoUsuario,
  BuscaAberta,
  AnotacaoDaFaixa,
  Escuta,
  Favorita,
  ItemDaBiblioteca,
  ItemDeLista,
  Jornada,
  JornadaPropria,
  Lista,
  ModoDaJornada,
  Nota,
  RetratoDaBusca,
  RetratoDeAlbum,
  SituacaoGuardada,
} from './banco'

/** Quantos resultados abertos a busca lembra; os mais antigos saem. */
export const LIMITE_DE_BUSCAS_ABERTAS = 100

/**
 * Volta o que a operação mudou. O que outra operação mudou depois dela fica
 * como está: dois Desfazer do mesmo disco podem estar na tela.
 */
export type Desfazer = () => Promise<void>

/**
 * O registro recusou o que o usuário mandou; a mensagem, em português, é para
 * a tela. Os erros do navegador e do Dexie vêm em inglês e não são dela.
 */
export class RecusaDoRegistro extends Error {}

/** O texto da tela para uma gravação que falhou. */
export const textoDaFalha = (falha: unknown, padrao: string): string =>
  falha instanceof RecusaDoRegistro ? falha.message : padrao

/** O que o diálogo de escuta envia. */
export interface DadosDaEscuta {
  /** AAAA-MM-DD, até hoje; ausente num disco já conhecido (decisão 0051). */
  data?: string
  nota?: Nota
  /** A pessoa tirou a nota no diálogo em que ela era uma só (decisão 0082). */
  tiraSuaNota?: boolean
  resenha?: string
}

export interface EscutaSalva {
  desfazer: Desfazer
  /** A nova Sua nota, só quando salvar a escuta a mudou (decisão 0019). */
  suaNota?: Nota
}

/** Um disco já conhecido, com a nota de agora, se houver. */
export interface DiscoConhecido {
  retrato: RetratoDeAlbum
  nota?: Nota
}

/** Um disco que veio do arquivo de outro site (decisão 0066). */
export interface DiscoTrazido extends DiscoConhecido {
  resenha?: string
}

/** Como ficou o pedido de armazenamento persistente (configuração `persistencia`). */
export type Persistencia = 'concedida' | 'recusada' | 'indisponivel'

export interface DependenciasDoRegistro {
  agora?: () => Date
  novoId?: () => string
  /** `navigator.storage.persist`; undefined quando o navegador não tem a API. */
  persistir?: (() => Promise<boolean>) | undefined
}

/** A faixa que recebe o ♥: a gravação, com o álbum e a edição de onde veio. */
export type FaixaParaGuardar = Pick<
  Favorita,
  'gravacaoId' | 'albumId' | 'edicaoId' | 'retrato'
>

export type DadosDaAnotacao = Pick<AnotacaoDaFaixa, 'nota' | 'texto'>

/** A edição do link colado e as que o seletor junta com ela. */
export interface EdicaoDoLink {
  albumId: string
  edicaoId: string
  equivalentes: readonly string[]
}

export interface Registro {
  registrarEscuta(
    retrato: RetratoDeAlbum,
    dados: DadosDaEscuta,
  ): Promise<{ escuta: Escuta } & EscutaSalva>
  /**
   * Os discos que o usuário já conhecia, de uma vez, cada um com uma escuta sem
   * data (decisão 0051). Um disco que já tem escuta fica como está.
   */
  registrarConhecidos(
    discos: readonly DiscoConhecido[],
  ): Promise<{ quantos: number; desfazer: Desfazer }>
  /**
   * Os discos de outro site, de uma vez (decisão 0066): os ouvidos ganham uma
   * escuta sem data, e os outros vão para o Quero ouvir. Nada do que já está
   * aqui muda: nem um disco com escuta, nem Sua nota, nem uma situação.
   */
  trazerDiscos(
    ouvidos: readonly DiscoTrazido[],
    queroOuvir: readonly RetratoDeAlbum[],
  ): Promise<{ ouvidos: number; queroOuvir: number; desfazer: Desfazer }>
  editarEscuta(id: string, dados: DadosDaEscuta): Promise<EscutaSalva>
  apagarEscuta(id: string): Promise<Desfazer>
  /** undefined tira a situação. */
  definirSituacao(
    retrato: RetratoDeAlbum,
    situacao: SituacaoGuardada | undefined,
  ): Promise<Desfazer>
  alternarFavorito(
    retrato: RetratoDeAlbum,
  ): Promise<{ favorito: boolean; desfazer: Desfazer }>
  /**
   * Sua nota; undefined tira a nota. Até a primeira reescuta, a nota da escuta
   * muda junto (decisão 0082).
   */
  darNota(retrato: RetratoDeAlbum, nota: Nota | undefined): Promise<Desfazer>
  /** Dá ♥ à faixa; uma gravação que já tem ♥ fica como está. */
  favoritarFaixa(faixa: FaixaParaGuardar): Promise<Desfazer>
  /** Tira os ♥ pelos ids: dois podem cair na mesma faixa. */
  desfavoritarFaixa(ids: readonly string[]): Promise<Desfazer>
  /**
   * Guarda a nota e a anotação da faixa, por cima das que ela tinha; vazias,
   * é o mesmo que apagar.
   */
  anotarFaixa(
    faixa: FaixaParaGuardar,
    dados: DadosDaAnotacao,
  ): Promise<Desfazer>
  /** Apaga pelas gravações: duas podem cair na mesma faixa. */
  apagarAnotacao(gravacoes: readonly string[]): Promise<Desfazer>
  /** A edição que o álbum passa a abrir; undefined volta à original. */
  preferirEdicao(
    retrato: RetratoDeAlbum,
    edicaoId: string | undefined,
  ): Promise<void>
  /** Guarda o link do Spotify da edição; recusa o que não é de álbum. */
  colarLink(edicao: EdicaoDoLink, texto: string): Promise<Desfazer>
  tirarLink(edicao: EdicaoDoLink): Promise<Desfazer>
  alternarArtistaQueroOuvir(
    artistaId: string,
    nome: string,
  ): Promise<{ marcado: boolean; desfazer: Desfazer }>
  /** Uma jornada que já existe fica como está. */
  comecarJornada(
    jornada: Pick<Jornada, 'artistaId' | 'nome' | 'modo' | 'discos'>,
  ): Promise<void>
  trocarModo(artistaId: string, modo: ModoDaJornada): Promise<Desfazer>
  /** Apaga só a jornada; escutas, notas, situações e ♥ ficam. */
  pararJornada(artistaId: string): Promise<Desfazer>
  /**
   * Troca a lista de discos da jornada, se houver uma, pela discografia de
   * agora. Uma lista vazia não apaga a que está guardada.
   */
  atualizarDiscosDaJornada(
    artistaId: string,
    nome: string,
    discos: readonly DiscoDaDiscografia[],
  ): Promise<void>
  /** Cria a lista, já com a faixa se vier uma; recusa nome vazio ou longo. */
  criarLista(
    nome: string,
    faixa?: FaixaParaGuardar,
  ): Promise<{ lista: Lista; desfazer: Desfazer }>
  renomearLista(id: string, nome: string): Promise<Desfazer>
  /** Liga ou desliga o ranking da lista (decisão 0092). */
  ligarRanking(id: string, ligado: boolean): Promise<void>
  /** Apaga a lista e os itens dela. */
  apagarLista(id: string): Promise<Desfazer>
  /** Põe a faixa no fim; uma gravação que já está na lista fica como está. */
  porNaLista(listaId: string, faixa: FaixaParaGuardar): Promise<Desfazer>
  /** Uma lista de discos (decisão 0065), vazia ou já com um. */
  criarListaDeDiscos(
    nome: string,
    disco?: RetratoDeAlbum,
  ): Promise<{ lista: Lista; desfazer: Desfazer }>
  /** Põe no fim da lista; os que já estão nela ficam onde estão. */
  porDiscosNaLista(
    listaId: string,
    discos: readonly RetratoDeAlbum[],
  ): Promise<Desfazer>
  tirarDiscoDaLista(listaId: string, albumId: string): Promise<Desfazer>
  /** Leva o disco ao lugar, a partir de 0. */
  moverDiscoNaLista(
    listaId: string,
    albumId: string,
    lugar: number,
  ): Promise<void>
  /** Leva a faixa ao lugar, a partir de 0, pelo id do item. */
  moverFaixaNaLista(
    listaId: string,
    itemId: string,
    lugar: number,
  ): Promise<void>
  /** Cria a lista já com as faixas, nesta ordem (Melhores de, Fase 4). */
  criarListaComFaixas(
    nome: string,
    faixas: readonly FaixaParaGuardar[],
  ): Promise<{ lista: Lista; desfazer: Desfazer }>
  /**
   * Cria uma jornada da pessoa (decisão 0089) ou, com o id, troca o que ela
   * tem; recusa sem nome ou com menos de dois discos.
   */
  guardarJornadaPropria(
    dados: DadosDaJornada,
    id?: string,
  ): Promise<{ jornada: JornadaPropria; desfazer: Desfazer }>
  /** Apaga só a jornada; escutas e notas ficam. */
  apagarJornadaPropria(id: string): Promise<Desfazer>
  /** Começa a jornada de um link; a que já começou volta como está. */
  comecarJornadaRecebida(
    dados: DadosDaJornada,
    de: { codigo: string; autor: string },
  ): Promise<JornadaPropria>
  /** Segue ou deixa de seguir o artista (Fase 6). */
  alternarSeguir(
    artistaId: string,
    nome: string,
  ): Promise<{ seguindo: boolean; desfazer: Desfazer }>
  /** Começa a trilha de gênero; uma que já existe fica como está. */
  comecarTrilha(trilhaId: string): Promise<void>
  /** Apaga só a trilha; escutas, notas e ♥ ficam. */
  pararTrilha(trilhaId: string): Promise<Desfazer>
  /** Tira o disco da trilha; começa a trilha se ainda não começou. */
  esconderDaTrilha(trilhaId: string, albumId: string): Promise<Desfazer>
  /** Devolve à trilha um disco tirado. */
  restaurarNaTrilha(trilhaId: string, albumId: string): Promise<void>
  /** Guarda a ordem do ranking do artista; undefined volta às notas. */
  ordenarRanking(
    artistaId: string,
    ordem: readonly string[] | undefined,
  ): Promise<void>
  /** Tira pelos ids dos itens: dois podem cair na mesma faixa. */
  tirarDaLista(ids: readonly string[]): Promise<Desfazer>
  /** Troca o retrato dos registros que já existem; não cria nenhum. */
  atualizarRetratos(retratos: readonly RetratoDeAlbum[]): Promise<void>
  /**
   * Lembra um resultado aberto pela busca (fase-1.md, Busca, "Camada
   * local"): um registro por alvo, o mais recente; sem Desfazer.
   */
  guardarBuscaAberta(
    tipo: BuscaAberta['tipo'],
    alvoId: string,
    retrato: RetratoDaBusca,
  ): Promise<void>
}

export function criarRegistro(
  banco: BancoDoUsuario,
  dependencias: DependenciasDoRegistro = {},
): Registro {
  const agora = dependencias.agora ?? (() => new Date())
  const novoId = dependencias.novoId ?? (() => crypto.randomUUID())
  // `persistir: undefined` explícito quer dizer "navegador sem a API".
  const persistir =
    'persistir' in dependencias
      ? dependencias.persistir
      : persistirNoNavegador()
  const { biblioteca, escutas, jornadas, linksSpotify } = banco
  const { listas, itensLista } = banco
  let pedidoDePersistencia: Promise<void> | undefined

  /**
   * Pede uma vez, na primeira gravação; o resultado fica nas configurações.
   * Ninguém espera por ele: o Firefox pergunta à pessoa, e o registro já está
   * gravado. Se guardar a resposta falha, a próxima gravação pede de novo.
   */
  function garantirPersistencia() {
    pedidoDePersistencia ??= (async () => {
      if (await banco.configuracoes.get('persistencia')) return
      const valor: Persistencia = !persistir
        ? 'indisponivel'
        : (await persistir().catch(() => false))
          ? 'concedida'
          : 'recusada'
      await banco.configuracoes.put({ chave: 'persistencia', valor })
    })().catch(() => {
      pedidoDePersistencia = undefined
    })
  }

  /** As tabelas de `gravar`, e as do desfazer dele. */
  const tabelas = [
    escutas,
    biblioteca,
    banco.artistasQueroOuvir,
    jornadas,
    linksSpotify,
  ]

  /** Grava numa transação e devolve o desfazer, que volta só o que ela mudou. */
  async function gravar<T>(
    mudar: (instante: string) => Promise<T>,
    chaves: {
      escutas?: string[]
      biblioteca?: string[]
      artistas?: string[]
      jornadas?: string[]
      /** Os da mesma edição: ou voltam todos, ou nenhum. */
      links?: string[]
    },
  ): Promise<{ resultado: T; desfazer: Desfazer }> {
    const { artistasQueroOuvir: artistas } = banco
    const ler = async () => ({
      escutas: await escutas.bulkGet(chaves.escutas ?? []),
      biblioteca: await biblioteca.bulkGet(chaves.biblioteca ?? []),
      artistas: await artistas.bulkGet(chaves.artistas ?? []),
      jornadas: await jornadas.bulkGet(chaves.jornadas ?? []),
      links: await linksSpotify.bulkGet(chaves.links ?? []),
    })
    const { resultado, antes, depois } = await banco.transaction(
      'rw',
      tabelas,
      async () => {
        const antes = await ler()
        const resultado = await mudar(agora().toISOString())
        return { resultado, antes, depois: await ler() }
      },
    )
    garantirPersistencia()
    const desfazer = () =>
      banco.transaction('rw', tabelas, async () => {
        const agoraNoBanco = await ler()
        await restaurar(
          escutas,
          chaves.escutas ?? [],
          antes.escutas.map((escuta, i) =>
            escutaDesfeita(escuta, depois.escutas[i], agoraNoBanco.escutas[i]),
          ),
        )
        await restaurar(
          artistas,
          chaves.artistas ?? [],
          antes.artistas,
          (i) =>
            agoraNoBanco.artistas[i]?.criadoEm === depois.artistas[i]?.criadoEm,
        )
        await restaurar(
          jornadas,
          chaves.jornadas ?? [],
          antes.jornadas,
          (i) =>
            agoraNoBanco.jornadas[i]?.alteradoEm ===
            depois.jornadas[i]?.alteradoEm,
        )
        const linksIntocados = agoraNoBanco.links.every(
          (link, i) => link?.criadoEm === depois.links[i]?.criadoEm,
        )
        await restaurar(
          linksSpotify,
          chaves.links ?? [],
          antes.links,
          () => linksIntocados,
        )
        await restaurar(
          biblioteca,
          chaves.biblioteca ?? [],
          antes.biblioteca.map((item, i) =>
            itemDesfeito(
              item,
              depois.biblioteca[i],
              agoraNoBanco.biblioteca[i],
            ),
          ),
        )
      })
    return { resultado, desfazer }
  }

  /** Muda os discos de uma lista de discos (decisão 0065). */
  async function mudarDiscos(
    listaId: string,
    mudar: (atuais: RetratoDeAlbum[]) => RetratoDeAlbum[],
  ): Promise<void> {
    const alteradoEm = agora().toISOString()
    await banco.transaction('rw', listas, async () => {
      const atual = await listas.get(listaId)
      // Outra aba pode ter apagado a lista.
      if (!atual?.discos) throw new RecusaDoRegistro(LISTA_SUMIU)
      await listas.put({ ...atual, discos: mudar(atual.discos), alteradoEm })
    })
    garantirPersistencia()
  }

  /** O desfazer de uma mudança nos discos: sem a lista, nada a desfazer. */
  const desfazerDiscos =
    (
      listaId: string,
      mudar: (atuais: RetratoDeAlbum[]) => RetratoDeAlbum[],
    ): Desfazer =>
    async () => {
      if (await listas.get(listaId)) await mudarDiscos(listaId, mudar)
    }

  /** Muda o item do álbum na biblioteca; sem marca nenhuma, ele sai dela. */
  async function mudarItem(
    retrato: RetratoDeAlbum,
    instante: string,
    mudanca: (item: ItemDaBiblioteca) => ItemDaBiblioteca,
  ): Promise<ItemDaBiblioteca> {
    const atual = (await biblioteca.get(retrato.albumId)) ?? {
      albumId: retrato.albumId,
      retrato,
      criadoEm: instante,
      alteradoEm: instante,
    }
    const novo = { ...mudanca(atual), retrato, alteradoEm: instante }
    if (itemVazio(novo)) await biblioteca.delete(retrato.albumId)
    else await biblioteca.put(novo)
    return novo
  }

  const mudarSuaNota = (
    retrato: RetratoDeAlbum,
    instante: string,
    nota: Nota | undefined,
  ) =>
    mudarItem(retrato, instante, ({ nota: _antiga, ...item }) =>
      nota === undefined ? item : { ...item, nota },
    )

  /**
   * Depois de salvar uma escuta: Sua nota segue a mais recente (0019).
   * Devolve a nova nota, ou undefined se ela já era essa ou não muda.
   */
  async function seguirSuaNota(
    escuta: Escuta,
    instante: string,
    tiraSuaNota = false,
  ): Promise<Nota | undefined> {
    if (tiraSuaNota) {
      await mudarSuaNota(escuta.retrato, instante, undefined)
      return undefined
    }
    const doDisco = await escutas
      .where('albumId')
      .equals(escuta.albumId)
      .toArray()
    if (!escutaAtualizaSuaNota(doDisco, escuta)) return undefined
    const anterior = (await biblioteca.get(escuta.albumId))?.nota
    if (anterior === escuta.nota) return undefined
    await mudarSuaNota(escuta.retrato, instante, escuta.nota)
    return escuta.nota
  }

  /** Grava nas anotações; o desfazer pula a que outra operação já mudou. */
  async function mudarAnotacoes(
    gravacoes: readonly string[],
    mudar: () => Promise<unknown>,
  ): Promise<Desfazer> {
    const { anotacoes } = banco
    const ler = () => anotacoes.bulkGet([...gravacoes])
    const [antes, depois] = await banco.transaction(
      'rw',
      anotacoes,
      async () => {
        const antes = await ler()
        await mudar()
        return [antes, await ler()]
      },
    )
    garantirPersistencia()
    return () =>
      banco.transaction('rw', anotacoes, async () => {
        const atuais = await ler()
        await restaurar(
          anotacoes,
          gravacoes,
          antes,
          (i) => atuais[i]?.alteradoEm === depois[i]?.alteradoEm,
        )
      })
  }

  const temCoracao = async (gravacaoId: string) =>
    (await banco.favoritas.where('gravacaoId').equals(gravacaoId).count()) > 0

  const itensDaLista = (listaId: string) =>
    itensLista.where('listaId').equals(listaId).toArray()

  // Só pela gravação: o mesmo título em outra edição quem confere é a tela,
  // que tem as faixas dela (favoritasNaEdicao). Aqui, uma segunda faixa de
  // mesmo nome na edição seria recusada sem ninguém saber.
  const estaNaLista = async (listaId: string, gravacaoId: string) =>
    (await itensDaLista(listaId)).some((i) => i.gravacaoId === gravacaoId)

  const novoItem = (
    listaId: string,
    faixa: FaixaParaGuardar,
    criadoEm: string,
  ): ItemDeLista => ({
    id: novoId(),
    listaId,
    ...camposDaFaixa(faixa),
    criadoEm,
  })

  /** `antes` é a escuta em edição: o 0 antigo dela pode ficar (0045). */
  function validar(dados: DadosDaEscuta, antes?: Escuta) {
    const { data } = dados
    if (data !== undefined && !diaValido(data, '9999-12-31'))
      throw new RecusaDoRegistro('A data da escuta precisa ser um dia válido.')
    if (data !== undefined && !diaValido(data, hojeLocal(agora())))
      throw new RecusaDoRegistro('A data da escuta não pode ser no futuro.')
    const mantida = antes !== undefined && dados.nota === antes.nota
    if (dados.nota !== undefined && !mantida && !notaValida(dados.nota))
      throw new RecusaDoRegistro(NOTA_INVALIDA)
  }

  /** Só os campos preenchidos: sem data, nota ou resenha, o campo não existe. */
  function camposDaEscuta(dados: DadosDaEscuta) {
    const resenha = dados.resenha?.trim()
    return {
      ...(dados.data === undefined ? {} : { data: dados.data }),
      ...(dados.nota === undefined ? {} : { nota: dados.nota }),
      ...(resenha ? { resenha } : {}),
    }
  }

  async function restaurarNaTrilha(trilhaId: string, albumId: string) {
    await banco.transaction('rw', banco.trilhas, async () => {
      const atual = await banco.trilhas.get(trilhaId)
      if (!atual?.escondidos.includes(albumId)) return
      await banco.trilhas.put({
        ...atual,
        escondidos: atual.escondidos.filter((id) => id !== albumId),
        alteradoEm: agora().toISOString(),
      })
    })
  }

  return {
    async registrarEscuta(retrato, dados) {
      validar(dados)
      const id = novoId()
      const { resultado, desfazer } = await gravar(
        async (instante) => {
          const escuta: Escuta = {
            id,
            albumId: retrato.albumId,
            ...camposDaEscuta(dados),
            retrato,
            criadoEm: instante,
            alteradoEm: instante,
          }
          await escutas.add(escuta)
          return {
            escuta,
            suaNota: await seguirSuaNota(escuta, instante, dados.tiraSuaNota),
          }
        },
        { escutas: [id], biblioteca: [retrato.albumId] },
      )
      return { ...resultado, desfazer }
    },

    async registrarConhecidos(discos) {
      for (const { nota } of discos) validar({ nota })
      const novas = discos.map((disco) => ({ ...disco, id: novoId() }))
      const { resultado, desfazer } = await gravar(
        async (instante) => {
          let quantos = 0
          for (const { id, retrato, nota } of novas) {
            const { albumId } = retrato
            if (await escutas.where('albumId').equals(albumId).count()) continue
            const escuta: Escuta = {
              id,
              albumId,
              ...camposDaEscuta({ nota }),
              retrato,
              criadoEm: instante,
              alteradoEm: instante,
            }
            await escutas.add(escuta)
            await seguirSuaNota(escuta, instante)
            quantos++
          }
          return quantos
        },
        {
          escutas: novas.map((n) => n.id),
          biblioteca: novas.map((n) => n.retrato.albumId),
        },
      )
      return { quantos: resultado, desfazer }
    },

    async trazerDiscos(ouvidos, queroOuvir) {
      for (const { nota, resenha } of ouvidos) validar({ nota, resenha })
      const novas = ouvidos.map((disco) => ({ ...disco, id: novoId() }))
      const albuns = [
        ...new Set([
          ...ouvidos.map((d) => d.retrato.albumId),
          ...queroOuvir.map((r) => r.albumId),
        ]),
      ]
      const { resultado, desfazer } = await gravar(
        async (instante) => {
          const total = { ouvidos: 0, queroOuvir: 0 }
          for (const { id, retrato: trazido, nota, resenha } of novas) {
            const { albumId } = trazido
            if (await escutas.where('albumId').equals(albumId).count()) continue
            const item = await biblioteca.get(albumId)
            const retrato = item?.retrato ?? trazido
            const escuta: Escuta = {
              id,
              albumId,
              ...camposDaEscuta({ nota, resenha }),
              retrato,
              criadoEm: instante,
              alteradoEm: instante,
            }
            await escutas.add(escuta)
            if (item?.nota === undefined) await seguirSuaNota(escuta, instante)
            total.ouvidos++
          }
          for (const trazido of queroOuvir) {
            const { albumId } = trazido
            if (await escutas.where('albumId').equals(albumId).count()) continue
            const item = await biblioteca.get(albumId)
            if (item?.situacao) continue
            await mudarItem(item?.retrato ?? trazido, instante, (atual) => ({
              ...atual,
              situacao: 'quero-ouvir',
            }))
            total.queroOuvir++
          }
          return total
        },
        {
          escutas: novas.map((n) => n.id),
          biblioteca: albuns,
        },
      )
      return {
        ...resultado,
        // O Desfazer fica na tela sem prazo: a escuta que a pessoa mudou nesse
        // meio-tempo fica, e com ela a nota.
        desfazer: () =>
          banco.transaction('rw', tabelas, async () => {
            const itens = await biblioteca.bulkGet(albuns)
            await desfazer()
            const ficaram = new Set(
              (await escutas.bulkGet(novas.map((n) => n.id))).map(
                (e) => e?.albumId,
              ),
            )
            for (const item of itens)
              if (item && ficaram.has(item.albumId)) await biblioteca.put(item)
          }),
      }
    },

    async editarEscuta(id, dados) {
      // Aqui, só para validar e saber o disco, que nunca muda; o resto é lido
      // na transação, porque outra aba pode ter mexido na escuta.
      const antes = await escutas.get(id)
      validar(dados, antes)
      if (!antes) throw new RecusaDoRegistro(ESCUTA_SUMIU)
      const { albumId } = antes
      const { resultado, desfazer } = await gravar(
        async (instante) => {
          const atual = await escutas.get(id)
          if (!atual) throw new RecusaDoRegistro(ESCUTA_SUMIU)
          const {
            data: _data,
            nota: _nota,
            resenha: _resenha,
            ...resto
          } = atual
          const editada: Escuta = {
            ...resto,
            ...camposDaEscuta(dados),
            alteradoEm: instante,
          }
          await escutas.put(editada)
          return seguirSuaNota(editada, instante, dados.tiraSuaNota)
        },
        { escutas: [id], biblioteca: [albumId] },
      )
      return { desfazer, suaNota: resultado }
    },

    async apagarEscuta(id) {
      const { desfazer } = await gravar(() => escutas.delete(id), {
        escutas: [id],
      })
      return desfazer
    },

    async definirSituacao(retrato, situacao) {
      const { desfazer } = await gravar(
        (instante) =>
          mudarItem(retrato, instante, ({ situacao: _antiga, ...item }) =>
            situacao ? { ...item, situacao } : item,
          ),
        { biblioteca: [retrato.albumId] },
      )
      return desfazer
    },

    async alternarFavorito(retrato) {
      const { resultado, desfazer } = await gravar(
        async (instante) => {
          const item = await mudarItem(
            retrato,
            instante,
            ({ favorito, ...resto }) =>
              favorito ? resto : { ...resto, favorito: true },
          )
          return item.favorito === true
        },
        { biblioteca: [retrato.albumId] },
      )
      return { favorito: resultado, desfazer }
    },

    async darNota(retrato, nota) {
      if (nota !== undefined && !notaValida(nota))
        throw new RecusaDoRegistro(NOTA_INVALIDA)
      const { albumId } = retrato
      const lerEscutas = () =>
        escutas.where('albumId').equals(albumId).toArray()
      const ids = (await lerEscutas()).map((e) => e.id)
      const { desfazer } = await gravar(
        async (instante) => {
          // Lidas de novo na transação: outra aba pode ter mexido nelas. Uma
          // escuta que chegou no meio não está nas chaves do Desfazer.
          const doDisco = await lerEscutas()
          const antes = (await biblioteca.get(albumId))?.nota
          if (
            doDisco.length === 1 &&
            ids.includes(doDisco[0].id) &&
            temUmaNotaSo(doDisco, antes)
          ) {
            const { nota: _antiga, ...escuta } = doDisco[0]
            await escutas.put({
              ...escuta,
              ...(nota === undefined ? {} : { nota }),
              alteradoEm: instante,
            })
          }
          await mudarSuaNota(retrato, instante, nota)
        },
        { escutas: ids, biblioteca: [albumId] },
      )
      return desfazer
    },

    async favoritarFaixa(faixa) {
      const id = novoId()
      const { favoritas } = banco
      await banco.transaction('rw', favoritas, async () => {
        if (await temCoracao(faixa.gravacaoId)) return
        await favoritas.add({
          id,
          ...camposDaFaixa(faixa),
          criadoEm: agora().toISOString(),
        })
      })
      garantirPersistencia()
      // Sem registro novo, não há o que apagar.
      return () => favoritas.delete(id)
    },

    async desfavoritarFaixa(ids) {
      const { favoritas } = banco
      const tiradas = await banco.transaction('rw', favoritas, async () => {
        const achadas = await favoritas.bulkGet([...ids])
        await favoritas.bulkDelete([...ids])
        return achadas.filter((f) => f !== undefined)
      })
      return () =>
        banco.transaction('rw', favoritas, async () => {
          // A faixa pode ter ganhado ♥ de novo no meio.
          for (const favorita of tiradas)
            if (!(await temCoracao(favorita.gravacaoId)))
              await favoritas.put(favorita)
        })
    },

    async anotarFaixa(faixa, { nota, texto = '' }) {
      if (nota !== undefined && !notaValida(nota))
        throw new RecusaDoRegistro(NOTA_INVALIDA)
      if (!anotacaoValida(texto))
        throw new RecusaDoRegistro(
          `A anotação tem no máximo ${LIMITE_DA_ANOTACAO.toLocaleString('pt-BR')} caracteres.`,
        )
      const { anotacoes } = banco
      const { gravacaoId } = faixa
      const limpo = texto.trim()
      return mudarAnotacoes([gravacaoId], async () => {
        if (nota === undefined && !limpo) return anotacoes.delete(gravacaoId)
        const instante = agora().toISOString()
        const criadoEm = (await anotacoes.get(gravacaoId))?.criadoEm ?? instante
        return anotacoes.put({
          ...camposDaFaixa(faixa),
          ...(nota === undefined ? {} : { nota }),
          ...(limpo ? { texto: limpo } : {}),
          criadoEm,
          alteradoEm: instante,
        })
      })
    },

    apagarAnotacao: (gravacoes) =>
      mudarAnotacoes(gravacoes, () =>
        banco.anotacoes.bulkDelete([...gravacoes]),
      ),

    async preferirEdicao(retrato, edicaoId) {
      await gravar(
        (instante) =>
          mudarItem(
            retrato,
            instante,
            ({ edicaoPreferida: _antiga, ...item }) =>
              edicaoId ? { ...item, edicaoPreferida: edicaoId } : item,
          ),
        { biblioteca: [retrato.albumId] },
      )
    },

    async colarLink({ albumId, edicaoId, equivalentes }, texto) {
      const url = normalizarLinkSpotify(texto)
      if (!url) throw new RecusaDoRegistro(LINK_INVALIDO)
      const links = [...new Set([edicaoId, ...equivalentes])]
      const { desfazer } = await gravar(
        async (instante) => {
          await linksSpotify.bulkDelete(links)
          await linksSpotify.add({ edicaoId, albumId, url, criadoEm: instante })
        },
        { links },
      )
      return desfazer
    },

    async tirarLink({ edicaoId, equivalentes }) {
      const links = [...new Set([edicaoId, ...equivalentes])]
      const { desfazer } = await gravar(() => linksSpotify.bulkDelete(links), {
        links,
      })
      return desfazer
    },

    async alternarArtistaQueroOuvir(artistaId, nome) {
      const { resultado, desfazer } = await gravar(
        async (instante) => {
          if (await banco.artistasQueroOuvir.get(artistaId)) {
            await banco.artistasQueroOuvir.delete(artistaId)
            return false
          }
          await banco.artistasQueroOuvir.add({
            artistaId,
            retrato: nome,
            criadoEm: instante,
          })
          return true
        },
        { artistas: [artistaId] },
      )
      return { marcado: resultado, desfazer }
    },

    async comecarJornada({ artistaId, nome, modo, discos }) {
      await gravar(
        async (instante) => {
          if (await jornadas.get(artistaId)) return
          await jornadas.add({
            artistaId,
            nome,
            modo,
            inicio: instante,
            discos: discos.map(discoGuardado),
            criadoEm: instante,
            alteradoEm: instante,
          })
        },
        { jornadas: [artistaId] },
      )
    },

    async trocarModo(artistaId, modo) {
      const { resultado } = await gravar(
        async (instante) => {
          const antes = await jornadas.get(artistaId)
          await jornadas.update(artistaId, { modo, alteradoEm: instante })
          return { antes, instante }
        },
        { jornadas: [artistaId] },
      )
      // Volta só o modo: a lista de discos pode ter sido relida no meio, e
      // atualizarDiscosDaJornada não muda o alteradoEm.
      return () =>
        banco.transaction('rw', jornadas, async () => {
          const { antes, instante } = resultado
          const atual = await jornadas.get(artistaId)
          if (!antes || atual?.alteradoEm !== instante) return
          await jornadas.update(artistaId, {
            modo: antes.modo,
            alteradoEm: antes.alteradoEm,
          })
        })
    },

    async pararJornada(artistaId) {
      const { desfazer } = await gravar(() => jornadas.delete(artistaId), {
        jornadas: [artistaId],
      })
      return desfazer
    },

    async atualizarDiscosDaJornada(artistaId, nome, discos) {
      if (discos.length === 0) return
      const novos = discos.map(discoGuardado)
      await banco.transaction('rw', jornadas, async () => {
        const atual = await jornadas.get(artistaId)
        if (!atual) return
        // Igual, não grava: cada gravação faz as telas lerem de novo.
        const mudou =
          atual.nome !== nome ||
          JSON.stringify(atual.discos) !== JSON.stringify(novos)
        if (mudou) await jornadas.update(artistaId, { nome, discos: novos })
      })
    },

    async guardarBuscaAberta(tipo, alvoId, retrato) {
      const criadoEm = agora().toISOString()
      const { buscasAbertas } = banco
      await banco.transaction('rw', buscasAbertas, async () => {
        await buscasAbertas.where('alvoId').equals(alvoId).delete()
        await buscasAbertas.add({
          id: novoId(),
          tipo,
          alvoId,
          retrato,
          criadoEm,
        })
        const sobra = (await buscasAbertas.count()) - LIMITE_DE_BUSCAS_ABERTAS
        if (sobra > 0)
          await buscasAbertas.bulkDelete(
            await buscasAbertas.orderBy('criadoEm').limit(sobra).primaryKeys(),
          )
      })
    },

    async criarLista(texto, faixa) {
      const instante = agora().toISOString()
      const lista: Lista = {
        id: novoId(),
        nome: nomeParaGuardar(texto),
        criadoEm: instante,
        alteradoEm: instante,
      }
      const item = faixa && novoItem(lista.id, faixa, instante)
      await banco.transaction('rw', listas, itensLista, async () => {
        await listas.add(lista)
        if (item) await itensLista.add(item)
      })
      garantirPersistencia()
      const desfazer = () =>
        banco.transaction('rw', listas, itensLista, async () => {
          // Com outro nome ou outra faixa, a lista já é de uma ação mais nova.
          const atual = await listas.get(lista.id)
          const itens = await itensDaLista(lista.id)
          if (atual?.alteradoEm !== instante) return
          if (itens.some((i) => i.id !== item?.id)) return
          await listas.delete(lista.id)
          if (item) await itensLista.delete(item.id)
        })
      return { lista, desfazer }
    },

    async renomearLista(id, texto) {
      const nome = nomeParaGuardar(texto)
      const alteradoEm = agora().toISOString()
      const antes = await banco.transaction('rw', listas, async () => {
        const atual = await listas.get(id)
        if (!atual) throw new RecusaDoRegistro(LISTA_SUMIU)
        await listas.put({ ...atual, nome, alteradoEm })
        return atual
      })
      return () =>
        banco.transaction('rw', listas, async () => {
          const atual = await listas.get(id)
          if (atual?.alteradoEm === alteradoEm) await listas.put(antes)
          // A ordem ou o ranking podem ter mudado depois do nome.
          else if (atual?.nome === nome)
            await listas.put({
              ...atual,
              nome: antes.nome,
              alteradoEm: agora().toISOString(),
            })
        })
    },

    async ligarRanking(id, ligado) {
      const alteradoEm = agora().toISOString()
      await banco.transaction('rw', listas, async () => {
        const atual = await listas.get(id)
        if (!atual) throw new RecusaDoRegistro(LISTA_SUMIU)
        const { ranking: _, ...comum } = atual
        await listas.put({
          ...comum,
          ...(ligado && { ranking: true }),
          alteradoEm,
        })
      })
    },

    async apagarLista(id) {
      const tabelas = [listas, itensLista]
      const { lista, itens } = await banco.transaction(
        'rw',
        tabelas,
        async () => {
          const apagada = {
            lista: await listas.get(id),
            itens: await itensDaLista(id),
          }
          await listas.delete(id)
          await itensLista.bulkDelete(apagada.itens.map((i) => i.id))
          return apagada
        },
      )
      return () =>
        banco.transaction('rw', tabelas, async () => {
          if (!lista) return
          await listas.put(lista)
          await itensLista.bulkPut(itens)
        })
    },

    async porNaLista(listaId, faixa) {
      const item = novoItem(listaId, faixa, agora().toISOString())
      await banco.transaction('rw', listas, itensLista, async () => {
        // Outra aba pode ter apagado a lista com o menu aberto.
        if (!(await listas.get(listaId)))
          throw new RecusaDoRegistro(LISTA_SUMIU)
        if (await estaNaLista(listaId, faixa.gravacaoId)) return
        await itensLista.add(item)
      })
      garantirPersistencia()
      // Sem item novo, não há o que apagar.
      return () => itensLista.delete(item.id)
    },

    async criarListaComFaixas(texto, faixas) {
      const instante = agora().toISOString()
      const lista: Lista = {
        id: novoId(),
        nome: nomeParaGuardar(texto),
        criadoEm: instante,
        alteradoEm: instante,
      }
      // A lista segue a ordem de criação: um milissegundo a mais por faixa.
      const base = Date.parse(instante)
      const itens = faixas.map((faixa, i) =>
        novoItem(lista.id, faixa, new Date(base + i).toISOString()),
      )
      await banco.transaction('rw', listas, itensLista, async () => {
        await listas.add(lista)
        await itensLista.bulkAdd(itens)
      })
      garantirPersistencia()
      const desfazer = () =>
        banco.transaction('rw', listas, itensLista, async () => {
          // Renomeada ou com faixas a mais, a lista já é de uma ação nova.
          const ids = new Set(itens.map((i) => i.id))
          if ((await listas.get(lista.id))?.alteradoEm !== instante) return
          if ((await itensDaLista(lista.id)).some((i) => !ids.has(i.id))) return
          await listas.delete(lista.id)
          await itensLista.bulkDelete([...ids])
        })
      return { lista, desfazer }
    },

    async criarListaDeDiscos(texto, disco) {
      const instante = agora().toISOString()
      const lista: Lista = {
        id: novoId(),
        nome: nomeParaGuardar(texto),
        discos: disco ? [disco] : [],
        criadoEm: instante,
        alteradoEm: instante,
      }
      await listas.add(lista)
      garantirPersistencia()
      const desfazer = () =>
        banco.transaction('rw', listas, async () => {
          // Renomeada ou com outro disco, a lista já é de uma ação nova.
          if ((await listas.get(lista.id))?.alteradoEm === instante)
            await listas.delete(lista.id)
        })
      return { lista, desfazer }
    },

    async porDiscosNaLista(listaId, discos) {
      let novos: RetratoDeAlbum[] = []
      await mudarDiscos(listaId, (atuais) => {
        const nela = new Set(atuais.map((d) => d.albumId))
        novos = discos.filter((d) => !nela.has(d.albumId))
        if (atuais.length + novos.length > LIMITE_DE_DISCOS_NA_LISTA)
          throw new RecusaDoRegistro(
            `Uma lista tem até ${LIMITE_DE_DISCOS_NA_LISTA} discos.`,
          )
        return [...atuais, ...novos]
      })
      // Tira só os que entraram agora: a ordem pode ter mudado depois.
      const postos = new Set(novos.map((d) => d.albumId))
      return desfazerDiscos(listaId, (atuais) =>
        atuais.filter((d) => !postos.has(d.albumId)),
      )
    },

    async tirarDiscoDaLista(listaId, albumId) {
      let lugar = -1
      let tirado: RetratoDeAlbum | undefined
      await mudarDiscos(listaId, (atuais) => {
        lugar = atuais.findIndex((d) => d.albumId === albumId)
        tirado = atuais[lugar]
        return atuais.filter((d) => d.albumId !== albumId)
      })
      // Volta ao lugar de antes, sem mexer no que mudou depois.
      return desfazerDiscos(listaId, (atuais) =>
        !tirado || atuais.some((d) => d.albumId === albumId)
          ? atuais
          : atuais.toSpliced(lugar, 0, tirado),
      )
    },

    moverDiscoNaLista: (listaId, albumId, lugar) =>
      mudarDiscos(listaId, (atuais) =>
        porNoLugar(
          atuais,
          atuais.findIndex((d) => d.albumId === albumId),
          lugar,
        ),
      ),

    async moverFaixaNaLista(listaId, itemId, lugar) {
      await banco.transaction('rw', itensLista, async () => {
        const antes = itensEmOrdem(await itensDaLista(listaId))
        const depois = comAsHorasNaOrdem(
          porNoLugar(
            antes,
            antes.findIndex((i) => i.id === itemId),
            lugar,
          ),
        )
        const horas = new Map(antes.map((i) => [i.id, i.criadoEm]))
        await itensLista.bulkPut(
          depois.filter((i) => horas.get(i.id) !== i.criadoEm),
        )
      })
    },

    async guardarJornadaPropria(rascunho, id) {
      const { jornadasProprias } = banco
      const conferida = conferirJornada(rascunho)
      if ('recusa' in conferida) throw new RecusaDoRegistro(conferida.recusa)
      const instante = agora().toISOString()
      const { jornada, antes } = await banco.transaction(
        'rw',
        jornadasProprias,
        async () => {
          const antes =
            id === undefined ? undefined : await jornadasProprias.get(id)
          // Outra aba, ou outro aparelho, pode ter apagado a jornada.
          if (id !== undefined && !antes)
            throw new RecusaDoRegistro(JORNADA_SUMIU)
          const jornada: JornadaPropria = {
            id: id ?? novoId(),
            ...conferida.dados,
            ...(antes?.de && { de: antes.de }),
            criadoEm: antes?.criadoEm ?? instante,
            alteradoEm: instante,
          }
          await jornadasProprias.put(jornada)
          return { jornada, antes }
        },
      )
      garantirPersistencia()
      const desfazer = () =>
        banco.transaction('rw', jornadasProprias, async () => {
          // Editada depois, a jornada já é de uma ação mais nova.
          const atual = await jornadasProprias.get(jornada.id)
          if (atual?.alteradoEm !== instante) return
          if (antes) await jornadasProprias.put(antes)
          else await jornadasProprias.delete(jornada.id)
        })
      return { jornada, desfazer }
    },

    async comecarJornadaRecebida(dados, de) {
      const { jornadasProprias } = banco
      const conferida = conferirJornada(dados)
      if ('recusa' in conferida) throw new RecusaDoRegistro(conferida.recusa)
      const jornada = await banco.transaction(
        'rw',
        jornadasProprias,
        async () => {
          const jaComecada = await jornadasProprias
            .filter((j) => j.de?.codigo === de.codigo)
            .first()
          if (jaComecada) return jaComecada
          const instante = agora().toISOString()
          const nova: JornadaPropria = {
            id: novoId(),
            ...conferida.dados,
            de: { codigo: de.codigo, autor: de.autor },
            criadoEm: instante,
            alteradoEm: instante,
          }
          await jornadasProprias.add(nova)
          return nova
        },
      )
      garantirPersistencia()
      return jornada
    },

    async apagarJornadaPropria(id) {
      const { jornadasProprias } = banco
      const antes = await banco.transaction(
        'rw',
        jornadasProprias,
        async () => {
          const atual = await jornadasProprias.get(id)
          await jornadasProprias.delete(id)
          return atual
        },
      )
      return async () => {
        if (antes) await jornadasProprias.put(antes)
      }
    },

    async alternarSeguir(artistaId, nome) {
      const { seguidos } = banco
      const antes = await banco.transaction('rw', seguidos, async () => {
        const atual = await seguidos.get(artistaId)
        if (atual) await seguidos.delete(artistaId)
        else
          await seguidos.add({
            artistaId,
            nome,
            seguidoEm: agora().toISOString(),
          })
        return atual
      })
      garantirPersistencia()
      const desfazer = () =>
        banco.transaction('rw', seguidos, async () => {
          if (antes) await seguidos.put(antes)
          else await seguidos.delete(artistaId)
        })
      return { seguindo: !antes, desfazer }
    },

    async comecarTrilha(trilhaId) {
      const instante = agora().toISOString()
      await banco.transaction('rw', banco.trilhas, async () => {
        if (await banco.trilhas.get(trilhaId)) return
        await banco.trilhas.add({
          trilhaId,
          escondidos: [],
          comecadaEm: instante,
          alteradoEm: instante,
        })
      })
      garantirPersistencia()
    },

    async pararTrilha(trilhaId) {
      const antes = await banco.transaction('rw', banco.trilhas, async () => {
        const atual = await banco.trilhas.get(trilhaId)
        await banco.trilhas.delete(trilhaId)
        return atual
      })
      // Se a trilha recomeçou depois, a nova fica: o Desfazer não a apaga.
      return async () => {
        if (!antes) return
        await banco.transaction('rw', banco.trilhas, async () => {
          if (!(await banco.trilhas.get(trilhaId)))
            await banco.trilhas.add(antes)
        })
      }
    },

    async esconderDaTrilha(trilhaId, albumId) {
      const instante = agora().toISOString()
      await banco.transaction('rw', banco.trilhas, async () => {
        const atual = await banco.trilhas.get(trilhaId)
        const escondidos = atual?.escondidos ?? []
        if (escondidos.includes(albumId)) return
        await banco.trilhas.put({
          trilhaId,
          escondidos: [...escondidos, albumId],
          comecadaEm: atual?.comecadaEm ?? instante,
          alteradoEm: instante,
        })
      })
      garantirPersistencia()
      return () => restaurarNaTrilha(trilhaId, albumId)
    },

    restaurarNaTrilha: restaurarNaTrilha,

    async ordenarRanking(artistaId, ordem) {
      if (ordem === undefined) await banco.rankings.delete(artistaId)
      else
        await banco.rankings.put({
          artistaId,
          ordem: [...ordem],
          alteradoEm: agora().toISOString(),
        })
      garantirPersistencia()
    },

    async tirarDaLista(ids) {
      const tirados = await banco.transaction('rw', itensLista, async () => {
        const achados = await itensLista.bulkGet([...ids])
        await itensLista.bulkDelete([...ids])
        return achados.filter((i) => i !== undefined)
      })
      return () =>
        banco.transaction('rw', listas, itensLista, async () => {
          // A lista pode ter sumido, ou a faixa ter voltado a ela, no meio.
          for (const item of tirados)
            if (
              (await listas.get(item.listaId)) &&
              !(await estaNaLista(item.listaId, item.gravacaoId))
            )
              await itensLista.put(item)
        })
    },

    async atualizarRetratos(retratos) {
      const { favoritas, anotacoes } = banco
      const tabelas = [
        escutas,
        biblioteca,
        favoritas,
        anotacoes,
        listas,
        itensLista,
        banco.jornadasProprias,
      ]
      const porAlbum = new Map(retratos.map((r) => [r.albumId, r]))
      await banco.transaction('rw', tabelas, async () => {
        for (const retrato of retratos) {
          await escutas
            .where('albumId')
            .equals(retrato.albumId)
            .modify({ retrato })
          await biblioteca.update(retrato.albumId, { retrato })
          await favoritas
            .where('albumId')
            .equals(retrato.albumId)
            .modify({ 'retrato.album': retrato })
          await anotacoes
            .where('albumId')
            .equals(retrato.albumId)
            .modify({ 'retrato.album': retrato })
        }
        // Os itens não têm índice por álbum: uma passada só pelas listas.
        await itensLista
          .filter((item) => porAlbum.has(item.albumId))
          .modify((item) => {
            item.retrato.album = porAlbum.get(item.albumId)!
          })
        await banco.jornadasProprias
          .filter((j) => j.discos.some((d) => porAlbum.has(d.albumId)))
          .modify((j) => {
            j.discos = j.discos.map((d) => ({
              ...d,
              ...porAlbum.get(d.albumId),
            }))
          })
        await listas
          .filter(
            (l) => l.discos?.some((d) => porAlbum.has(d.albumId)) === true,
          )
          .modify((l) => {
            l.discos = l.discos!.map((d) => porAlbum.get(d.albumId) ?? d)
          })
      })
    },
  }
}

/**
 * Só o que identifica a faixa: ela pode vir de um ♥ ou de um item de lista,
 * com o id e a data deles.
 */
const camposDaFaixa = (f: FaixaParaGuardar): FaixaParaGuardar => ({
  gravacaoId: f.gravacaoId,
  albumId: f.albumId,
  edicaoId: f.edicaoId,
  retrato: f.retrato,
})

/** Só o que a jornada usa, sempre na mesma ordem de campos. */
const discoGuardado = (d: DiscoDaDiscografia): DiscoDaDiscografia => ({
  id: d.id,
  titulo: d.titulo,
  data: d.data ?? null,
  tipo: d.tipo,
})

const ESCUTA_SUMIU = 'Esta escuta não existe mais.'
const JORNADA_SUMIU = 'Esta jornada não existe mais.'
const LISTA_SUMIU = 'Esta lista não existe mais.'
const LINK_INVALIDO =
  'Cole o link de um álbum do Spotify, como https://open.spotify.com/album/…'
const NOTA_INVALIDA = 'A nota vai de 0,5 a 5, em meias estrelas.'

/** O nome conferido pela regra; a recusa vira a mensagem da tela. */
function nomeParaGuardar(texto: string): string {
  const conferido = conferirNomeDaLista(texto)
  if ('nome' in conferido) return conferido.nome
  throw new RecusaDoRegistro(
    conferido.recusa === 'vazio'
      ? 'Dê um nome à lista.'
      : `O nome da lista tem no máximo ${LIMITE_DO_NOME_DA_LISTA} caracteres.`,
  )
}

/** Sem situação, ♥, nota ou edição preferida, o álbum não está na biblioteca. */
function itemVazio(item: ItemDaBiblioteca): boolean {
  return (
    item.situacao === undefined &&
    item.favorito === undefined &&
    item.nota === undefined &&
    item.edicaoPreferida === undefined
  )
}

const MARCAS = ['situacao', 'favorito', 'nota', 'edicaoPreferida'] as const

/**
 * A escuta depois do desfazer: volta só o que a operação mudou. A nota pode
 * ter mudado depois, com Sua nota (decisão 0082), sem que a pessoa mexesse na
 * escuta: isso não segura o Desfazer do registro.
 */
function escutaDesfeita(
  antes: Escuta | undefined,
  depois: Escuta | undefined,
  atual: Escuta | undefined,
): Escuta | undefined {
  // Apagada, volta, se ninguém a pôs de novo.
  if (!depois) return atual ?? antes
  // Apagada depois da operação, continua apagada.
  if (!atual) return undefined
  const mesmoTexto =
    atual.data === depois.data && atual.resenha === depois.resenha
  if (!antes) return mesmoTexto ? undefined : atual
  if (mesmoTexto && atual.nota === depois.nota) return antes
  const { data: _d, nota: _n, resenha: _r, ...resto } = atual
  const data = atual.data === depois.data ? antes.data : atual.data
  const nota = atual.nota === depois.nota ? antes.nota : atual.nota
  const resenha =
    atual.resenha === depois.resenha ? antes.resenha : atual.resenha
  return {
    ...resto,
    ...(data === undefined ? {} : { data }),
    ...(nota === undefined ? {} : { nota }),
    ...(resenha === undefined ? {} : { resenha }),
  }
}

/**
 * O item do álbum sem o que a operação mudou: cada marca volta ao que era,
 * menos a que outra operação já trocou. undefined tira o item da biblioteca.
 */
function itemDesfeito(
  antes: ItemDaBiblioteca | undefined,
  depois: ItemDaBiblioteca | undefined,
  atual: ItemDaBiblioteca | undefined,
): ItemDaBiblioteca | undefined {
  if (MARCAS.every((m) => atual?.[m] === depois?.[m])) return antes
  const base = atual ?? antes ?? depois
  if (!base) return undefined
  const marcas = MARCAS.map((m) => [
    m,
    atual?.[m] === depois?.[m] ? antes?.[m] : atual?.[m],
  ])
  const {
    situacao: _s,
    favorito: _f,
    nota: _n,
    edicaoPreferida: _e,
    ...resto
  } = base
  const item: ItemDaBiblioteca = {
    ...resto,
    ...Object.fromEntries(marcas.filter(([, valor]) => valor !== undefined)),
  }
  return itemVazio(item) ? undefined : item
}

/**
 * Devolve cada registro ao que era; o que não existia é apagado. O que
 * `intocado` recusa mudou depois da operação e fica como está.
 */
async function restaurar<T>(
  tabela: {
    put(item: T): Promise<unknown>
    delete(chave: string): Promise<void>
  },
  chaves: readonly string[],
  antes: readonly (T | undefined)[],
  intocado: (i: number) => boolean = () => true,
) {
  for (const [i, chave] of chaves.entries()) {
    if (!intocado(i)) continue
    const item = antes[i]
    if (item) await tabela.put(item)
    else await tabela.delete(chave)
  }
}

function persistirNoNavegador(): (() => Promise<boolean>) | undefined {
  const storage =
    typeof navigator === 'undefined' ? undefined : navigator.storage
  return storage?.persist ? () => storage.persist() : undefined
}
