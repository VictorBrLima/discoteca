// A aba Comunidade do Álbum (Fase 9, docs/fase-9.md): os números do site
// (quantas resenhas, a média) e as resenhas publicadas sobre o disco.

import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { textoDaMedia } from '../../dominio/registro'
import { contar } from '../../dominio/numeros'
import { CartaoDaPublicacao } from '../comunidade/CartaoDaPublicacao'
import { useDoDisco } from '../comunidade/useComunidade'

export function ComunidadeDoDisco({ albumId }: { albumId: string }) {
  const { data, isPending, isError } = useDoDisco(albumId)
  if (isPending)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (isError)
    return (
      <p className="text-tinta-suave">
        Não deu para carregar a comunidade. Confira a conexão e tente de novo.
      </p>
    )
  const { numeros, resenhas } = data
  return (
    <section aria-labelledby="album-comunidade-titulo">
      <h3 id="album-comunidade-titulo" className="tipo-titulo">
        Na Discoteca
      </h3>
      {numeros && numeros.resenhas > 0 ? (
        <p className="mt-1 text-tinta-suave">
          {contar(numeros.resenhas, 'resenha publicada', 'resenhas publicadas')}
          {numeros.media !== null &&
            ` · média ${textoDaMedia(numeros.media)} de 5`}
        </p>
      ) : null}
      {resenhas.length === 0 ? (
        <p className="mt-2 text-tinta-suave">
          Ninguém publicou uma resenha deste disco ainda. Publique a sua no
          histórico de escutas.
        </p>
      ) : (
        <div className="mt-2">
          {resenhas.map((r) => (
            <CartaoDaPublicacao key={r.id} publicacao={r} semDisco />
          ))}
        </div>
      )}
    </section>
  )
}
