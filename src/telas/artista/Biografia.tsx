import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { Artigo } from '../../componentes/Artigo'
import { AvisoErro } from '../../componentes/AvisoErro'
import { idDaAba } from './abas'
import { useBiografia } from './useBiografia'

interface Props {
  mbid: string
  artista?: ArtistaMB
}

/** Põe o foco na aba aberta, para trocar de seção. */
function focarAba() {
  document.getElementById(idDaAba('biografia'))?.focus({ preventScroll: true })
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
      <EscolhendoODisco texto="Carregando a biografia…" className="py-10" />
    )
  else if (consulta.data === null)
    conteudo = (
      <p className="text-tinta-suave">
        A Discoteca ainda não tem uma biografia de{' '}
        {artista?.name ?? 'este artista'}.
      </p>
    )
  else
    conteudo = (
      <Artigo
        idioma={consulta.data.idioma}
        titulo={consulta.data.titulo}
        {...consulta.data.biografia}
        nivel={3}
        aoVoltar={focarAba}
      />
    )

  return (
    <section aria-labelledby="biografia-titulo">
      <h2 id="biografia-titulo" className="mb-6 tipo-headline">
        Biografia
      </h2>
      {conteudo}
    </section>
  )
}
