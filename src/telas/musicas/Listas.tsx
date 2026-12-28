// As listas do usuário, de discos (decisão 0065) e de músicas (história 78),
// numa grade de capas só, com o filtro e o botão de criar (decisão 0088).

import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { BOTAO_PRIMARIO } from '../../componentes/estilos'
import { IconeMais } from '../../componentes/icones'
import { useFocoAoFechar } from '../../componentes/useFocoAoFechar'
import { Vazio } from '../../componentes/Vazio'
import type { ItemDeLista, Lista } from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import {
  contarAsFaixas,
  contarOsDiscos,
  discosDaLista,
  ehDeDiscos,
  listasEmOrdem,
} from '../../dominio/colecoes'
import { MosaicoDaLista } from './MosaicoDaLista'
import { NovaLista } from './NovaLista'

const FILTROS = ['Todas', 'De músicas', 'De discos'] as const

export function Listas() {
  const colecoes = useListasDoUsuario()
  const navegar = useNavigate()
  const [criando, setCriando] = useState(false)
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>('Todas')
  const botao = useFocoAoFechar(criando)
  if (!colecoes) return null
  const { listas, deDiscos, itens } = colecoes
  // Com um tipo só, não há o que filtrar; o filtro volta com o outro.
  const comFiltro = listas.length > 0 && deDiscos.length > 0
  const visiveis = !comFiltro
    ? [...listas, ...deDiscos]
    : filtro === 'De músicas'
      ? listas
      : filtro === 'De discos'
        ? deDiscos
        : listasEmOrdem([...listas, ...deDiscos])
  const semNada = visiveis.length === 0

  const nova = (
    <button
      ref={botao}
      type="button"
      aria-haspopup="dialog"
      onClick={() => setCriando(true)}
      className={`${BOTAO_PRIMARIO} ${semNada ? '' : 'min-[761px]:ml-auto max-[760px]:w-full'}`}
    >
      <IconeMais className="size-[18px]" />
      Nova lista
    </button>
  )

  return (
    <>
      {semNada ? (
        <Vazio
          titulo="Nenhuma lista ainda"
          texto="Junte músicas soltas ou discos inteiros, na ordem que você quiser. Também dá para começar pelo + ao lado de uma faixa, na página de um álbum."
        >
          {nova}
        </Vazio>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4">
            {comFiltro && (
              <div
                role="group"
                aria-label="Quais listas"
                className={LINHA_DE_CHIPS}
              >
                {FILTROS.map((nome) => (
                  <Chip
                    key={nome}
                    nome={nome}
                    marcado={nome === filtro}
                    aoTocar={() => setFiltro(nome)}
                  />
                ))}
              </div>
            )}
            {nova}
          </div>
          <ul
            aria-label="Suas listas"
            className="mt-6 grid grid-cols-4 gap-x-6 gap-y-8 max-[1000px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-4 max-[760px]:gap-y-6"
          >
            {visiveis.map((lista) => (
              <li key={lista.id} className="min-w-0">
                <CartaoDaLista lista={lista} itens={itens} />
              </li>
            ))}
          </ul>
        </>
      )}
      {criando && (
        <NovaLista
          aoFechar={() => setCriando(false)}
          // A lista nova abre pronta para receber o que vai nela.
          aoCriar={(lista) =>
            void navegar(`/listas/${lista.id}`, { state: { adicionar: true } })
          }
        />
      )}
    </>
  )
}

function CartaoDaLista({
  lista,
  itens,
}: {
  lista: Lista
  /** Os de todas as listas. */
  itens: readonly ItemDeLista[]
}) {
  const deDiscos = ehDeDiscos(lista)
  return (
    <Link
      to={`/listas/${lista.id}`}
      className="group block rounded-sm no-underline outline-offset-4"
    >
      <MosaicoDaLista
        discos={discosDaLista(lista, itens)}
        deDiscos={deDiscos}
        className="w-full"
      />
      <span className="mt-2.5 block leading-snug font-semibold break-words group-hover:underline">
        {lista.nome}
      </span>{' '}
      <span className="block text-sm text-tinta-suave">
        {deDiscos
          ? contarOsDiscos(lista.discos.length)
          : contarAsFaixas(itens.filter((i) => i.listaId === lista.id).length)}
      </span>
    </Link>
  )
}
