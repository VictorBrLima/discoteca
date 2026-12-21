// Todas as faixas com ♥, por artista (histórias 76 e 77).

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CoracaoDaFaixa } from '../../componentes/CoracaoDaFaixa'
import { MenuDeListas } from '../../componentes/MenuDeListas'
import { useAlternarFavorita } from '../../componentes/useAlternarFavorita'
import type { Favorita } from '../../dados/banco'
import {
  useFavoritas,
  useListasDoUsuario,
} from '../../dados/consultasDasListas'
import { contarAsFaixas, faixasPorArtista } from '../../dominio/colecoes'
import { mesmaFaixa } from '../../dominio/favoritas'
import { BuscarUmArtista } from '../BuscarUmArtista'
import { BotaoCopiar } from './BotaoCopiar'
import { LinhaDaColecao } from './LinhaDaColecao'
import { Vazio } from './Vazio'

export function Favoritas() {
  const favoritas = useFavoritas()
  const colecoes = useListasDoUsuario()
  const alternar = useAlternarFavorita()
  const conteudo = useRef<HTMLDivElement>(null)
  // A linha some com o ♥: o foco vai à faixa que tomou o lugar dela.
  const [focar, setFocar] = useState<{ id: string | undefined }>()
  useEffect(() => {
    if (!focar) return
    const alvo = focar.id
      ? conteudo.current?.querySelector<HTMLElement>(
          `[data-favorita="${focar.id}"] [aria-pressed]`,
        )
      : document.getElementById('musicas-titulo')
    alvo?.focus()
  }, [focar])

  if (!favoritas || !colecoes) return null

  const grupos = faixasPorArtista(favoritas)
  const emOrdem = grupos.flatMap((g) => g.faixas)

  async function tirar(favorita: Favorita) {
    const i = emOrdem.indexOf(favorita)
    const vizinha = emOrdem[i + 1] ?? emOrdem[i - 1]
    if (await alternar(favorita, [favorita])) setFocar({ id: vizinha?.id })
  }

  if (favoritas.length === 0)
    return (
      <Vazio
        titulo="Nenhuma favorita ainda"
        texto="Toque no coração ao lado de uma faixa, na página de um álbum, e ela aparece aqui."
      >
        <BuscarUmArtista />
      </Vazio>
    )

  return (
    <div ref={conteudo}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-tinta-suave">
          {contarAsFaixas(emOrdem.length)} de{' '}
          {grupos.length === 1 ? '1 artista' : `${grupos.length} artistas`}
        </p>
        <BotaoCopiar faixas={emOrdem} />
      </div>
      {grupos.map(({ artistaId, artista, faixas }) => (
        <section
          key={artistaId}
          aria-labelledby={`musicas-${artistaId}`}
          className="mt-10 grid grid-cols-[minmax(0,16rem)_minmax(0,1fr)] gap-x-12 gap-y-3 max-[1000px]:grid-cols-1 max-[760px]:mt-8"
        >
          <h2 id={`musicas-${artistaId}`} className="tipo-headline break-words">
            <Link
              to={`/artista/${artistaId}`}
              // Com a área extra, o alvo de toque passa de 44px.
              className="relative no-underline after:absolute after:inset-x-0 after:-inset-y-1.5 hover:underline"
            >
              {artista}
            </Link>
          </h2>
          <ul className="border-y border-linha">
            {faixas.map((favorita) => (
              <LinhaDaColecao
                key={favorita.id}
                faixa={favorita}
                data-favorita={favorita.id}
              >
                <CoracaoDaFaixa
                  titulo={favorita.retrato.titulo}
                  marcado
                  aoAlternar={() => void tirar(favorita)}
                />
                <MenuDeListas
                  faixa={favorita}
                  listas={colecoes.listas}
                  itens={colecoes.itens.filter((i) => mesmaFaixa(i, favorita))}
                />
              </LinhaDaColecao>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
