import { useQuery } from '@tanstack/react-query'
import { enderecoNaLoja } from '../dominio/loja'
import { juntarLugares, type LugarParaOuvir } from '../dominio/ondeOuvir'
import { useFontesDaBusca } from './busca/fontes'
import { useEdicaoDoAlbum } from './useEdicaoDoAlbum'

const NENHUM: LugarParaOuvir[] = []

/**
 * Todos os streamings com o link direto do disco na tela (decisão 0086), com
 * o Spotify primeiro. Sem o link da Apple no MusicBrainz, procura o disco na
 * loja dela pelo código de barras. A loja aceita cerca de 20 pedidos por
 * minuto: uma tela com muitos discos segura os que não estão à vista.
 */
export function useOndeOuvir(
  disco: { id: string; data?: string | null },
  pedida?: string | null,
  /** Falso segura o pedido, para outro passar na frente na fila. */
  ativa = true,
  /** Falso segura só a procura na loja da Apple. */
  naTela = true,
) {
  const { apple } = useFontesDaBusca()
  const { consulta, lido } = useEdicaoDoAlbum(disco, pedida, ativa)
  const codigos = lido?.codigos ?? []
  const titulo = lido?.exibida?.edicao.title ?? ''
  const faltaProcurar =
    apple?.porCodigo !== undefined &&
    codigos.length > 0 &&
    !lido?.outrosLugares.some((l) => l.servico === 'Apple Music')
  const naLoja = useQuery({
    queryKey: ['na-loja', ...codigos],
    queryFn: ({ signal }) => apple!.porCodigo!(codigos, titulo, { signal }),
    enabled: faltaProcurar && naTela,
    // A falha não vira aviso: os outros links continuam valendo.
    retry: false,
  })
  if (!lido) return { consulta, lido, lugares: NENHUM, procurando: false }

  const { escolha } = lido
  return {
    consulta,
    lido,
    lugares: juntarLugares(
      escolha && {
        servico: 'Spotify',
        url: escolha.url,
        ...(escolha.origem === 'outra-edicao' && {
          outraEdicao: escolha.edicao,
        }),
      },
      lido.outrosLugares,
      naLoja.data == null ? null : enderecoNaLoja('album', naLoja.data),
    ),
    /** A loja ainda pode ter o que falta. */
    procurando:
      naLoja.isLoading || (faltaProcurar && !naTela && naLoja.isPending),
  }
}
