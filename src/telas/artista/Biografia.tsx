import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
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
    <section aria-labelledby="biografia-titulo" className="max-w-[68ch]">
      <h2 id="biografia-titulo" className="mb-6 tipo-headline">
        Biografia
      </h2>
      {conteudo}
    </section>
  )
}

function Artigo({ bio }: { bio: BioDoArtista }) {
  const { introducao, secoes } = bio.biografia
  return (
    <>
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
                className={
                  secao.nivel <= 2
                    ? 'mt-10 tipo-titulo'
                    : 'mt-7 font-semibold text-tinta-suave'
                }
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
    </>
  )
}
