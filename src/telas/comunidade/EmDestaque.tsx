// As resenhas mais curtidas dos últimos meses (decisão 0068), de qualquer
// pessoa. A de um disco que você ainda não ouviu chega trancada: a sua opinião
// vem primeiro.

import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { Vazio } from '../../componentes/Vazio'
import { useDiscosLiberados } from '../../dados/opiniao'
import { CartaoDaPublicacao } from './CartaoDaPublicacao'
import { useEmDestaque } from './useComunidade'

export function EmDestaque() {
  const consulta = useEmDestaque()
  const { data, isError } = consulta
  const liberados = useDiscosLiberados((data ?? []).map((r) => r.albumId))
  if (isError) return <NaoCarregou oQue="as resenhas" consultas={[consulta]} />
  if (!data || !liberados)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (data.length === 0)
    return (
      <div className="mt-4">
        <Vazio
          titulo="Nenhuma resenha em destaque"
          texto="As resenhas mais curtidas dos últimos três meses aparecem aqui."
        />
      </div>
    )
  return (
    <>
      <p className="mt-4 text-tinta-suave">
        As mais curtidas dos últimos três meses.
      </p>
      <div>
        {data.map((r) => (
          <CartaoDaPublicacao
            key={r.id}
            publicacao={r}
            trancada={!liberados.has(r.albumId)}
          />
        ))}
      </div>
    </>
  )
}
