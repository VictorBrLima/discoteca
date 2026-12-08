// Consultas ao MusicBrainz. Os tipos trazem só os campos que o app usa;
// as regras sobre eles (edição original, reedição) ficam em src/dominio.

import type { Cliente, Pedido, Resultado } from './cliente'

const BASE = 'https://musicbrainz.org/ws/2'

export interface RelacaoMB {
  type: string
  url?: { resource: string }
}

export interface EdicaoMB {
  id: string
  title: string
  disambiguation?: string
  date?: string
  country?: string | null
  status?: string | null
  'release-group'?: {
    id: string
    'primary-type'?: string | null
    'secondary-types'?: string[]
    'first-release-date'?: string
  }
  relations?: RelacaoMB[]
}

interface PaginaDeEdicoes {
  'release-count': number
  releases: EdicaoMB[]
}

export interface FaixaMB {
  id: string
  number: string
  position: number
  title: string
  /** Duração em milissegundos. */
  length: number | null
  recording: { id: string; title: string }
}

export interface EdicaoComFaixasMB {
  id: string
  title: string
  date?: string
  media: Array<{ position: number; format?: string | null; tracks: FaixaMB[] }>
}

export type Opcoes = Pick<Pedido, 'prioridade' | 'signal'>

function endereco(caminho: string, parametros: Record<string, string>): string {
  const url = new URL(`${BASE}/${caminho}`)
  for (const [nome, valor] of Object.entries(parametros))
    url.searchParams.set(nome, valor)
  url.searchParams.set('fmt', 'json')
  return url.toString()
}

export function criarMusicBrainz(cliente: Cliente) {
  return {
    /**
     * Todas as edições de um álbum (release group), com links e tipo, numa
     * consulta paginada (decisão 0006) em vez de uma por edição. Se alguma
     * página veio vencida do cache, o resultado inteiro avisa.
     */
    async edicoes(
      releaseGroup: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<EdicaoMB[]>> {
      const todas: EdicaoMB[] = []
      let vencido = false
      let erro: Resultado<EdicaoMB[]>['erro']

      for (let offset = 0; ;) {
        const pagina = await cliente.obter<PaginaDeEdicoes>({
          ...opcoes,
          fonte: 'MusicBrainz',
          tipo: 'edicoes',
          url: endereco('release', {
            'release-group': releaseGroup,
            inc: 'url-rels release-groups',
            limit: '100',
            offset: String(offset),
          }),
        })
        todas.push(...pagina.dado.releases)
        vencido ||= pagina.vencido
        erro ??= pagina.erro
        offset += pagina.dado.releases.length
        if (
          pagina.dado.releases.length === 0 ||
          offset >= pagina.dado['release-count']
        )
          break
      }

      return erro ? { dado: todas, vencido, erro } : { dado: todas, vencido }
    },

    /** As faixas de uma edição; só da edição exibida, nunca de todas. */
    faixas(
      edicao: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<EdicaoComFaixasMB>> {
      return cliente.obter<EdicaoComFaixasMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'faixas',
        url: endereco(`release/${edicao}`, { inc: 'recordings' }),
      })
    },
  }
}

export type MusicBrainz = ReturnType<typeof criarMusicBrainz>
