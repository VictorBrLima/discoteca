// A janela de compartilhar uma jornada (decisão 0107): quem pode abrir, o link e
// o cartaz, que amplia para os dois formatos de imagem.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { baixarBlob } from '../../componentes/baixarArquivo'
import { Chip } from '../../componentes/Chip'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  FECHAR_DIALOGO,
  LINK,
} from '../../componentes/estilos'
import { FOLHA_NO_CELULAR, tocouFora } from '../../componentes/folha'
import {
  IconeAlerta,
  IconeBaixar,
  IconeCompartilhar,
  IconeFechar,
  IconeWhatsApp,
} from '../../componentes/icones'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { oQueManda } from '../../componentes/oQueManda'
import type { Perfil } from '../../conta/comunidade'
import { ErroDaJornada, type QuemAbre } from '../../conta/jornadas'
import type { Conta } from '../../conta/useConta'
import { useAmbiente } from '../../contextoAmbiente'
import type { JornadaPropria } from '../../dados/banco'
import {
  discosNaOrdem,
  rotaDoLink,
  textoDaOrdem,
} from '../../dominio/jornadasProprias'
import { enderecoDaRota } from '../../enderecos'
import { DialogoDoPerfil } from '../comunidade/DialogoDoPerfil'
import { useAcoesDaComunidade, useMeuPerfil } from '../comunidade/useComunidade'
import type { Formato } from './cartazDaJornada'
import { useCartazDaJornada } from './useCartazDaJornada'

const QUEM: { valor: QuemAbre; nome: string; explicacao: string }[] = [
  { valor: 'so-eu', nome: 'Só você', explicacao: 'Ninguém mais abre.' },
  {
    valor: 'seguidos',
    nome: 'Quem você segue',
    explicacao: 'Precisa ter conta na Discoteca.',
  },
  {
    valor: 'link',
    nome: 'Quem tiver o link',
    explicacao: 'Abre sem conta, mas não aparece na busca.',
  },
  {
    valor: 'publico',
    nome: 'Público geral',
    explicacao:
      'Abre sem conta e aparece na busca e na página dos artistas que estão nela.',
  },
]

const FORMATOS: { valor: Formato; nome: string }[] = [
  { valor: 'stories', nome: 'Stories' },
  { valor: 'publicacao', nome: 'Publicação' },
]

const nomeNoLink = ({ nome, arroba }: Perfil) => nome?.trim() || `@${arroba}`

/** Montada = aberta. */
export function CompartilharJornada({
  jornada,
  conta,
  aoFechar,
}: {
  jornada: JornadaPropria
  conta: Conta
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const cache = useQueryClient()
  const { jornadas } = conta.servico
  const chave = ['link-da-jornada', jornada.id]
  const link = useQuery({
    queryKey: chave,
    queryFn: () => jornadas.link(jornada.id),
  })
  const perfil = useMeuPerfil()
  const acoes = useAcoesDaComunidade()
  const [mudandoPara, setMudandoPara] = useState<QuemAbre>()
  const [pedindoPerfil, setPedindoPerfil] = useState<QuemAbre>()
  const [erro, setErro] = useState('')
  const [ampliada, setAmpliada] = useState(false)
  const titulo = useRef<HTMLHeadingElement>(null)
  const ampliou = useRef(false)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])
  // Trocou o conteúdo da janela: o foco vai ao título dela.
  useEffect(() => {
    if (ampliou.current !== ampliada) titulo.current?.focus()
    ampliou.current = ampliada
  }, [ampliada])

  const carregou = link.data !== undefined && perfil.data !== undefined
  const quem = mudandoPara ?? link.data?.quem ?? 'so-eu'
  const codigo =
    link.data && link.data.quem !== 'so-eu' ? link.data.codigo : undefined

  // Uma por vez para cada jornada, mesmo se a janela fechar e abrir no meio: a
  // última escolha é a que fica.
  const mudanca = useMutation({
    scope: { id: `link-da-jornada-${jornada.id}` },
    // Sem rede, falha na hora, em vez de esperar calada por ela.
    networkMode: 'always',
    async mutationFn(novo: QuemAbre) {
      // O link mostra o que está na conta: a jornada recém-guardada sobe antes.
      if (novo !== 'so-eu' && !(await conta.sincronizador.rodadaNova()))
        throw new ErroDaJornada('outro')
      cache.setQueryData(chave, await jornadas.compartilhar(jornada.id, novo))
    },
  })

  async function mudar(novo: QuemAbre) {
    setMudandoPara(novo)
    setErro('')
    try {
      await mudanca.mutateAsync(novo)
    } catch (e) {
      setErro(
        e instanceof ErroDaJornada && e.motivo === 'servidor-antigo'
          ? novo === 'publico'
            ? 'A Discoteca ainda não consegue abrir jornadas ao público geral. Nada mudou.'
            : 'A Discoteca ainda não consegue compartilhar jornadas. Nada mudou.'
          : 'Não deu para mudar quem pode abrir. Tente de novo.',
      )
    } finally {
      setMudandoPara(undefined)
    }
  }

  function escolher(novo: QuemAbre) {
    if (mudandoPara || novo === quem) return
    if (novo !== 'so-eu' && !perfil.data) setPedindoPerfil(novo)
    else void mudar(novo)
  }

  // Fora da faixa cobalto, que troca as cores do que está dentro dela.
  return createPortal(
    <>
      <dialog
        ref={dialogo}
        aria-labelledby={`${id}-titulo`}
        onClose={aoFechar}
        onClick={(evento) => {
          if (tocouFora(evento)) dialogo.current?.close()
        }}
        className={`m-auto ${ampliada ? 'w-[min(720px,calc(100vw-32px))]' : 'w-[min(520px,calc(100vw-32px))]'} rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] ${FOLHA_NO_CELULAR}`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            ref={titulo}
            id={`${id}-titulo`}
            tabIndex={-1}
            className="tipo-headline pt-1 outline-none"
          >
            {ampliada ? 'Imagem da jornada' : 'Compartilhar jornada'}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => dialogo.current?.close()}
            className={FECHAR_DIALOGO}
          >
            <IconeFechar />
          </button>
        </div>
        {link.isError || perfil.isError ? (
          <NaoCarregou
            oQue="as opções de compartilhar"
            consultas={[link, perfil]}
          />
        ) : !carregou ? (
          <p role="status" className="mt-4 text-tinta-suave">
            Carregando…
          </p>
        ) : link.data?.retirada ? (
          <div className="mt-4 flex items-start gap-3">
            <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
            <div className="min-w-0">
              <p>
                Esta jornada saiu do ar depois de uma denúncia. Ela continua na
                sua conta, mas ninguém mais abre o link.
              </p>
              <p className="mt-2 break-words">
                <b className="font-semibold">Motivo:</b> {link.data.retirada}
              </p>
              <Link to="/regras" className={`mt-3 inline-block ${LINK}`}>
                Regras da comunidade
              </Link>
            </div>
          </div>
        ) : (
          <>
            <fieldset hidden={ampliada} className="mt-4">
              <legend className="tipo-rotulo">Quem pode abrir</legend>
              {/* Botões, e não rádios: passar por eles com as setas não pode
                  abrir a jornada para ninguém. */}
              <div className="mt-1 divide-y divide-linha">
                {QUEM.map(({ valor, nome, explicacao }) => (
                  <button
                    key={valor}
                    type="button"
                    aria-pressed={valor === quem}
                    // Desligado, perderia o foco que acabou de receber.
                    aria-disabled={mudandoPara !== undefined}
                    onClick={() => escolher(valor)}
                    className="group flex w-full items-start gap-3 py-3 text-left focus-visible:-outline-offset-2 aria-disabled:cursor-wait"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 size-5 flex-none rounded-full transition-colors ${valor === quem ? 'border-[6px] border-destaque' : 'border-[1.5px] border-contorno group-hover:border-tinta'}`}
                    />
                    <span className="min-w-0">
                      <span className="block tipo-rotulo">{nome}</span>{' '}
                      <span className="mt-0.5 block text-sm text-tinta-suave">
                        {explicacao}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
            {erro && (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 font-semibold"
              >
                <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
                {erro}
              </p>
            )}
            {codigo && perfil.data ? (
              <LinkEImagem
                jornada={jornada}
                codigo={codigo}
                autor={nomeNoLink(perfil.data)}
                ampliada={ampliada}
                aoAmpliar={setAmpliada}
              />
            ) : (
              <p role="status" className="mt-3 text-sm text-tinta-suave">
                {mudandoPara && mudandoPara !== 'so-eu'
                  ? 'Preparando o link…'
                  : 'Escolha quem pode abrir para ter o link e a imagem.'}
              </p>
            )}
          </>
        )}
      </dialog>
      {pedindoPerfil && acoes && (
        <DialogoDoPerfil
          criar={acoes.criarPerfil}
          confirmar="Guardar e compartilhar"
          aoCriar={() => void mudar(pedindoPerfil)}
          aoFechar={() => setPedindoPerfil(undefined)}
        />
      )}
    </>,
    document.body,
  )
}

function LinkEImagem({
  jornada,
  codigo,
  autor,
  ampliada,
  aoAmpliar,
}: {
  jornada: JornadaPropria
  codigo: string
  autor: string
  ampliada: boolean
  aoAmpliar: (ampliada: boolean) => void
}) {
  const ambiente = useAmbiente()
  const [manda] = useState(oQueManda)
  const [formato, setFormato] = useState<Formato>('stories')
  const [recado, setRecado] = useState('')
  const link =
    location.origin + enderecoDaRota(ambiente, rotaDoLink(jornada.nome, codigo))
  const credito = `Uma jornada de ${autor}`
  const { cartaz, falhou } = useCartazDaJornada(
    {
      nome: jornada.nome,
      credito,
      ordem: textoDaOrdem(jornada, false),
      discos: discosNaOrdem(jornada),
    },
    formato,
  )

  async function copiar(copiado = 'Link copiado.') {
    try {
      await navigator.clipboard.writeText(link)
      setRecado(copiado)
    } catch {
      setRecado('Não deu para copiar o link. Tente de novo.')
    }
  }

  function baixar() {
    if (cartaz) baixarBlob(cartaz.arquivo.name, cartaz.arquivo)
  }

  async function enviarImagem() {
    if (!cartaz) return
    // Sem esperar: o "Compartilhar" do aparelho só abre logo depois do toque.
    void copiar('Link copiado. Nos Stories, cole na figurinha de link.')
    try {
      await navigator.share({ files: [cartaz.arquivo], text: link })
    } catch (erro) {
      // Fechar o "Compartilhar" do aparelho não é uma falha.
      if ((erro as Error).name !== 'AbortError') baixar()
    }
  }

  async function enviarLink() {
    try {
      await navigator.share({ title: jornada.nome, url: link })
    } catch (erro) {
      if ((erro as Error).name !== 'AbortError') await copiar()
    }
  }

  const imagem = (className: string, alt: string) =>
    cartaz ? (
      <img src={cartaz.url} alt={alt} className={`block ${className}`} />
    ) : (
      <span
        aria-hidden="true"
        className={`block animate-pulse bg-superficie-elevada motion-reduce:animate-none ${formato === 'stories' ? 'aspect-9/16' : 'aspect-4/5'} ${className}`}
      />
    )
  const oRecado = (
    <p role="status" className="min-h-5 text-sm font-semibold">
      {recado}
    </p>
  )

  if (!ampliada)
    return (
      <div className="mt-3 grid gap-4">
        <div className="flex items-stretch overflow-hidden rounded-md border border-contorno">
          <span className="min-w-0 flex-1 self-center truncate px-3 text-sm text-tinta-suave">
            {link.replace(/^https?:\/\//, '')}
          </span>
          <button
            type="button"
            onClick={() => void copiar()}
            className={`${BOTAO_PRIMARIO} rounded-none! -outline-offset-4`}
          >
            Copiar link
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setRecado('')
            aoAmpliar(true)
          }}
          className="flex w-full items-center gap-3.5 rounded-md border border-linha bg-fundo py-2.5 pr-3.5 pl-2.5 text-left transition-colors hover:border-contorno"
        >
          {imagem('w-[54px] flex-none rounded-[3px]', '')}
          <span className="min-w-0 flex-1">
            <span className="block tipo-rotulo">Imagem para compartilhar</span>{' '}
            <span className="block text-sm text-tinta-suave">
              Para Stories e publicações
            </span>
          </span>{' '}
          <span className="tipo-rotulo underline decoration-contorno underline-offset-4">
            Ampliar
          </span>
        </button>
        <p className="text-sm text-tinta-suave">
          Quem abrir vê “{credito}”, com o texto, a ordem e os motivos que você
          escreveu.
        </p>
        {oRecado}
      </div>
    )

  const largo = 'w-full justify-center'
  return (
    <div className="mt-4 grid grid-cols-[280px_minmax(0,1fr)] items-start gap-7 max-[760px]:grid-cols-1 max-[760px]:gap-4">
      <div className="mx-auto w-[280px] max-[760px]:w-[min(230px,60vw)]">
        {falhou ? (
          <p role="status" className="py-10 text-center text-tinta-suave">
            Não deu para fazer a imagem. O link continua valendo.
          </p>
        ) : (
          imagem(
            'w-full rounded-md',
            `Cartaz: ${jornada.nome}. ${credito}, com ${jornada.discos.length} discos.`,
          )
        )}
      </div>
      <div className="grid gap-3 max-[760px]:contents">
        <div
          role="group"
          aria-label="Formato"
          className="flex gap-2 max-[760px]:order-first"
        >
          {FORMATOS.map(({ valor, nome }) => (
            <Chip
              key={valor}
              nome={nome}
              marcado={valor === formato}
              aoTocar={() => setFormato(valor)}
            />
          ))}
        </div>
        {manda === 'imagem' && (
          <button
            type="button"
            disabled={!cartaz}
            onClick={() => void enviarImagem()}
            className={`${BOTAO_PRIMARIO} ${largo}`}
          >
            <IconeCompartilhar className="size-[18px]" />
            Enviar imagem
          </button>
        )}
        <button
          type="button"
          disabled={!cartaz}
          onClick={baixar}
          className={`${manda === 'imagem' ? BOTAO_SECUNDARIO : BOTAO_PRIMARIO} ${largo} disabled:cursor-wait disabled:opacity-60`}
        >
          <IconeBaixar className="size-[18px]" />
          Baixar imagem
        </button>
        {manda === 'link' && (
          <button
            type="button"
            onClick={() => void enviarLink()}
            className={`${BOTAO_SECUNDARIO} ${largo}`}
          >
            <IconeCompartilhar className="size-[18px]" />
            Enviar link…
          </button>
        )}
        {manda === 'whatsapp' && (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${jornada.nome}: ${link}`)}`}
            target="_blank"
            rel="noreferrer"
            className={`${BOTAO_SECUNDARIO} ${largo} no-underline`}
          >
            <IconeWhatsApp className="size-[18px]" />
            Link no WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={() => void copiar()}
          className={`${BOTAO_SECUNDARIO} ${largo}`}
        >
          Copiar link
        </button>
        <p className="text-sm text-tinta-suave">
          {manda === 'imagem'
            ? 'Nos Stories, o link vai na figurinha de link. Ele já fica copiado quando você envia a imagem.'
            : 'Nos Stories, o link vai na figurinha de link. Copie antes de publicar.'}
        </p>
        {oRecado}
        <button
          type="button"
          onClick={() => {
            setRecado('')
            aoAmpliar(false)
          }}
          className={`${BOTAO_FANTASMA} justify-self-start underline decoration-contorno underline-offset-4`}
        >
          Voltar
        </button>
      </div>
    </div>
  )
}
