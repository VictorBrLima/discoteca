// A conversa de um disco (decisão 0068), na aba Comunidade do Álbum: os
// comentários, do mais novo, com as respostas embaixo de cada um.

import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { Confirmar } from '../../componentes/Confirmar'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { BOTAO_FANTASMA } from '../../componentes/estilos'
import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import type { Comentario, Conversa } from '../../conta/conversa'
import { useConta } from '../../conta/useConta'
import type { RetratoDeAlbum } from '../../dados/banco'
import { formatarData } from '../../dominio/datas'
import { contar } from '../../dominio/numeros'
import { hojeLocal } from '../../dominio/registro'
import { AcoesNaComunidade } from '../comunidade/AcoesNaComunidade'
import { Avatar } from '../comunidade/Avatar'
import { EscreverComentario } from '../comunidade/EscreverComentario'
import {
  useAcaoNaConversa,
  useConversaDoDisco,
} from '../comunidade/useConversa'

const ID_DO_TITULO = 'album-conversa-titulo'

export function ConversaDoDisco({ disco }: { disco: RetratoDeAlbum }) {
  const consulta = useConversaDoDisco(disco.albumId)
  const { data, isPending, isError } = consulta
  const agir = useAcaoNaConversa()
  const avisar = useAvisar()
  const lista = useRef<HTMLUListElement>(null)
  const [parametros] = useSearchParams()
  const pedido = parametros.get('comentario')
  const jaFoi = useRef<string>(undefined)

  // Um aviso leva ao comentário, e não ao começo da página.
  useEffect(() => {
    if (!pedido || !data || jaFoi.current === pedido) return
    const alvo = lista.current?.querySelector<HTMLElement>(
      `[data-comentario="${CSS.escape(pedido)}"]`,
    )
    // O que estava guardado pode não ter o comentário ainda: espera o próximo.
    if (!alvo) return
    // Depois do Layout, que ao abrir a tela leva o foco ao título.
    const espera = setTimeout(() => {
      jaFoi.current = pedido
      alvo.focus({ preventScroll: true })
      alvo.scrollIntoView({ block: 'center' })
    })
    return () => clearTimeout(espera)
  }, [pedido, data])

  // O servidor ainda não tem os comentários: a aba segue sem eles.
  if (data === null) return null
  const quantos = (data ?? []).reduce(
    (soma, c) => soma + (c.texto ? 1 : 0) + c.respostas.length,
    0,
  )
  return (
    <section aria-labelledby={ID_DO_TITULO} className="mt-12">
      <h3 id={ID_DO_TITULO} tabIndex={-1} className="tipo-titulo outline-none">
        Conversa
      </h3>
      {quantos > 0 && (
        <p className="mt-1 text-tinta-suave">
          {contar(quantos, 'comentário', 'comentários')}
        </p>
      )}
      <div className="mt-4">
        <EscreverComentario
          rotulo="Comente este disco"
          ajuda="Todos os que têm conta podem ler."
          confirmar="Comentar"
          aoEnviar={async (texto) => {
            await agir((s) => s.comentar(disco, texto))
            avisar({ texto: 'Comentário publicado.' })
          }}
        />
      </div>
      {isPending ? (
        <EscolhendoODisco texto="Carregando…" className="py-8" />
      ) : isError ? (
        <NaoCarregou
          oQue="os comentários"
          consultas={[consulta]}
          className="mt-6"
        />
      ) : (
        <ul ref={lista} aria-label="Comentários" className="mt-6">
          {data.map((c) => (
            <li key={c.id} className="border-t border-linha py-5">
              <UmaConversa conversa={c} disco={disco} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function UmaConversa({
  conversa,
  disco,
}: {
  conversa: Conversa
  disco: RetratoDeAlbum
}) {
  const agir = useAcaoNaConversa()
  const avisar = useAvisar()
  // A quem se responde: a primeira pessoa ou uma das respostas.
  const [para, setPara] = useState<Comentario>()
  const quemAbriu = useRef<HTMLButtonElement>(null)
  const responder = (c: Comentario) => (botao: HTMLButtonElement) => {
    quemAbriu.current = botao
    setPara(c)
  }
  const fechar = () => {
    setPara(undefined)
    quemAbriu.current?.focus()
  }
  return (
    <>
      {conversa.semComeco ? (
        <p className="text-tinta-suave">
          O começo desta conversa não aparece para você.
        </p>
      ) : (
        <UmComentario comentario={conversa} aoResponder={responder(conversa)} />
      )}
      {(conversa.respostas.length > 0 || para) && (
        <div className="mt-4 ml-[52px] max-[480px]:ml-6">
          {conversa.respostas.length > 0 && (
            <ul aria-label="Respostas" className="grid gap-5">
              {conversa.respostas.map((r) => (
                <li key={r.id}>
                  <UmComentario
                    comentario={r}
                    resposta
                    aoResponder={responder(r)}
                  />
                </li>
              ))}
            </ul>
          )}
          {para && (
            <div className="mt-4">
              <EscreverComentario
                // Outra pessoa, outro campo.
                key={para.id}
                rotulo={`Responder a @${para.autor?.arroba}`}
                confirmar="Responder"
                inicio={para === conversa ? '' : `@${para.autor?.arroba} `}
                focar
                aoEnviar={async (texto) => {
                  await agir((s) => s.comentar(disco, texto, para.id))
                  avisar({ texto: 'Resposta publicada.' })
                  fechar()
                }}
                aoCancelar={fechar}
              />
            </div>
          )}
        </div>
      )}
    </>
  )
}

function UmComentario({
  comentario,
  resposta = false,
  aoResponder,
}: {
  comentario: Comentario
  resposta?: boolean
  aoResponder: (botao: HTMLButtonElement) => void
}) {
  const { id, autor, texto, curti, curtidas } = comentario
  const agir = useAcaoNaConversa()
  const avisar = useAvisar()
  const eu = useConta()?.usuario.id
  const [apagando, setApagando] = useState(false)
  if (!autor || !texto)
    return <p className="text-tinta-suave">Este comentário foi apagado.</p>

  async function apagar() {
    try {
      await agir((s) => s.apagar(id))
      avisar({ texto: 'Comentário apagado.' })
      // O comentário some: o foco volta ao título da conversa.
      document.getElementById(ID_DO_TITULO)?.focus()
    } catch {
      avisar({ texto: 'Não deu para apagar. Tente de novo.' })
    }
  }

  return (
    <article
      data-comentario={id}
      tabIndex={-1}
      aria-label={`Comentário de @${autor.arroba}`}
      className="flex gap-3 rounded-sm outline-offset-4"
    >
      <Avatar perfil={autor} className={resposta ? 'size-8' : undefined} />
      <div className="min-w-0 flex-1">
        <p className="leading-snug">
          <Link
            to={`/pessoa/${autor.arroba}`}
            className="font-semibold break-words hover:underline"
          >
            {autor.nome ?? `@${autor.arroba}`}
          </Link>{' '}
          <span className="text-sm text-tinta-suave">
            {autor.nome && `@${autor.arroba} · `}
            {formatarData(hojeLocal(new Date(comentario.criadoEm)))}
          </span>
        </p>
        <TextoDaResenha texto={texto} className="mt-1" />
        <div className="-mt-2">
          <AcoesNaComunidade
            sobre={`o comentário de @${autor.arroba}`}
            autor={autor}
            curti={curti}
            curtidas={curtidas}
            aoCurtir={(nova) => agir((s) => s.curtir(id, nova))}
            aoDenunciar={(motivo, detalhe) =>
              agir((s) => s.denunciar(id, motivo, detalhe))
            }
          >
            <button
              type="button"
              aria-label={`Responder a @${autor.arroba}`}
              onClick={(e) => aoResponder(e.currentTarget)}
              className={BOTAO_FANTASMA}
            >
              Responder
            </button>
            {autor.id === eu && (
              <button
                type="button"
                aria-label="Apagar o seu comentário"
                onClick={() => setApagando(true)}
                className={BOTAO_FANTASMA}
              >
                Apagar
              </button>
            )}
          </AcoesNaComunidade>
        </div>
      </div>
      {apagando && (
        <Confirmar
          titulo="Apagar o seu comentário?"
          confirmar="Apagar"
          cancelar="Cancelar"
          aoConfirmar={apagar}
          aoFechar={() => setApagando(false)}
        >
          O texto e as curtidas saem e não voltam. As respostas de outras
          pessoas ficam.
        </Confirmar>
      )}
    </article>
  )
}
