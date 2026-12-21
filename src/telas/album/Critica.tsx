// A aba Crítica do álbum (histórias 52, 53 e 57 a 60; decisão 0027). Trancada,
// ela não consulta nada: o conteúdo só monta quando está liberado.

import { useEffect, useId, useRef, useState } from 'react'
import { ErroApi } from '../../api'
import { useAvisar } from '../../componentes/avisos'
import { AvisoErro } from '../../componentes/AvisoErro'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeCadeado } from '../../componentes/icones'
import type { Nota } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { revelarCritica } from '../../dados/opiniao'
import type { CriticaDoDisco } from '../../dominio/critica'
import { textoDaNota } from '../../dominio/registro'
import { useCritica, useNotaDoPublico } from './useCritica'

export function Critica({
  albumId,
  nota,
}: {
  albumId: string
  /** Sua nota. */
  nota: Nota | undefined
}) {
  const critica = useCritica(albumId)
  const publico = useNotaDoPublico(albumId)

  if (critica.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={critica.error}
        temDado={false}
        aoTentarDeNovo={() => void critica.refetch()}
      />
    )
  // As duas juntas: a linha do público não entra depois, empurrando o resto.
  if (!critica.data || publico.isPending)
    return (
      <p role="status" className="text-tinta-suave">
        Buscando a crítica…
      </p>
    )

  const { media, quantasNaMedia, fontes, premios } = critica.data
  return (
    <>
      <h3 className="tipo-titulo">Você × crítica</h3>
      <ul className="mt-3 grid gap-2.5">
        <Comparada nome="Você" nota={nota} vazia="Sem nota" cor="bg-estrela" />
        <Comparada
          nome="Média da crítica"
          detalhe={
            quantasNaMedia === 1 ? '1 fonte' : `${quantasNaMedia} fontes`
          }
          nota={media ?? undefined}
          vazia="Sem notas da crítica"
          cor="bg-tinta"
        />
        {publico.data && (
          <Comparada
            nome="Público"
            detalhe={
              publico.data.votos === 1
                ? '1 voto'
                : `${publico.data.votos} votos`
            }
            nota={publico.data.nota}
            cor="bg-cobalto"
          />
        )}
      </ul>
      {fontes.length > 0 && <Fontes fontes={fontes} />}
      {premios.length > 0 && <Premios premios={premios} />}
      <p className="mt-6 text-sm text-tinta-suave">
        {publico.data
          ? 'Crítica e prêmios do Wikidata; público do MusicBrainz.'
          : 'Dados do Wikidata.'}
      </p>
    </>
  )
}

/** Uma linha do comparativo: o nome, a barra de 0 a 5 e a nota. */
function Comparada({
  nome,
  detalhe,
  nota,
  vazia,
  cor,
}: {
  nome: string
  detalhe?: string
  nota: number | undefined
  /** O texto no lugar da nota que não existe. */
  vazia?: string
  cor: string
}) {
  return (
    <li className="grid min-h-9 grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-4 max-[380px]:grid-cols-[7.5rem_minmax(0,1fr)_2rem] max-[380px]:gap-x-3">
      <span className="leading-tight">
        {nome}
        {nota !== undefined && detalhe && (
          <span className="block text-sm text-tinta-suave">{detalhe}</span>
        )}
      </span>
      {nota === undefined ? (
        <span className="col-span-2 text-tinta-suave">{vazia}</span>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="h-2.5 overflow-hidden rounded-[2px] bg-superficie-elevada"
          >
            <span
              className={`block h-full ${cor}`}
              style={{ width: `${nota * 20}%` }}
            />
          </span>
          <span className="text-right font-semibold">
            {textoDaNota(nota)}
            <span className="sr-only"> de 5 estrelas</span>
          </span>
        </>
      )}
    </li>
  )
}

const LINHA = 'flex justify-between gap-4 border-b border-linha/60 py-2.5'

function Fontes({ fontes }: Pick<CriticaDoDisco, 'fontes'>) {
  return (
    <>
      <h3 className="mt-7 tipo-titulo">Fontes</h3>
      <ul className="mt-1.5">
        {fontes.map(({ fonte, nota }, i) => (
          <li key={i} className={LINHA}>
            <span className="min-w-0 break-words">{fonte}</span>
            <span className="flex-none text-tinta-suave">{nota}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Premios({ premios }: Pick<CriticaDoDisco, 'premios'>) {
  return (
    <>
      <h3 className="mt-7 tipo-titulo">Prêmios e indicações</h3>
      <ul className="mt-1.5">
        {premios.map(({ nome, ano, ganhou }, i) => (
          <li key={i} className={LINHA}>
            <span className="min-w-0 break-words">{nome}</span>
            <span className="flex-none text-tinta-suave tabular-nums">
              {[ganhou ? 'Ganhou' : 'Indicado', ano]
                .filter((parte) => parte !== null)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Antes da escuta (DESIGN.md, Bloco trancado). */
export function CriticaTrancada({
  albumId,
  titulo,
  aoRevelar,
  nivel: Titulo = 'h3',
}: {
  albumId: string
  titulo: string
  aoRevelar: () => void
  /** O título do bloco, pelo lugar dele na página. */
  nivel?: 'h2' | 'h3'
}) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <div className="flex items-start gap-3.5 rounded-md border border-dashed border-contorno px-5 py-5">
      <IconeCadeado className="mt-0.5 size-5 flex-none text-destaque" />
      <div className="min-w-0">
        <Titulo className="tipo-titulo">
          A crítica abre depois da sua escuta
        </Titulo>
        <p className="mt-1.5 text-tinta-suave">
          Sua opinião vem primeiro. Registre uma escuta para ver as notas da
          crítica, a do público, os prêmios e o estudo do disco.
        </p>
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          Revelar agora
        </button>
      </div>
      {confirmando && (
        <ConfirmarRevelacao
          albumId={albumId}
          titulo={titulo}
          aoRevelar={aoRevelar}
          aoFechar={() => setConfirmando(false)}
        />
      )}
    </div>
  )
}

function ConfirmarRevelacao({
  albumId,
  titulo,
  aoRevelar,
  aoFechar,
}: {
  albumId: string
  titulo: string
  aoRevelar: () => void
  aoFechar: () => void
}) {
  const id = useId()
  const banco = useBanco()
  const avisar = useAvisar()
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  async function revelar() {
    try {
      await revelarCritica(banco, albumId)
      dialogo.current?.close()
      aoRevelar()
    } catch {
      dialogo.current?.close()
      avisar({ texto: 'Não deu para guardar a revelação. Tente de novo.' })
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onClose={aoFechar}
      className="m-auto w-[min(460px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)]"
    >
      <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
        Revelar a crítica de {titulo}?
      </h2>
      <p id={`${id}-texto`} className="mt-2 text-tinta-suave">
        As notas, os prêmios e o estudo vão aparecer antes da sua opinião. Vale
        só para este disco, e não dá para esconder de novo.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void revelar()}
          className="inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover"
        >
          Revelar
        </button>
        <button
          type="button"
          onClick={() => dialogo.current?.close()}
          className={BOTAO_SECUNDARIO}
        >
          Ouvir antes
        </button>
      </div>
    </dialog>
  )
}
