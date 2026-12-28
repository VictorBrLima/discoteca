// Completar um artista (docs/correcoes.md, decisão 0088): a lista do que falta
// e, numa tela curta, cada parte, que vai sozinha para a fila dos adms.

import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ErroApi, naoExisteNaFonte } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { IconeSeta, IconeVisto } from '../../componentes/icones'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { Vazio } from '../../componentes/Vazio'
import { Voltar } from '../../componentes/Voltar'
import { useConta } from '../../conta/useConta'
import { useCorrecoesAceitas } from '../../conta/useCorrecoes'
import { nomeDaParte, type Parte } from '../../dominio/completarArtista'
import { contar } from '../../dominio/numeros'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { useFaltasDoArtista } from '../artista/useFaltasDoArtista'
import { FormularioDaParte } from './FormularioDaParte'

export function CompletarArtista() {
  const { mbid = '', parte } = useParams()
  const { musicbrainz } = useFontesDaBusca()
  const conta = useConta()
  const consulta = useQuery({
    queryKey: ['artista', mbid],
    queryFn: ({ signal }) => musicbrainz.artista(mbid, { signal }),
  })
  const aceitas = useCorrecoesAceitas()
  const artista = consulta.data?.dado
  const lido = useFaltasDoArtista(mbid, artista, true)
  const aberta = lido?.aPreencher.find((p) => p === parte)
  useTituloDaPagina(
    artista &&
      (aberta
        ? `${nomeDaParte(aberta, artista.type)} de ${artista.name}`
        : `Completar ${artista.name}`),
  )

  if (!conta)
    return (
      <Vazio
        titulo="Completar precisa da conta"
        texto="Entre com a sua conta para enviar informações."
      />
    )
  if (consulta.error instanceof ErroApi)
    return naoExisteNaFonte(consulta.error) ? (
      <NaoEncontrado
        titulo="Artista não encontrado"
        texto="A Discoteca não tem um artista neste endereço."
      />
    ) : (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  if (aceitas.isError && !aceitas.data)
    return <NaoCarregou oQue="o que falta" consultas={[aceitas]} />
  if (!artista || !lido)
    return <EscolhendoODisco texto="Vendo o que falta…" className="py-16" />

  if (aberta) {
    const i = lido.aPreencher.indexOf(aberta)
    return (
      <FormularioDaParte
        // Outra parte, outro formulário.
        key={aberta}
        artista={artista}
        parte={aberta}
        discos={lido.discos}
        seguinte={lido.aPreencher[i + 1]}
      />
    )
  }
  return <Lista artista={artista} lido={lido} />
}

const DICAS: Record<Exclude<Parte, 'discos'>, string> = {
  foto: 'Sua ou com licença livre',
  biografia: 'Um texto curto, com as suas palavras',
  inicio: 'Só o ano também serve',
  origem: 'A cidade ou o país',
  genero: 'Escolha numa lista',
}

function Lista({
  artista,
  lido,
}: {
  artista: ArtistaMB
  lido: NonNullable<ReturnType<typeof useFaltasDoArtista>>
}) {
  const { faltas, enviadas, discos } = lido
  return (
    <section aria-labelledby="completar-titulo" className="max-w-[48rem]">
      <Voltar acima={{ para: `/artista/${artista.id}`, nome: artista.name }} />
      <h1
        id="completar-titulo"
        tabIndex={-1}
        className="mt-4 tipo-display break-words outline-none"
      >
        Completar {artista.name}
      </h1>
      {faltas.length === 0 ? (
        <p className="mt-3 text-tinta-suave">
          Não falta mais nada nesta página.
        </p>
      ) : (
        <>
          <p className="mt-3 max-w-[60ch] text-tinta-suave">
            Escolha por onde começar. Cada parte é enviada sozinha.
          </p>
          <ul className="mt-6 border-b border-linha">
            {faltas.map((parte) => {
              const enviada = enviadas.includes(parte)
              const linha = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block tipo-rotulo">
                      {nomeDaParte(parte, artista.type)}
                    </span>
                    <span className="mt-0.5 block text-sm text-tinta-suave">
                      {enviada
                        ? 'Enviada, em análise'
                        : parte === 'discos'
                          ? contar(
                              discos.length,
                              'disco para conferir',
                              'discos para conferir',
                            )
                          : DICAS[parte]}
                    </span>
                  </span>
                  {enviada ? (
                    <IconeVisto className="size-5 flex-none text-destaque" />
                  ) : (
                    <IconeSeta className="size-5 flex-none rotate-180" />
                  )}
                </>
              )
              const classes =
                'flex min-h-[72px] items-center gap-4 border-t border-linha py-3'
              return (
                <li key={parte}>
                  {enviada ? (
                    <div className={classes}>{linha}</div>
                  ) : (
                    <Link
                      to={`/completar/${artista.id}/${parte}`}
                      className={`${classes} transition-colors hover:text-destaque`}
                    >
                      {linha}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
          {enviadas.length > 0 && (
            <p className="mt-4 text-sm text-tinta-suave">
              {enviadas.length} de{' '}
              {contar(faltas.length, 'parte enviada', 'partes enviadas')}
            </p>
          )}
        </>
      )}
    </section>
  )
}
