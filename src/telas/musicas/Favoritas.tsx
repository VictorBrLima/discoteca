// Todas as faixas com ♥, por artista (histórias 76 e 77).

import { Link } from 'react-router'
import { CoracaoDaFaixa } from '../../componentes/CoracaoDaFaixa'
import { MenuDeListas } from '../../componentes/MenuDeListas'
import { useAlternarFavorita } from '../../componentes/useAlternarFavorita'
import type { Favorita } from '../../dados/banco'
import {
  useFavoritas,
  useListasDoUsuario,
} from '../../dados/consultasDasListas'
import {
  avisoDeCopia,
  contarAsFaixas,
  faixasPorArtista,
  textoParaCopiar,
} from '../../dominio/colecoes'
import { mesmaFaixa } from '../../dominio/favoritas'
import { BuscarUmArtista } from '../BuscarUmArtista'
import { BotaoCopiar } from './BotaoCopiar'
import { LinhaDaColecao } from './LinhaDaColecao'
import { useFocoNaVizinha } from './useFocoNaVizinha'
import { Vazio } from '../../componentes/Vazio'

export function Favoritas() {
  const favoritas = useFavoritas()
  const colecoes = useListasDoUsuario()
  const alternar = useAlternarFavorita()
  const { linhas, focarVizinha } = useFocoNaVizinha('musicas-titulo')

  if (!favoritas || !colecoes) return null

  const grupos = faixasPorArtista(favoritas)
  const emOrdem = grupos.flatMap((g) => g.faixas)

  async function tirar(favorita: Favorita) {
    if (await alternar(favorita, [favorita])) focarVizinha(emOrdem, favorita)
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
    <div ref={linhas}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-tinta-suave">
          {contarAsFaixas(emOrdem.length)} de{' '}
          {grupos.length === 1 ? '1 artista' : `${grupos.length} artistas`}
        </p>
        <BotaoCopiar
          texto={textoParaCopiar(emOrdem)}
          aviso={avisoDeCopia(emOrdem.length)}
        />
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
                data-faixa={favorita.id}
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
