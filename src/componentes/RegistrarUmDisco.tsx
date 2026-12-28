// Registrar uma escuta a partir de qualquer tela (decisão 0093): o botão do
// Início e a barra do celular pedem, e o Layout, com este provedor, mostra a
// escolha do disco e depois o diálogo de escuta.

import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { RetratoDeAlbum } from '../dados/banco'
import { useJornadas } from '../dados/consultasDaJornada'
import { useJornadasProprias } from '../dados/consultasDasJornadasProprias'
import { suasTrilhas, useTrilhasLidas } from '../dados/consultasDasTrilhas'
import { useBanco } from '../dados/contextoBanco'
import { TRILHAS } from '../dados/trilhas/catalogo'
import { naSuaVez, type DiscoNaVez } from '../dominio/naSuaVez'
import { retratoDoDisco } from '../dominio/registro'
import { retratoDoAlbum } from '../telas/album/retratoDoAlbum'
import { useFontesDaBusca } from './busca/fontes'
import { TentarDeNovo } from './busca/BotaoDaBusca'
import { useBusca } from './busca/useBusca'
import { Capa } from './Capa'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from './estilos'
import { FOLHA_NO_CELULAR, tocouFora } from './folha'
import { IconeBuscar, IconeFechar, IconeMais, IconeRegistrar } from './icones'
import { RegistrarEscuta, type EscutaAberta } from './RegistrarEscuta'
import {
  ContextoDoRegistroDeEscuta,
  useRegistroDeEscuta,
  type Troca,
} from './registroDeEscuta'
import { useCelular } from './useCelular'
import { modoDoRegistro, useEscutaAoEntrar } from './useEscutaAoEntrar'

/** Quantos álbuns a lista do diálogo mostra. */
const RESULTADOS = 8

/**
 * O botão do topo da coluna do Início (F1-16, decisão 0032). Abaixo de 1000px
 * ele fica no alto da coluna principal; no celular, é o do meio da barra.
 */
export function BotaoRegistrarUmaEscuta({
  primario,
}: {
  /** Falso com o Escutar das jornadas à vista: um amarelo por tela. */
  primario: boolean
}) {
  const registro = useRegistroDeEscuta()
  return (
    <button
      type="button"
      onClick={() => registro?.escolherDisco()}
      className={`${primario ? BOTAO_PRIMARIO : BOTAO_SECUNDARIO} min-h-12 w-full justify-center`}
    >
      <IconeMais className="size-5" />
      Registrar escuta
    </button>
  )
}

/** Guarda os dois diálogos, fora das telas que os pedem. */
export function ProvedorDoRegistroDeEscuta({
  children,
}: {
  children: ReactNode
}) {
  const banco = useBanco()
  const daTela = useRef<(() => void) | null>(null)
  const [escolhendo, setEscolhendo] = useState<{ troca?: Troca }>()
  const [aberta, setAberta] = useState<EscutaAberta>()
  /** O que a tela do disco faz depois de salvar, ao voltar a ele. */
  const [aoRegistrar, setAoRegistrar] = useState<() => void>()
  // Só chega aqui o que a tela não concluiu: o registro pedido pela barra.
  useEscutaAoEntrar(setAberta)

  const escolherDisco = useCallback(
    (troca?: Troca) => setEscolhendo({ troca }),
    [],
  )
  const valor = useMemo(
    () => ({
      escolherDisco,
      registrar: () => (daTela.current ?? escolherDisco)(),
      assumir: (registrar: () => void) => {
        daTela.current = registrar
        return () => {
          if (daTela.current === registrar) daTela.current = null
        }
      },
    }),
    [escolherDisco],
  )

  return (
    <ContextoDoRegistroDeEscuta value={valor}>
      {children}
      {escolhendo && (
        <EscolherDisco
          aoFechar={() => {
            setEscolhendo(undefined)
            // Desistiu de trocar: volta ao disco, com o que estava escrito.
            const { troca } = escolhendo
            if (!troca) return
            setAoRegistrar(() => troca.aoRegistrar)
            setAberta({ ...troca.anterior, rascunho: troca.rascunho })
          }}
          aoEscolher={async (retrato) => {
            const modo = await modoDoRegistro(banco, retrato.albumId)
            setEscolhendo(undefined)
            setAoRegistrar(undefined)
            setAberta({ modo, retrato, rascunho: escolhendo.troca?.rascunho })
          }}
        />
      )}
      {aberta && (
        <RegistrarEscuta
          key={aberta.retrato.albumId}
          aberto={aberta}
          aoRegistrar={aoRegistrar}
          aoFechar={() => {
            setAberta(undefined)
            setAoRegistrar(undefined)
          }}
        />
      )}
    </ContextoDoRegistroDeEscuta>
  )
}

const LINHA =
  'flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-superficie-elevada disabled:cursor-wait'

function LinhaDoDisco({
  albumId,
  titulo,
  detalhe,
  abrindo,
  aoTocar,
}: {
  albumId: string
  titulo: string
  detalhe: string
  /** O disco que está abrindo; as outras linhas esperam. */
  abrindo: string | undefined
  aoTocar: () => void
}) {
  return (
    <li>
      <button
        type="button"
        disabled={abrindo !== undefined}
        aria-busy={abrindo === albumId}
        onClick={aoTocar}
        className={LINHA}
      >
        <Capa
          titulo={titulo}
          releaseGroup={albumId}
          className="size-11 flex-none"
        />
        <span className="min-w-0">
          <span className="block font-semibold break-words">{titulo}</span>
          <span className="block text-sm break-words text-tinta-suave">
            {abrindo === albumId ? 'Abrindo…' : detalhe}
          </span>
        </span>
      </button>
    </li>
  )
}

function EscolherDisco({
  aoFechar,
  aoEscolher,
}: {
  aoFechar: () => void
  aoEscolher: (retrato: RetratoDeAlbum) => Promise<void>
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()
  const celular = useCelular()
  const [texto, setTexto] = useState('')
  const [abrindo, setAbrindo] = useState<string>()
  const [erro, setErro] = useState<string>()
  // O teclado cobre o pé da folha: depois de tocar no campo, ela cresce.
  const [alta, setAlta] = useState(false)
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const { resultados, buscandoRemotos, erroRemoto, tentarDeNovo } = useBusca(
    texto,
    'albuns',
    true,
  )
  const albuns = resultados
    .filter((r) => r.aba === 'albuns')
    .slice(0, RESULTADOS)
  const semTexto = !texto.trim()

  // Montado = aberto, como o diálogo de escuta.
  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  /** O retrato precisa do artista: vem do álbum, que a página também usa. */
  async function escolher(albumId: string) {
    setAbrindo(albumId)
    setErro(undefined)
    try {
      const { dado } = await consultas.fetchQuery({
        queryKey: ['album', albumId],
        queryFn: ({ signal }) => musicbrainz.album(albumId, { signal }),
        staleTime: Infinity,
      })
      await aoEscolher(retratoDoAlbum(albumId, dado))
    } catch {
      setErro('Não deu para abrir este disco agora. Tente de novo.')
      setAbrindo(undefined)
    }
  }

  const dica = 'Digite o nome do disco. O artista junto ajuda a achar.'
  const situacao = semTexto
    ? dica
    : albuns.length === 0
      ? buscandoRemotos
        ? 'Buscando…'
        : erroRemoto
          ? 'A Discoteca não conseguiu buscar agora.'
          : 'Nenhum disco com esse nome.'
      : undefined

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      onClick={(evento) => {
        if (celular && tocouFora(evento)) dialogo.current?.close()
      }}
      className={`m-auto w-[min(560px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] ${FOLHA_NO_CELULAR} ${alta ? 'max-[760px]:h-[92dvh]' : ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id={`${id}-titulo`}
          className="flex items-center gap-2.5 tipo-titulo"
        >
          {celular && <IconeRegistrar className="size-7 text-destaque" />}
          Registrar escuta
        </h2>
        {celular && (
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => dialogo.current?.close()}
            className="-mr-2.5 grid size-11 flex-none place-items-center rounded-md"
          >
            <IconeFechar />
          </button>
        )}
      </div>
      <label
        htmlFor={`${id}-campo`}
        className="mt-5 block font-semibold max-[760px]:mt-3"
      >
        Qual disco você ouviu?
      </label>
      <div className="relative mt-1.5">
        {celular && (
          <IconeBuscar className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-tinta-suave" />
        )}
        <input
          id={`${id}-campo`}
          type="search"
          autoComplete="off"
          value={texto}
          onFocus={() => setAlta(true)}
          onChange={(e) => setTexto(e.target.value)}
          className="h-11 w-full rounded-md border border-contorno bg-fundo px-3 text-tinta focus:border-destaque focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque max-[760px]:h-12 max-[760px]:pl-10"
        />
      </div>
      <p role="status" className="mt-3 min-h-6 text-sm text-tinta-suave">
        {erro ?? situacao}
      </p>
      {!semTexto && albuns.length === 0 && !buscandoRemotos && erroRemoto && (
        <TentarDeNovo aoTocar={tentarDeNovo} className="mt-2" />
      )}
      {celular && semTexto && (
        <NaSuaVez
          abrindo={abrindo}
          aoEscolher={(retrato) => void aoEscolher(retrato)}
        />
      )}
      {albuns.length > 0 && (
        <ul
          className={`-mx-2 mt-1 min-[760px]:max-h-[min(420px,50vh)] min-[760px]:overflow-y-auto ${alta ? 'max-[760px]:pb-[40dvh]' : ''}`}
        >
          {albuns.map((album) => (
            <LinhaDoDisco
              key={album.mbid}
              albumId={album.mbid}
              titulo={album.nome}
              detalhe={album.meta}
              abrindo={abrindo}
              aoTocar={() => void escolher(album.mbid)}
            />
          ))}
        </ul>
      )}
      {!celular && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="inline-flex min-h-11 items-center rounded-md border border-contorno px-4 font-semibold transition-colors hover:border-tinta"
          >
            Cancelar
          </button>
        </div>
      )}
    </dialog>
  )
}

/** Os próximos das jornadas e das trilhas, sem precisar escrever o nome. */
function NaSuaVez({
  abrindo,
  aoEscolher,
}: {
  abrindo: string | undefined
  aoEscolher: (retrato: RetratoDeAlbum) => void
}) {
  const id = useId()
  const discos = useNaSuaVez()
  if (discos.length === 0) return null
  return (
    <section aria-labelledby={id} className="mt-2">
      <h3 id={id} className="mb-1 font-semibold">
        Na sua vez
      </h3>
      <ul className="-mx-2">
        {discos.map(({ retrato, motivo }) => (
          <LinhaDoDisco
            key={retrato.albumId}
            albumId={retrato.albumId}
            titulo={retrato.titulo}
            detalhe={motivo}
            abrindo={abrindo}
            aoTocar={() => aoEscolher(retrato)}
          />
        ))}
      </ul>
    </section>
  )
}

/** Vazio até o banco dizer tudo: nenhuma linha entra depois das outras. */
function useNaSuaVez(): DiscoNaVez[] {
  const jornadas = useJornadas()
  const proprias = useJornadasProprias()
  const trilhas = useTrilhasLidas(TRILHAS)
  if (!jornadas || !proprias || !trilhas) return []
  return naSuaVez(
    [
      ...jornadas.map(({ nome, artistaId, proximo, mexidaEm }) => ({
        nome,
        mexidaEm,
        proximo: proximo && retratoDoDisco(proximo, nome, artistaId),
      })),
      ...proprias.map(({ jornada, progresso: { proximo }, mexidaEm }) => ({
        nome: jornada.nome,
        mexidaEm,
        proximo: proximo && {
          albumId: proximo.albumId,
          titulo: proximo.titulo,
          artista: proximo.artista,
          artistaId: proximo.artistaId,
          ano: proximo.ano,
          data: proximo.data,
        },
      })),
    ],
    suasTrilhas(trilhas).map(
      ({ trilha, progresso: { proximo }, mexidaEm }) => ({
        nome: trilha.nome,
        mexidaEm,
        proximo:
          proximo &&
          retratoDoDisco(
            { id: proximo.albumId, titulo: proximo.titulo, data: proximo.data },
            proximo.artista,
            proximo.artistaId,
          ),
      }),
    ),
  )
}
