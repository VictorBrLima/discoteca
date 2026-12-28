// Escutar (decisões 0086 e 0091): o disco em todos os streamings onde ele está,
// sempre por link direto, em toda tela que convida a ouvir. Na primeira vez, o
// botão abre a lista; depois, vai direto ao último serviço usado, e a seta
// mostra os outros.

import { useQuery } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { anoDe } from '../dominio/datas'
import { separarLugares, type LugarParaOuvir } from '../dominio/ondeOuvir'
import { lembrarServico, useServicoLembrado } from '../servicoDeOuvir'
import { avisoDaEdicao } from './avisoDaEdicao'
import { useFontesDaBusca } from './busca/fontes'
import { Capa } from './Capa'
import { ACAO_NA_FAIXA } from './estilos'
import { IconeAbrir, IconeFechar, IconeForaDoApp, IconeTocar } from './icones'
import { useApareceu } from './useApareceu'
import { useOndeOuvir } from './useOndeOuvir'

interface Disco {
  id: string
  titulo: string
  data?: string | null
}

/** As frases ocupam a linha toda, na grade do cabeçalho e na fila da aba. */
const FRASE = 'col-span-full basis-full text-sm text-tinta-suave'

export function Escutar({
  disco,
  pedida,
  seguinte,
  secundario = false,
  semApple = false,
  estreito = false,
  curto = false,
  className = '',
}: {
  disco: Disco
  /** Na página do álbum: a edição do endereço (`?edicao=`), ou null. */
  pedida?: string | null
  /** O próximo depois deste: os links dele ficam prontos antes da vez. */
  seguinte?: { id: string } | null
  /** Só contorno, quando o amarelo da tela é de outra ação. */
  secundario?: boolean
  /** O selo da Apple, logo abaixo, já leva a ela (decisão 0080). */
  semApple?: boolean
  /** Numa coluna fina, sem o ícone, para o nome do serviço caber. */
  estreito?: boolean
  /**
   * Ao lado do título, no celular: só "Escutar", sem o nome do serviço, que o
   * leitor de tela ainda diz.
   */
  curto?: boolean
  /** Lugar do botão na grade de quem o usa. */
  className?: string
}) {
  // A loja da Apple aceita poucos pedidos por minuto: num carrossel, só os
  // discos que chegam à tela a procuram.
  const [apareceu, aoMontar] = useApareceu()
  const { consulta, lido, procurando, ...todos } = useOndeOuvir(
    disco,
    pedida,
    true,
    apareceu,
  )
  const lugares = todos.lugares.filter(
    (l) => !semApple || l.servico !== 'Apple Music',
  )
  // Só depois dos links deste: a fila do MusicBrainz atende um por segundo.
  const { musicbrainz } = useFontesDaBusca()
  const idSeguinte = seguinte?.id ?? ''
  useQuery({
    queryKey: ['edicoes', idSeguinte],
    queryFn: ({ signal }) => musicbrainz.edicoes(idSeguinte, { signal }),
    enabled: idSeguinte !== '' && consulta.isSuccess,
  })
  const lembrado = useServicoLembrado()
  const [aberta, setAberta] = useState(false)
  const gatilho = useRef<HTMLButtonElement>(null)
  // Escolher na lista troca o botão que a abriu: o foco vai ao que ficou.
  const jaAbriu = useRef(false)
  useEffect(() => {
    if (aberta) jaAbriu.current = true
    else if (jaAbriu.current) gatilho.current?.focus()
  }, [aberta])

  if (consulta.error)
    return (
      <p className={FRASE}>
        Não deu para buscar onde escutar este disco.{' '}
        <button
          type="button"
          aria-label={`Buscar de novo onde escutar ${disco.titulo}`}
          onClick={() => void consulta.refetch()}
          className={ACAO_NA_FAIXA}
        >
          Buscar de novo
        </button>
      </p>
    )

  // Se a resposta da Apple mudaria o botão, ele espera por ela, para não
  // trocar debaixo do dedo: com um lugar só que não é o de sempre, a chegada
  // dela abriria a escolha.
  const mudaria =
    !semApple &&
    (lembrado === 'Apple Music' ||
      (lugares.length === 1 && lugares[0].servico !== lembrado))
  if (!lido || (procurando && (lugares.length === 0 || mudaria)))
    return (
      <p
        ref={aoMontar}
        role="status"
        className={`inline-flex min-h-11 items-center justify-center rounded-md border border-dashed border-contorno px-4 text-sm text-tinta-suave max-[760px]:min-h-12 max-[760px]:w-full ${className}`}
      >
        Buscando
        {curto ? (
          <span className="sr-only"> onde escutar</span>
        ) : (
          ' onde escutar'
        )}
        …
      </p>
    )

  if (lugares.length === 0) {
    if (semApple) return null
    return (
      <p className={FRASE}>
        {lido.exibida === lido.original
          ? 'A Discoteca não tem um link para escutar este disco.'
          : pedida === undefined
            ? 'A edição que você escolheu não tem link para escutar.'
            : 'Esta edição não tem link para escutar.'}
      </p>
    )
  }

  const direto =
    lugares.length === 1
      ? lugares[0]
      : lugares.find((l) => l.servico === lembrado)
  const cores = secundario
    ? 'border border-contorno text-tinta hover:border-tinta hover:bg-superficie'
    : 'bg-primario text-primario-tinta hover:bg-primario-hover'
  const parte = `inline-flex min-h-11 items-center justify-center rounded-md transition-colors max-[760px]:min-h-12 ${cores}`
  const principal = `${parte} min-w-0 flex-1 gap-2 ${estreito ? 'px-2' : 'px-4'} py-0.5 text-center leading-tight font-semibold no-underline`

  return (
    <>
      <div
        ref={aoMontar}
        className={`flex gap-0.5 max-[760px]:w-full ${className}`}
      >
        {direto ? (
          <a
            href={direto.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Escutar no ${direto.servico}: ${disco.titulo}`}
            onClick={() => lembrarServico(direto.servico)}
            className={principal}
          >
            {!estreito && <IconeTocar className="size-[18px] flex-none" />}
            {/* Num lugar estreito, quebra só antes do serviço. */}
            <span className="min-w-0">
              Escutar
              {!curto && (
                <>
                  {' '}
                  <span className="inline-block">no {direto.servico}</span>
                </>
              )}
            </span>
          </a>
        ) : (
          <button
            ref={gatilho}
            type="button"
            aria-haspopup="dialog"
            aria-label={`Escutar ${disco.titulo}`}
            onClick={() => setAberta(true)}
            className={principal}
          >
            {!estreito && <IconeTocar className="size-[18px] flex-none" />}
            Escutar
          </button>
        )}
        {direto && lugares.length > 1 && (
          <button
            ref={gatilho}
            type="button"
            aria-haspopup="dialog"
            aria-label={`Escutar ${disco.titulo} em outro lugar`}
            onClick={() => setAberta(true)}
            className={`${parte} w-11 flex-none ${curto ? '' : 'max-[760px]:w-13'}`}
          >
            <IconeAbrir className="size-5" />
          </button>
        )}
      </div>
      {direto?.outraEdicao && (
        <p className={FRASE}>{avisoDaEdicao(direto.outraEdicao)}</p>
      )}
      {aberta && (
        <Lista
          disco={disco}
          lugares={lugares}
          noBotao={direto?.servico}
          comCapa={!semApple}
          aoFechar={() => setAberta(false)}
        />
      )}
    </>
  )
}

/** "Edição especial de 2017", quando o link não é do disco na tela. */
function edicaoDoLink({ outraEdicao }: LugarParaOuvir): string | undefined {
  if (!outraEdicao) return undefined
  const ano = anoDe(outraEdicao.edicao.date)
  return `${outraEdicao.marca ?? 'Outra edição'}${ano ? ` de ${ano}` : ''}`
}

/** A lista: no celular, presa no pé da tela; no computador, no centro. */
function Lista({
  disco,
  lugares,
  noBotao,
  comCapa,
  aoFechar,
}: {
  disco: Disco
  lugares: readonly LugarParaOuvir[]
  noBotao?: string
  comCapa: boolean
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const { principais, outros } = separarLugares(lugares)
  const spotify = principais.filter((l) => l.servico === 'Spotify')

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  const linhas = (lista: readonly LugarParaOuvir[]): ReactNode => (
    <ul>
      {lista.map((lugar) => {
        const edicao = edicaoDoLink(lugar)
        return (
          <li key={lugar.servico} className="border-t border-linha">
            <a
              href={lugar.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Escutar no ${lugar.servico}${edicao ? `, ${edicao}` : ''}`}
              onClick={() => {
                lembrarServico(lugar.servico)
                dialogo.current?.close()
              }}
              className="flex min-h-[52px] items-center gap-3 py-2 font-semibold transition-colors hover:text-destaque"
            >
              <span className="min-w-0 flex-1">
                {lugar.servico}
                {edicao && (
                  <span className="block text-sm font-normal text-tinta-suave">
                    {edicao}
                  </span>
                )}
              </span>
              {noBotao === lugar.servico && (
                <span className="text-sm text-destaque">No botão</span>
              )}
              <IconeForaDoApp className="size-[18px] flex-none text-tinta-suave" />
            </a>
          </li>
        )
      })}
    </ul>
  )

  // Fora da faixa: dentro dela, os tokens são os do cobalto.
  return createPortal(
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      onClick={(evento) => {
        // Só o fundo é o próprio dialog: o conteúdo o cobre inteiro.
        if (evento.target === dialogo.current) dialogo.current.close()
      }}
      className="mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-md border-t border-linha min-[760px]:m-auto min-[760px]:w-[min(420px,calc(100vw-32px))] min-[760px]:rounded-md min-[760px]:border bg-superficie text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)]"
    >
      <div className="px-4 pt-4 pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center gap-3">
          {comCapa && (
            <Capa
              titulo={disco.titulo}
              releaseGroup={disco.id}
              className="w-12"
            />
          )}
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
              Escutar {disco.titulo}
            </h2>
            <p className="text-sm text-tinta-suave">Abre direto no disco</p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => dialogo.current?.close()}
            className="-mr-2.5 inline-flex size-11 flex-none items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta"
          >
            <IconeFechar />
          </button>
        </div>
        {/* O Spotify pede um espaço só dele, longe dos outros. */}
        {spotify.length > 0 && <div className="mb-3">{linhas(spotify)}</div>}
        {linhas(principais.filter((l) => l.servico !== 'Spotify'))}
        {outros.length > 0 && (
          <details className="group border-t border-linha">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 text-[15px] text-tinta-suave [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                Mais {outros.length}: {outros.map((l) => l.servico).join(', ')}
              </span>
              <IconeAbrir className="size-5 flex-none group-open:rotate-180" />
            </summary>
            {linhas(outros)}
          </details>
        )}
        {lugares.length > 1 && (
          <p className="mt-3 text-sm text-tinta-suave">
            O botão lembra o último que você usou.
          </p>
        )}
      </div>
    </dialog>,
    document.body,
  )
}
