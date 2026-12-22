// Um artigo da Wikipedia em texto puro, com o índice das seções, o aviso de
// idioma e o crédito (DESIGN.md, Biografia). Usado na Biografia e no Estudo.

import type { Idioma } from '../api/wikipedia'
import type { Secao } from '../dominio/artigo'
import { LINK } from './estilos'

export interface SecaoDoArtigo extends Secao {
  /** O título é do app, em português, mesmo com o artigo em inglês. */
  doApp?: boolean
}

const LICENCA = 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR'

/** O endereço do artigo, com espaços como "_", como a Wikipedia escreve. */
function enderecoDoArtigo(idioma: Idioma, titulo: string): string {
  return `https://${idioma}.wikipedia.org/wiki/${encodeURIComponent(titulo.replaceAll(' ', '_'))}`
}

const idDaSecao = (i: number) => `artigo-secao-${i}`

/** Leva o foco (e a rolagem) ao título; o scroll-mt o tira de baixo do topo fixo. */
function irPara(id: string) {
  document.getElementById(id)?.focus()
}

/**
 * O artigo em até 60ch (uns 75 caracteres por linha) e, ao lado, o índice
 * das seções principais, que acompanha a rolagem. Até 1000px, o índice vem
 * antes do artigo, numa linha que quebra.
 */
export function Artigo({
  idioma,
  titulo,
  introducao,
  secoes,
  nivel,
  aoVoltar,
}: {
  idioma: Idioma
  /** O título do artigo, para o crédito e o link. */
  titulo: string
  introducao: string[]
  secoes: SecaoDoArtigo[]
  /** O nível de título (h2, h3) das seções principais, pelo lugar na página. */
  nivel: 2 | 3
  /** Depois de rolar ao topo: quem usa diz onde fica o foco. */
  aoVoltar: () => void
}) {
  const indice = secoes
    .map((secao, i) => ({ ...secao, id: idDaSecao(i) }))
    .filter((secao) => secao.nivel <= 2)

  return (
    <div className="grid grid-cols-[minmax(0,60ch)_220px] items-start gap-x-16 max-[1000px]:grid-cols-1">
      {indice.length > 1 && (
        <nav
          aria-labelledby="artigo-indice"
          className="sticky top-24 col-start-2 row-start-1 max-[1000px]:static max-[1000px]:col-start-1 max-[1000px]:row-start-auto max-[1000px]:mb-8"
        >
          <p
            id="artigo-indice"
            className="mb-2 text-sm font-semibold text-tinta-suave"
          >
            Nesta página
          </p>
          <ul className="grid gap-0.5 max-[1000px]:flex max-[1000px]:flex-wrap max-[1000px]:gap-x-5">
            {indice.map((secao) => (
              <li key={secao.id}>
                <button
                  type="button"
                  onClick={() => irPara(secao.id)}
                  className="min-h-8 text-left text-[15px] text-tinta-suave transition-colors hover:text-tinta"
                >
                  {secao.titulo}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="col-start-1 row-start-1 min-w-0 max-[1000px]:row-start-auto">
        {idioma === 'en' && (
          <p className="mb-6 rounded-md border border-linha px-4 py-2.5 tipo-pequeno text-tinta-suave">
            Em inglês: a Wikipedia em português ainda não tem este artigo.
          </p>
        )}
        <article lang={idioma === 'en' ? 'en' : undefined}>
          {introducao.map((p, i) => (
            <p key={i} className="mt-4 leading-relaxed first:mt-0">
              {p}
            </p>
          ))}
          {secoes.map((secao, i) => {
            const Titulo = `h${secao.nivel <= 2 ? nivel : nivel + 1}` as 'h2'
            return (
              <section key={i}>
                <Titulo
                  id={idDaSecao(i)}
                  tabIndex={-1}
                  lang={secao.doApp ? 'pt-BR' : undefined}
                  className={`scroll-mt-28 outline-offset-4 ${
                    secao.nivel <= 2
                      ? 'mt-10 tipo-titulo'
                      : 'mt-7 font-semibold text-tinta-suave'
                  }`}
                >
                  {secao.titulo}
                </Titulo>
                {secao.paragrafos.map((p, j) => (
                  <p key={j} className="mt-3 leading-relaxed">
                    {p}
                  </p>
                ))}
              </section>
            )
          })}
        </article>
        <p className="mt-10 border-t border-linha pt-4 tipo-pequeno text-tinta-suave">
          Fonte: artigo{' '}
          <a
            href={enderecoDoArtigo(idioma, titulo)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${titulo}, na Wikipedia (abre em outra aba)`}
            className={LINK}
          >
            {titulo}
          </a>
          , da Wikipedia, sob a licença{' '}
          <a
            href={LICENCA}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="CC BY-SA 4.0 (abre em outra aba)"
            className={LINK}
          >
            CC BY-SA 4.0
          </a>
          .
        </p>
        <button
          type="button"
          onClick={() => {
            document.documentElement.scrollTop = 0
            aoVoltar()
          }}
          className="mt-6 inline-flex min-h-10 items-center rounded-md border border-contorno px-4 text-sm font-semibold transition-colors hover:border-tinta hover:bg-superficie"
        >
          Voltar ao topo
        </button>
      </div>
    </div>
  )
}
