// Comunidade (Fase 9, docs/fase-9.md; decisão 0068), em três abas: o que
// publicam as pessoas que você segue (e o que você publica), as resenhas em
// destaque e os avisos. Ao lado, a busca de pessoas e as correções. A aba fica
// no endereço (?aba=destaque ou ?aba=avisos).

import { useEffect, useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Abas } from '../../componentes/Abas'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { BOTAO_SECUNDARIO, CAMPO } from '../../componentes/estilos'
import { Vazio } from '../../componentes/Vazio'
import { Voltar } from '../../componentes/Voltar'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { useExplorarAcima } from '../acima'
import { Avatar } from './Avatar'
import { Avisos } from './Avisos'
import { CartaoDaPublicacao } from './CartaoDaPublicacao'
import { CorrecoesNaComunidade } from './CorrecoesNaComunidade'
import { EmDestaque } from './EmDestaque'
import {
  useAvisosNovos,
  useBuscaDePessoas,
  useFeed,
  useServicoDaComunidade,
} from './useComunidade'

const ABAS = ['seguindo', 'destaque', 'avisos'] as const
type Aba = (typeof ABAS)[number]

const NOMES: Record<Aba, string> = {
  seguindo: 'Seguindo',
  destaque: 'Em destaque',
  avisos: 'Avisos',
}

export function Comunidade() {
  useTituloDaPagina('Comunidade')
  const comunidade = useServicoDaComunidade()

  return (
    <section aria-labelledby="comunidade-titulo">
      <Voltar acima={useExplorarAcima()} />
      <h1
        id="comunidade-titulo"
        tabIndex={-1}
        className="mt-6 tipo-display outline-none"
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
        <AsAbas />
      )}
    </section>
  )
}

function AsAbas() {
  const [parametros] = useSearchParams()
  const novos = useAvisosNovos()
  const pedida = parametros.get('aba')
  const atual = ABAS.find((a) => a === pedida) ?? 'seguindo'
  return (
    // No celular, a busca de pessoas e as correções ficam depois das abas.
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-12 min-[1000px]:grid-cols-[minmax(0,1fr)_320px]">
      <div className="max-w-[44rem]">
        <div className="border-b border-linha">
          <Abas
            rotulo="A comunidade"
            atual={atual}
            abas={ABAS.map((aba) => ({
              id: aba,
              nome:
                aba === 'avisos' && novos > 0
                  ? `${NOMES[aba]} (${novos})`
                  : NOMES[aba],
              endereco:
                aba === 'seguindo' ? '/comunidade' : `/comunidade?aba=${aba}`,
              idDaAba: `comunidade-aba-${aba}`,
              idDoPainel: `comunidade-painel-${aba}`,
            }))}
          />
        </div>
        {ABAS.map((aba) => (
          <div
            key={aba}
            role="tabpanel"
            id={`comunidade-painel-${aba}`}
            aria-labelledby={`comunidade-aba-${aba}`}
            hidden={aba !== atual}
          >
            {aba !== atual ? null : aba === 'seguindo' ? (
              <Timeline />
            ) : aba === 'destaque' ? (
              <EmDestaque />
            ) : (
              <Avisos />
            )}
          </div>
        ))}
      </div>
      <div className="grid gap-10 min-[1000px]:pt-3">
        <EncontrarPessoas />
        <CorrecoesNaComunidade />
      </div>
    </div>
  )
}

function Timeline() {
  const feed = useFeed()
  const publicacoes = feed.data?.pages.flat() ?? []

  return (
    <>
      {feed.isPending ? (
        <EscolhendoODisco texto="Carregando…" className="py-8" />
      ) : feed.isError ? (
        <NaoCarregou oQue="a comunidade" consultas={[feed]} />
      ) : publicacoes.length === 0 ? (
        <div className="mt-4">
          <Vazio
            titulo="Nada por aqui ainda"
            texto="Siga pessoas para ver as resenhas e listas que elas publicam. As suas entram aqui também: use Publicar numa escuta do Álbum ou numa das suas listas."
          >
            {/* Como nas abas, substitui o endereço: o Voltar sai da Comunidade. */}
            <Link
              to="/comunidade?aba=destaque"
              replace
              className={BOTAO_SECUNDARIO}
            >
              Ver as resenhas em destaque
            </Link>
          </Vazio>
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
    </>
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
