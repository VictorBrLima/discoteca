// Os discos de quem não tem nenhum no MusicBrainz (decisão 0080): a busca
// pública da loja da Apple, sem chave e com CORS aberto. São cerca de 20
// pedidos por minuto para cada pessoa.

import {
  discografiaDaLoja,
  discosDaLoja,
  ehDaLoja,
  enderecoNaLoja,
  faixasDaLoja,
  idDaLoja,
  mesmoTitulo,
  numeroNaLoja,
  perfisDoArtista,
  perfisNosLinks,
  perfisQueValem,
  type DiscoDaLoja,
  type ItemDaLoja,
} from '../dominio/loja'
import type { Cache } from './cache'
import type { Cliente, Resultado } from './cliente'
import { ErroApi } from './erros'
import type { ArtistaMB, EdicaoComFaixasMB, Opcoes } from './musicbrainz'

const BASE = 'https://itunes.apple.com'
/** A loja de onde vêm os discos: cada país tem a sua. */
const PAIS = 'BR'

interface Resposta {
  results?: ItemDaLoja[]
}

/** O que a página do disco precisa e a loja não diz: de quem ele é aqui. */
interface Guardado {
  artista: { id: string; name: string }
  capa: string | null
}

const chaveDoDisco = (id: string) => `loja:${id}`

/** Só o que o app lê; a resposta traz também preços e trechos de áudio. */
const enxugar = (resposta: unknown): ItemDaLoja[] =>
  ((resposta as Resposta).results ?? []).map((i) => ({
    wrapperType: i.wrapperType,
    kind: i.kind,
    artistId: i.artistId,
    artistName: i.artistName,
    collectionId: i.collectionId,
    collectionName: i.collectionName,
    trackId: i.trackId,
    trackName: i.trackName,
    trackNumber: i.trackNumber,
    discNumber: i.discNumber,
    trackTimeMillis: i.trackTimeMillis,
    trackCount: i.trackCount,
    releaseDate: i.releaseDate,
    // A da faixa é a mesma do disco.
    ...(i.wrapperType === 'collection' && { artworkUrl100: i.artworkUrl100 }),
  }))

export function criarApple(cliente: Cliente, cache: Cache) {
  const pedir = (
    caminho: 'search' | 'lookup',
    parametros: Record<string, string>,
    tipo: 'discografia' | 'faixas' | 'edicoes',
    opcoes: Opcoes,
  ): Promise<Resultado<ItemDaLoja[]>> =>
    cliente.obter<ItemDaLoja[]>({
      ...opcoes,
      fonte: 'Apple Music',
      tipo,
      url: `${BASE}/${caminho}?${new URLSearchParams({ ...parametros, country: PAIS })}`,
      resumir: enxugar,
    })

  /** O disco e as faixas, num pedido só. */
  async function disco(
    id: string,
    opcoes: Opcoes = {},
  ): Promise<Resultado<{ disco: DiscoDaLoja; faixas: EdicaoComFaixasMB }>> {
    const numero = numeroNaLoja('disco', id) ?? numeroNaLoja('edicao', id)
    if (numero === null) throw new ErroApi('fora', 'Apple Music', 404)
    const r = await pedir(
      'lookup',
      { id: String(numero), entity: 'song', limit: '200' },
      'faixas',
      opcoes,
    )
    const [achado] = discosDaLoja(r.dado)
    // O disco saiu da loja: ela responde 200, sem nada.
    if (!achado) throw new ErroApi('fora', 'Apple Music', 404)
    return {
      ...r,
      dado: { disco: achado, faixas: faixasDaLoja(achado, r.dado) },
    }
  }

  const guardar = (id: string, dado: Guardado) =>
    cache.guardar(chaveDoDisco(id), 'edicoes', dado)

  return {
    disco,
    guardar,

    /** O nome do perfil: o crédito do disco pode trazer os convidados. */
    async nomeDoPerfil(
      numero: number,
      opcoes: Opcoes = {},
    ): Promise<string | undefined> {
      const { dado } = await pedir(
        'lookup',
        { id: String(numero) },
        'discografia',
        opcoes,
      )
      return dado[0]?.artistName
    },

    /** Os discos do artista; null se a loja não tem ninguém que seja ele. */
    async discografia(
      artista: Pick<ArtistaMB, 'id' | 'name' | 'relations'>,
      opcoes: Opcoes = {},
    ): Promise<{ discos: DiscoDaLoja[]; pagina: string } | null> {
      const nosLinks = perfisNosLinks(artista.relations)
      let perfis = nosLinks
      if (perfis.length === 0) {
        const achados = await pedir(
          'search',
          {
            term: artista.name,
            entity: 'musicArtist',
            attribute: 'artistTerm',
            limit: '50',
          },
          'discografia',
          opcoes,
        )
        perfis = perfisDoArtista(artista.name, achados.dado)
      }
      if (perfis.length === 0) return null
      const itens = await pedir(
        'lookup',
        { id: perfis.join(','), entity: 'album', limit: '200' },
        'discografia',
        opcoes,
      )
      const lidos = discosDaLoja(itens.dado)
      // Os do MusicBrainz são dele, quantos forem.
      if (nosLinks.length === 0) perfis = perfisQueValem(perfis, lidos)
      const discos = discografiaDaLoja(lidos, perfis)
      if (discos.length === 0) return null
      await Promise.all(
        discos.map((d) =>
          guardar(idDaLoja('disco', d.numero), {
            artista: { id: artista.id, name: artista.name },
            capa: d.capa ?? null,
          }),
        ),
      )
      return { discos, pagina: enderecoNaLoja('artist', perfis[0]) }
    },

    /**
     * O disco com um destes códigos de barras; null se a loja não o tem
     * (decisão 0086). O título confere o código, que às vezes vem trocado.
     */
    async porCodigo(
      codigos: readonly string[],
      titulo: string,
      opcoes: Opcoes = {},
    ): Promise<number | null> {
      const r = await pedir(
        'lookup',
        { upc: codigos.join(','), entity: 'album' },
        'edicoes',
        opcoes,
      )
      const achado = discosDaLoja(r.dado).find((d) =>
        mesmoTitulo(d.titulo, titulo),
      )
      return achado?.numero ?? null
    },

    /** O artista do disco, se este navegador já abriu a página dele. */
    async artistaDe(id: string): Promise<Guardado['artista'] | undefined> {
      return (await cache.ler<Guardado>(chaveDoDisco(id)))?.dado.artista
    },

    /** O endereço da capa de um disco da loja; null se ele não tem. */
    async capa(id: string): Promise<string | null> {
      if (!ehDaLoja(id)) return null
      const guardado = await cache.ler<Guardado>(chaveDoDisco(id))
      if (guardado) return guardado.dado.capa
      return (await disco(id)).dado.disco.capa ?? null
    },
  }
}

export type Apple = ReturnType<typeof criarApple>
