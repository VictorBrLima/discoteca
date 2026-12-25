// "Sobre o disco", no fim do Álbum (decisão 0028): o começo de cada parte do
// estudo e o link para ele inteiro. O contexto fica no bloco "Na época".

import { Link } from 'react-router'
import { ErroApi } from '../../api'
import { EsqueletoDeTexto } from '../../componentes/Esqueleto'
import { AvisoErro } from '../../componentes/AvisoErro'
import { LINK } from '../../componentes/estilos'
import { comecoDaParte } from '../../dominio/estudo'
import { useEstudo, type DiscoDoEstudo } from './useEstudo'

export function SobreODisco({ disco }: { disco: DiscoDoEstudo }) {
  const consulta = useEstudo(disco)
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
    conteudo = <EsqueletoDeTexto texto="Buscando o estudo…" />
  else if (consulta.data === null)
    conteudo = (
      <p className="text-tinta-suave">
        A Wikipedia ainda não tem um artigo sobre este disco.
      </p>
    )
  else {
    const { estudo, idioma } = consulta.data
    const trechos = estudo.partes.flatMap(({ id, nome }) => {
      const texto =
        id !== 'contexto' && id !== 'mais' && comecoDaParte(estudo, id)
      return texto ? [{ nome, texto }] : []
    })
    const lang = idioma === 'en' ? 'en' : undefined
    conteudo = (
      <>
        {trechos.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-x-10 gap-y-7">
            {trechos.map(({ nome, texto }) => (
              <div key={nome} className="max-w-[60ch]">
                <h3 className="tipo-titulo">{nome}</h3>
                <p lang={lang} className="mt-2 line-clamp-8 leading-relaxed">
                  {texto}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p lang={lang} className="line-clamp-8 max-w-[60ch] leading-relaxed">
            {estudo.introducao[0]}
          </p>
        )}
        <p className="mt-6 text-tinta-suave">
          <Link
            to={`/album/${disco.id}/estudo`}
            className={`${LINK} relative inline-block font-semibold text-tinta after:absolute after:inset-x-0 after:-inset-y-2.5`}
          >
            Ler o estudo completo
          </Link>
          {idioma === 'en' && ', em inglês'}
        </p>
      </>
    )
  }
  return (
    <section
      aria-labelledby="sobre-o-disco"
      className="mt-12 border-t border-linha pt-9"
    >
      <h2 id="sobre-o-disco" className="mb-6 tipo-headline">
        Sobre o disco
      </h2>
      {conteudo}
    </section>
  )
}
