import { useEffect, useId, useRef, useState } from 'react'
import { Capa } from '../../componentes/Capa'
import { IconeSeta } from '../../componentes/icones'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import {
  moverNaLista,
  TAMANHO_DA_VITRINE,
  vitrine,
  vitrineValida,
} from '../../dominio/perfil'
import { normalizar } from '../../dominio/texto'

const BOTAO_PEQUENO =
  'inline-flex size-11 flex-none items-center justify-center rounded-md border border-contorno transition-colors hover:border-tinta disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-contorno'

/**
 * O diálogo da vitrine (Fase 2): a ordem dos escolhidos com ↑, ↓ e Tirar, e
 * os discos ouvidos, com busca, para pôr. Cada toque já fica salvo.
 */
export function EditarVitrine({
  ids,
  ouvidos,
  aoFechar,
}: {
  ids: string[]
  ouvidos: RetratoDeAlbum[]
  aoFechar: () => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()
  const banco = useBanco()
  const [texto, setTexto] = useState('')
  const escolhidos = vitrine(ids, ouvidos)
  const cheia = escolhidos.length >= TAMANHO_DA_VITRINE
  const naVitrine = new Set(escolhidos.map((d) => d.albumId))
  const procurado = normalizar(texto.trim())
  const disponiveis = ouvidos.filter(
    (d) =>
      !naVitrine.has(d.albumId) &&
      (!procurado ||
        normalizar(`${d.titulo} ${d.artista}`).includes(procurado)),
  )

  // Montado = aberto, como os outros diálogos.
  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  /**
   * Relê a vitrine guardada antes de mudar: dois toques rápidos não se
   * sobrepõem, porque cada um parte do que o outro gravou.
   */
  const guardar = (mudar: (atual: RetratoDeAlbum[]) => RetratoDeAlbum[]) =>
    banco.transaction('rw', banco.configuracoes, async () => {
      const guardada = await banco.configuracoes.get('vitrine')
      const atual = vitrine(
        vitrineValida(guardada?.valor) ? guardada.valor : [],
        ouvidos,
      )
      await banco.configuracoes.put({
        chave: 'vitrine',
        valor: mudar(atual)
          .slice(0, TAMANHO_DA_VITRINE)
          .map((d) => d.albumId),
      })
    })

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className="m-auto w-[min(600px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] max-[480px]:p-4"
    >
      <h2 id={`${id}-titulo`} className="tipo-titulo">
        Seus cinco discos
      </h2>
      <p className="mt-1 text-tinta-suave">
        {escolhidos.length} de {TAMANHO_DA_VITRINE} escolhidos. As mudanças
        ficam salvas na hora.
      </p>
      {escolhidos.length > 0 && (
        <ol aria-label="Na vitrine" className="mt-4 flex flex-col gap-2">
          {escolhidos.map((d, i) => (
            <li key={d.albumId} className="flex items-center gap-3">
              <span className="w-4 flex-none text-right font-semibold text-tinta-suave tabular-nums">
                {i + 1}
              </span>
              <Capa
                titulo={d.titulo}
                releaseGroup={d.albumId}
                className="size-11 flex-none"
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold break-words">
                  {d.titulo}
                </span>
                <span className="line-clamp-2 text-sm break-words text-tinta-suave">
                  {d.artista}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Subir ${d.titulo}`}
                disabled={i === 0}
                onClick={() => guardar((atual) => moverNaLista(atual, i, -1))}
                className={BOTAO_PEQUENO}
              >
                <IconeSeta className="size-5 rotate-90" />
              </button>
              <button
                type="button"
                aria-label={`Descer ${d.titulo}`}
                disabled={i === escolhidos.length - 1}
                onClick={() => guardar((atual) => moverNaLista(atual, i, 1))}
                className={BOTAO_PEQUENO}
              >
                <IconeSeta className="size-5 -rotate-90" />
              </button>
              <button
                type="button"
                onClick={() =>
                  guardar((atual) =>
                    atual.filter((e) => e.albumId !== d.albumId),
                  )
                }
                className="inline-flex min-h-11 flex-none items-center rounded-md px-3 font-semibold transition-colors hover:bg-superficie-elevada max-[480px]:px-2"
              >
                Tirar
              </button>
            </li>
          ))}
        </ol>
      )}
      <label
        htmlFor={`${id}-campo`}
        className="mt-6 block border-t border-linha pt-5 font-semibold"
      >
        Seus discos ouvidos
      </label>
      <input
        id={`${id}-campo`}
        type="search"
        autoComplete="off"
        placeholder="Filtrar por disco ou artista"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-md border border-contorno bg-fundo px-3 text-tinta placeholder:text-tinta-suave focus:border-destaque focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque"
      />
      <p role="status" className="mt-2 min-h-6 text-sm text-tinta-suave">
        {cheia
          ? 'A vitrine está cheia. Tire um disco para pôr outro.'
          : disponiveis.length === 0
            ? 'Nenhum disco ouvido com esse nome.'
            : ''}
      </p>
      {disponiveis.length > 0 && (
        <ul className="-mx-2 max-h-[min(320px,40vh)] overflow-y-auto">
          {disponiveis.map((d) => (
            <li key={d.albumId}>
              <button
                type="button"
                disabled={cheia}
                onClick={() =>
                  guardar((atual) =>
                    atual.some((e) => e.albumId === d.albumId)
                      ? atual
                      : [...atual, d],
                  )
                }
                className="flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-superficie-elevada disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <Capa
                  titulo={d.titulo}
                  releaseGroup={d.albumId}
                  className="size-11 flex-none"
                />
                <span className="min-w-0">
                  <span className="line-clamp-2 font-semibold break-words">
                    {d.titulo}
                  </span>
                  <span className="line-clamp-2 text-sm break-words text-tinta-suave">
                    {d.artista}
                  </span>
                </span>
                <span className="sr-only">: pôr na vitrine</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={() => dialogo.current?.close()}
          className="inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover"
        >
          Pronto
        </button>
      </div>
    </dialog>
  )
}
