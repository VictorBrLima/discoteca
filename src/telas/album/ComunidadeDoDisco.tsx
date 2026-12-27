// A aba Comunidade do Álbum (Fase 9, docs/fase-9.md): os números do site
// (quantas resenhas, a média), as resenhas mais curtidas do disco e a conversa
// (decisão 0068).

import { useRef, useState } from 'react'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import type { RetratoDeAlbum } from '../../dados/banco'
import { textoDaMedia } from '../../dominio/registro'
import { contar } from '../../dominio/numeros'
import { CartaoDaPublicacao } from '../comunidade/CartaoDaPublicacao'
import { useDoDisco } from '../comunidade/useComunidade'
import { ConversaDoDisco } from './ConversaDoDisco'

/** As em destaque; o resto abre com Ver todas. */
const EM_DESTAQUE = 3

export function ComunidadeDoDisco({ disco }: { disco: RetratoDeAlbum }) {
  return (
    <>
      <ResenhasDoDisco albumId={disco.albumId} />
      <ConversaDoDisco disco={disco} />
    </>
  )
}

function ResenhasDoDisco({ albumId }: { albumId: string }) {
  const consulta = useDoDisco(albumId)
  const { data, isPending, isError } = consulta
  const [todas, setTodas] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  if (isPending)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (isError)
    return (
      <NaoCarregou oQue="as resenhas" consultas={[consulta]} className="" />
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
        <>
          <div ref={caixa} tabIndex={-1} className="mt-2 outline-none">
            {resenhas.slice(0, todas ? undefined : EM_DESTAQUE).map((r) => (
              <CartaoDaPublicacao key={r.id} publicacao={r} semDisco />
            ))}
          </div>
          {!todas && resenhas.length > EM_DESTAQUE && (
            <button
              type="button"
              onClick={() => {
                setTodas(true)
                // O botão some: o foco fica nas resenhas.
                caixa.current?.focus({ preventScroll: true })
              }}
              className={`mt-2 ${BOTAO_SECUNDARIO}`}
            >
              Ver as {resenhas.length} resenhas
            </button>
          )}
        </>
      )}
    </section>
  )
}
