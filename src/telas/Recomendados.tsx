import { useQueries } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { Carrossel } from '../componentes/Carrossel'
import { Iniciais } from '../componentes/Iniciais'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import type { Escuta } from '../dados/banco'
import { artistasDeReferencia, recomendar } from '../dominio/inicio'

/**
 * Discos de artistas parecidos com os que você ouviu e avaliou bem (F1-16,
 * decisão 0032): os parecidos vêm do ListenBrainz Labs, e o disco de cada um
 * é o mais ouvido no ListenBrainz. A versão completa fica para a Fase 6.
 */
export function Recomendados({
  escutas,
  conhecidos,
  className = '',
  titulo = 'Recomendados para você',
  quantas = 6,
  referenciasMax = 3,
}: {
  escutas: readonly Escuta[]
  /** Os artistas que a pessoa já tem: escutas, jornadas e Quero ouvir. */
  conhecidos: ReadonlySet<string>
  className?: string
  /** Nas Novidades, "Talvez você goste", com mais referências e discos. */
  titulo?: string
  quantas?: number
  referenciasMax?: number
}) {
  const { listenbrainz } = useFontesDaBusca()
  const referencias = artistasDeReferencia(escutas, referenciasMax)
  const parecidos = useQueries({
    queries: referencias.map((r) => ({
      queryKey: ['parecidos', r.id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        listenbrainz.artistasParecidos(r.id, { signal }),
      staleTime: Infinity,
    })),
  })
  const prontos = parecidos.every((p) => !p.isPending)
  const recomendacoes = prontos
    ? recomendar(
        referencias.flatMap((referencia, i) => {
          const dado = parecidos[i].data?.dado
          return dado ? [{ referencia, artistas: dado }] : []
        }),
        conhecidos,
        quantas,
      )
    : []
  const albuns = useQueries({
    queries: recomendacoes.map((r) => ({
      queryKey: ['album-mais-ouvido', r.artista.id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        listenbrainz.albumMaisOuvido(r.artista.id, { signal }),
      staleTime: Infinity,
    })),
  })

  if (referencias.length === 0) return null
  // Uma referência que falhou pode ser a que traria as recomendações.
  const falhou = prontos && parecidos.some((p) => p.isError)
  return (
    <section
      aria-labelledby="recomendados-titulo"
      className={`@container ${className}`}
    >
      <h2 id="recomendados-titulo" className="mb-1 tipo-headline">
        {titulo}
      </h2>
      <p className="mb-6 text-tinta-suave">
        Discos de artistas parecidos com os que você ouviu.
      </p>
      {falhou && recomendacoes.length === 0 ? (
        <p className="text-tinta-suave">
          Não deu para buscar recomendações agora.
        </p>
      ) : !prontos ? (
        <p className="text-tinta-suave">Procurando discos para você…</p>
      ) : recomendacoes.length === 0 ? (
        <p className="text-tinta-suave">
          Ainda não há artistas parecidos para recomendar.
        </p>
      ) : (
        <Carrossel
          anterior="Recomendações anteriores"
          proximo="Mais recomendações"
        >
          {recomendacoes.map(({ artista, porque }, i) => {
            const album = albuns[i]?.data?.dado
            return (
              // Dois e meio à vista; um e meio abaixo de 36rem de coluna; quatro e
              // meio a partir de 64rem (as Novidades, na largura toda).
              <li
                key={artista.id}
                className="relative w-[calc((100%-3rem)/2.5)] flex-none snap-start @max-[36rem]:w-[calc((100%-1.5rem)/1.5)] @min-[64rem]:w-[calc((100%-6rem)/4.5)]"
              >
                <span data-ancora-da-seta className="block">
                  {album ? (
                    <Capa
                      titulo={album.titulo}
                      releaseGroup={album.id}
                      className="w-full"
                    />
                  ) : (
                    <Iniciais
                      texto={artista.nome}
                      redondo={false}
                      className="aspect-square w-full"
                    />
                  )}
                </span>
                <Link
                  to={album ? `/album/${album.id}` : `/artista/${artista.id}`}
                  className="mt-3 block leading-snug font-semibold break-words no-underline after:absolute after:inset-0 hover:underline"
                >
                  {album?.titulo ?? artista.nome}
                </Link>
                {album && (
                  <p className="text-sm break-words text-tinta-suave">
                    {artista.nome}
                  </p>
                )}
                <p className="mt-1 text-sm break-words text-tinta-suave">
                  Porque você ouviu {porque.nome}
                </p>
              </li>
            )
          })}
        </Carrossel>
      )}
    </section>
  )
}
