// Compartilhar um disco (decisão 0062): a imagem, com o que a pessoa escolher
// mostrar, e o link. Nada sai daqui sem um toque; a prévia é a própria imagem.

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAvisar } from '../../componentes/avisos'
import { baixarBlob } from '../../componentes/baixarArquivo'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  DIALOGO,
} from '../../componentes/estilos'
import {
  IconeBaixar,
  IconeCompartilhar,
  IconeCopiar,
} from '../../componentes/icones'
import { useAmbiente } from '../../contextoAmbiente'
import type { Nota, RetratoDeAlbum } from '../../dados/banco'
import { nomeDoArquivo } from '../../dominio/cartaz'
import { textoDasEstrelas } from '../../dominio/registro'
import { enderecoDaRota } from '../../enderecos'
import { ALTURA, carregarCapa, desenharCartaz, LARGURA } from './desenharCartaz'

interface Pronta {
  png: Blob
  /** Para o <img>; some com o diálogo. */
  endereco: string
}

/** O navegador abre o "Compartilhar" do aparelho com um arquivo? */
function compartilhaArquivo(arquivo: File): boolean {
  return navigator.canShare?.({ files: [arquivo] }) === true
}

/** Montado = aberto. */
export function CompartilharDisco({
  retrato,
  edicao,
  nota,
  resenha,
  aoFechar,
}: {
  retrato: RetratoDeAlbum
  /** A edição do endereço, que vai junto no link. */
  edicao: string | null
  nota?: Nota
  /** A da escuta mais recente. */
  resenha?: string
  aoFechar: () => void
}) {
  const { albumId, titulo, artista, ano } = retrato
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const ambiente = useAmbiente()
  const avisar = useAvisar()
  const [comNota, setComNota] = useState(true)
  const [comResenha, setComResenha] = useState(true)
  const [pronta, setPronta] = useState<Pronta>()
  const [falhou, setFalhou] = useState(false)
  // A capa vem uma vez só; mudar uma caixa redesenha com ela.
  const capa = useRef<ReturnType<typeof carregarCapa>>(undefined)

  const site = `${location.host}${ambiente.base}`.replace(/\/$/, '')
  const link =
    location.origin +
    enderecoDaRota(
      ambiente,
      `/album/${albumId}${edicao ? `?edicao=${encodeURIComponent(edicao)}` : ''}`,
    )
  const notaNaImagem = comNota ? nota : undefined
  const resenhaNaImagem = comResenha ? resenha : undefined

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  useEffect(() => {
    let vale = true
    let endereco: string | undefined
    capa.current ??= carregarCapa(albumId)
    capa.current
      .then((imagem) =>
        desenharCartaz(
          {
            albumId,
            titulo,
            artista,
            ano,
            nota: notaNaImagem,
            resenha: resenhaNaImagem,
            site,
          },
          imagem,
        ),
      )
      .then((png) => {
        if (!vale) return
        endereco = URL.createObjectURL(png)
        setPronta({ png, endereco })
        setFalhou(false)
      })
      .catch(() => {
        if (vale) setFalhou(true)
      })
    return () => {
      vale = false
      if (endereco) URL.revokeObjectURL(endereco)
      setPronta(undefined)
    }
  }, [albumId, titulo, artista, ano, notaNaImagem, resenhaNaImagem, site])

  const arquivo =
    pronta &&
    new File([pronta.png], nomeDoArquivo(titulo), { type: 'image/png' })
  const peloAparelho = arquivo !== undefined && compartilhaArquivo(arquivo)

  async function enviar() {
    if (!arquivo) return
    if (!peloAparelho) {
      baixarBlob(arquivo.name, arquivo)
      return
    }
    try {
      await navigator.share({ files: [arquivo], text: link })
    } catch (erro) {
      // Fechar o "Compartilhar" do aparelho não é uma falha.
      if ((erro as Error).name === 'AbortError') return
      baixarBlob(arquivo.name, arquivo)
    }
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(link)
      avisar({ texto: 'Link copiado.' })
      dialogo.current?.close()
    } catch {
      avisar({ texto: 'Não deu para copiar o link. Tente de novo.' })
    }
  }

  const descricao = [
    `${titulo}, de ${artista}${ano === null ? '' : `, ${ano}`}`,
    notaNaImagem !== undefined && textoDasEstrelas(notaNaImagem),
    resenhaNaImagem && 'com a sua resenha',
  ]
    .filter(Boolean)
    .join(', ')

  // Fora da faixa cobalto, que troca as cores do que está dentro dela.
  return createPortal(
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className={`${DIALOGO} max-h-[calc(100dvh-32px)] overflow-y-auto`}
    >
      <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
        Compartilhar {titulo}
      </h2>
      <div
        aria-busy={!pronta && !falhou}
        style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}
        className="mx-auto mt-4 flex h-[min(42dvh,420px)] max-w-full items-center justify-center overflow-hidden rounded-sm bg-superficie-elevada"
      >
        {pronta && (
          <img
            src={pronta.endereco}
            alt={`Imagem para compartilhar: ${descricao}`}
            className="size-full object-contain"
          />
        )}
        {!pronta && (
          <p role="status" className="px-4 text-center text-tinta-suave">
            {falhou
              ? 'Não deu para fazer a imagem. O link continua valendo.'
              : 'Fazendo a imagem…'}
          </p>
        )}
      </div>
      {(nota !== undefined || resenha) && (
        <fieldset className="mt-3 flex flex-wrap gap-x-6">
          <legend className="sr-only">O que mostrar na imagem</legend>
          {nota !== undefined && (
            <Caixa
              nome="Mostrar minha nota"
              marcada={comNota}
              aoMudar={setComNota}
            />
          )}
          {resenha && (
            <Caixa
              nome="Mostrar minha resenha"
              marcada={comResenha}
              aoMudar={setComResenha}
            />
          )}
        </fieldset>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!pronta}
          onClick={() => void enviar()}
          className={BOTAO_PRIMARIO}
        >
          {peloAparelho ? <IconeCompartilhar /> : <IconeBaixar />}
          {peloAparelho ? 'Compartilhar imagem' : 'Baixar imagem'}
        </button>
        <button
          type="button"
          onClick={() => void copiarLink()}
          className={BOTAO_SECUNDARIO}
        >
          <IconeCopiar />
          Copiar link
        </button>
        <button
          type="button"
          onClick={() => dialogo.current?.close()}
          className={BOTAO_FANTASMA}
        >
          Fechar
        </button>
      </div>
    </dialog>,
    document.body,
  )
}

function Caixa({
  nome,
  marcada,
  aoMudar,
}: {
  nome: string
  marcada: boolean
  aoMudar: (marcada: boolean) => void
}) {
  return (
    <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5">
      <input
        type="checkbox"
        checked={marcada}
        onChange={(e) => aoMudar(e.target.checked)}
        className="size-[18px] flex-none"
      />
      {nome}
    </label>
  )
}
