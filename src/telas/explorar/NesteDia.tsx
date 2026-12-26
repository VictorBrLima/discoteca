import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { haQuantosAnos, lancadosNesteDia } from '../../dominio/explorar'
import { hojeLocal } from '../../dominio/registro'
import { CarrosselDeAlbuns, EsqueletoDoCarrossel } from '../CarrosselDeAlbuns'

/** Os discos que saíram neste dia e mês, do mais antigo ao mais novo. */
export function NesteDia() {
  const { indice } = useFontesDaBusca()
  // O dia fica fixo enquanto a tela está aberta: a chave não muda.
  const [hoje] = useState(() => hojeLocal(new Date()))
  const pagina = `dia-${hoje.slice(5, 7)}`
  const consulta = useQuery({
    queryKey: ['explorar', pagina],
    queryFn: ({ signal }) => indice.paginaDoExplorar(pagina, { signal }),
    staleTime: Infinity,
    retry: false,
  })
  const discos = consulta.data && lancadosNesteDia(consulta.data, hoje)
  // É um extra: sem disco no dia ou sem rede, a seção não aparece.
  if (consulta.isError || discos?.length === 0) return null
  const dia = new Date(`${hoje}T12:00:00Z`).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
  return (
    <section aria-labelledby="explorar-neste-dia" className="@container mt-12">
      <h2 id="explorar-neste-dia" className="tipo-headline">
        Neste dia
      </h2>
      <p className="mt-1 mb-5 max-w-[60ch] text-tinta-suave">
        Discos que saíram em {dia}, em outros anos.
      </p>
      {discos ? (
        <CarrosselDeAlbuns
          anterior="Discos anteriores deste dia"
          proximo="Mais discos deste dia"
          itens={discos.map((d) => ({
            id: d.id,
            titulo: d.titulo,
            artista: d.artista,
            meta: `${d.data.slice(0, 4)} · ${haQuantosAnos(d.data, hoje)}`,
          }))}
        />
      ) : (
        <EsqueletoDoCarrossel />
      )}
    </section>
  )
}
