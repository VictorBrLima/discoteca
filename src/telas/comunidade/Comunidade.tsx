// Comunidade (Fase 9, docs/fase-9.md): a timeline com o que publicam as
// pessoas que você segue (e o que você publica), a busca de pessoas e as
// curtidas que as suas publicações receberam.

import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { BOTAO_SECUNDARIO, CAMPO } from '../../componentes/estilos'
import { Vazio } from '../../componentes/Vazio'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Avatar } from './Avatar'
import { CartaoDaPublicacao } from './CartaoDaPublicacao'
import { CorrecoesNaComunidade } from './CorrecoesNaComunidade'
import {
  useBuscaDePessoas,
  useCurtidasRecebidas,
  useFeed,
  useMarcarCurtidasVistas,
  useServicoDaComunidade,
} from './useComunidade'

export function Comunidade() {
  useTituloDaPagina('Comunidade')
  const comunidade = useServicoDaComunidade()

  return (
    <section aria-labelledby="comunidade-titulo">
      <h1
        id="comunidade-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Comunidade
      </h1>
      {!comunidade ? (
        <div className="mt-6">
          <Vazio
            titulo="A comunidade precisa da conta"
            texto="Entre com a sua conta para ver e publicar resenhas e listas."
          />
        </div>
      ) : (
        // No celular: a busca, o feed e as curtidas; na tela larga, o feed
        // à esquerda e as outras duas na coluna da direita.
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-10 min-[1000px]:grid-cols-[minmax(0,1fr)_320px] min-[1000px]:grid-rows-[auto_1fr]">
          <div className="min-[1000px]:col-start-2 min-[1000px]:row-start-1">
            <EncontrarPessoas />
          </div>
          <div className="min-[1000px]:col-start-1 min-[1000px]:row-span-2 min-[1000px]:row-start-1">
            <Timeline />
          </div>
          <div className="grid gap-10 min-[1000px]:col-start-2 min-[1000px]:row-start-2">
            <CurtidasRecebidas />
            <CorrecoesNaComunidade />
          </div>
        </div>
      )}
    </section>
  )
}

function Timeline() {
  const feed = useFeed()
  const publicacoes = feed.data?.pages.flat() ?? []

  return (
    <section aria-labelledby="timeline-titulo" className="max-w-[44rem]">
      <h2
        id="timeline-titulo"
        className="border-b border-linha pb-2 tipo-titulo"
      >
        De quem você segue
      </h2>
      {feed.isPending ? (
        <EscolhendoODisco texto="Carregando…" className="py-8" />
      ) : feed.isError ? (
        <p className="mt-4 text-tinta-suave">
          Não deu para carregar a comunidade. Confira a conexão e volte aqui.
        </p>
      ) : publicacoes.length === 0 ? (
        <div className="mt-4">
          <Vazio
            titulo="Nada por aqui ainda"
            texto="Siga pessoas para ver as resenhas e listas que elas publicam. As suas entram aqui também: use Publicar numa escuta do Álbum ou numa das suas listas."
          />
        </div>
      ) : (
        <>
          {publicacoes.map((p) => (
            <CartaoDaPublicacao key={p.id} publicacao={p} />
          ))}
          {feed.hasNextPage && (
            <button
              type="button"
              disabled={feed.isFetchingNextPage}
              onClick={() => void feed.fetchNextPage()}
              className={`mt-4 ${BOTAO_SECUNDARIO} disabled:opacity-60`}
            >
              Ver mais
            </button>
          )}
        </>
      )}
    </section>
  )
}

function EncontrarPessoas() {
  const id = useId()
  const [texto, setTexto] = useState('')
  const [buscado, setBuscado] = useState('')
  // Espera a pessoa parar de digitar.
  useEffect(() => {
    const espera = setTimeout(() => setBuscado(texto), 300)
    return () => clearTimeout(espera)
  }, [texto])
  const { data: pessoas, isFetching } = useBuscaDePessoas(buscado)
  const procurando = buscado.trim().replace(/^@/, '').length >= 2

  return (
    <section aria-labelledby={`${id}-titulo`}>
      <h2
        id={`${id}-titulo`}
        className="border-b border-linha pb-2 tipo-titulo"
      >
        Encontrar pessoas
      </h2>
      <label htmlFor={`${id}-campo`} className="mt-4 block tipo-rotulo">
        Nome ou @
      </label>
      <input
        id={`${id}-campo`}
        type="search"
        autoComplete="off"
        spellCheck={false}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className={`mt-2 ${CAMPO}`}
      />
      <div aria-live="polite">
        {procurando && pessoas && pessoas.length === 0 && !isFetching && (
          <p className="mt-3 text-tinta-suave">Ninguém com esse nome ou @.</p>
        )}
        {procurando && pessoas && pessoas.length > 0 && (
          <ul className="mt-2">
            {pessoas.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/pessoa/${p.arroba}`}
                  className="flex min-h-14 items-center gap-3 rounded-md px-2 -mx-2 hover:bg-superficie"
                >
                  <Avatar perfil={p} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {p.nome ?? `@${p.arroba}`}
                    </span>
                    <span className="block text-sm text-tinta-suave">
                      @{p.arroba}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function CurtidasRecebidas() {
  const id = useId()
  const { data } = useCurtidasRecebidas()
  const marcar = useMarcarCurtidasVistas()
  // Abrir a Comunidade marca como vistas as curtidas mostradas.
  const maisNova = data?.[0]?.em
  useEffect(() => {
    if (maisNova) void marcar(maisNova)
  }, [maisNova, marcar])
  if (!data || data.length === 0) return null

  return (
    <section aria-labelledby={`${id}-titulo`}>
      <h2
        id={`${id}-titulo`}
        className="border-b border-linha pb-2 tipo-titulo"
      >
        Curtiram o que você publicou
      </h2>
      <ul className="mt-2">
        {data.slice(0, 8).map((c) => (
          <li
            key={`${c.publicacaoId}-${c.quem.arroba}`}
            className="flex items-center gap-3 py-2"
          >
            <Avatar perfil={c.quem} className="size-8" />
            <p className="min-w-0 text-sm">
              <Link
                to={`/pessoa/${c.quem.arroba}`}
                className="font-semibold hover:underline"
              >
                @{c.quem.arroba}
              </Link>{' '}
              curtiu a sua {c.tipo === 'resenha' ? 'resenha de' : 'lista'}{' '}
              <span className="font-semibold">{c.titulo}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
