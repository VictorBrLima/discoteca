import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { idDaAba } from './abas'
import { useBiografia, type BioDoArtista } from './useBiografia'

interface Props {
  mbid: string
  artista?: ArtistaMB
}

const LICENCA = 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR'

const LINK =
  'underline decoration-destaque decoration-1 underline-offset-4 hover:text-destaque'

/** O endereço do artigo, com espaços como "_", como a Wikipedia escreve. */
function enderecoDoArtigo({ idioma, titulo }: BioDoArtista): string {
  return `https://${idioma}.wikipedia.org/wiki/${encodeURIComponent(titulo.replaceAll(' ', '_'))}`
}

/**
 * Aba Biografia (decisão 0017): o artigo da Wikipedia em texto puro, sem
 * trava de escuta, porque a aba só abre quando o usuário escolhe. Os títulos
 * do artigo descem um nível: "== Seção ==" vira h3, sob o h2 da aba.
 */
export function Biografia({ mbid, artista }: Props) {
  const consulta = useBiografia(mbid, artista)

  let conteudo
  if (consulta.error instanceof ErroApi)
    conteudo = (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  else if (consulta.data === undefined)
    conteudo = (
      <p role="status" className="text-tinta-suave">
        Carregando a biografia…
      </p>
    )
  else if (consulta.data === null)
    conteudo = (
      <p className="text-tinta-suave">
        A Wikipedia não tem um artigo sobre {artista?.name ?? 'este artista'}.
      </p>
    )
  else conteudo = <Artigo bio={consulta.data} />

  return (
    <section aria-labelledby="biografia-titulo">
      <h2 id="biografia-titulo" className="mb-6 tipo-headline">
        Biografia
      </h2>
      {conteudo}
    </section>
  )
}

const idDaSecao = (i: number) => `bio-secao-${i}`

/** Leva o foco (e a rolagem) ao título; o scroll-mt o tira de baixo do topo fixo. */
function irPara(id: string) {
  document.getElementById(id)?.focus()
}

/** Volta ao começo da página e põe o foco na aba aberta, para trocar de seção. */
function voltarAoTopo() {
  document.documentElement.scrollTop = 0
  document.getElementById(idDaAba('biografia'))?.focus({ preventScroll: true })
}

/**
 * O artigo em até 60ch (uns 75 caracteres por linha) e, ao lado, o índice
 * das seções principais, que acompanha a rolagem. Até 1000px, o índice vem
 * antes do artigo, numa linha que quebra.
 */
function Artigo({ bio }: { bio: BioDoArtista }) {
  const { introducao, secoes } = bio.biografia
  const indice = secoes
    .map((secao, i) => ({ ...secao, id: idDaSecao(i) }))
    .filter((secao) => secao.nivel <= 2)

  return (
    <div className="grid grid-cols-[minmax(0,60ch)_220px] items-start gap-x-16 max-[1000px]:grid-cols-1">
      {indice.length > 1 && (
        <nav
          aria-labelledby="bio-indice"
          className="sticky top-24 col-start-2 row-start-1 max-[1000px]:static max-[1000px]:col-start-1 max-[1000px]:row-start-auto max-[1000px]:mb-8"
        >
          <p
            id="bio-indice"
            className="mb-2 text-sm font-semibold text-tinta-suave"
          >
            Nesta página
          </p>
          <ul className="grid gap-0.5 max-[1000px]:flex max-[1000px]:flex-wrap max-[1000px]:gap-x-5">
            {indice.map(({ id, titulo }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => irPara(id)}
                  className="min-h-8 text-left text-[15px] text-tinta-suave transition-colors hover:text-tinta"
                >
                  {titulo}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="col-start-1 row-start-1 min-w-0 max-[1000px]:row-start-auto">
        {bio.idioma === 'en' && (
          <p className="mb-6 rounded-md border border-linha px-4 py-2.5 tipo-pequeno text-tinta-suave">
            Em inglês: a Wikipedia em português ainda não tem este artigo.
          </p>
        )}
        <article lang={bio.idioma === 'en' ? 'en' : undefined}>
          {introducao.map((p, i) => (
            <p key={i} className="mt-4 leading-relaxed first:mt-0">
              {p}
            </p>
          ))}
          {secoes.map((secao, i) => {
            const Titulo = secao.nivel <= 2 ? 'h3' : 'h4'
            return (
              <section key={i}>
                <Titulo
                  id={idDaSecao(i)}
                  tabIndex={-1}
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
            href={enderecoDoArtigo(bio)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${bio.titulo}, na Wikipedia (abre em outra aba)`}
            className={LINK}
          >
            {bio.titulo}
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
          onClick={voltarAoTopo}
          className="mt-6 inline-flex min-h-10 items-center rounded-md border border-contorno px-4 text-sm font-semibold transition-colors hover:border-tinta hover:bg-superficie"
        >
          Voltar ao topo
        </button>
      </div>
    </div>
  )
}
