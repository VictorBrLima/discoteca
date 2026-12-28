import { Link } from 'react-router'
import {
  ehColecao,
  enderecoDoAchado,
  linhaComTipo,
  type AchadoDaBusca,
} from '../../componentes/busca/achados'
import { ImagemDoAchado } from '../../componentes/busca/LinhaDeResultado'
import { descricaoDoResultado } from '../../componentes/busca/resultados'
import { useAnotarAbertura } from '../../componentes/busca/useAnotarAbertura'
import { ComPontos } from '../../componentes/ComPontos'
import { BOTAO_PRIMARIO } from '../../componentes/estilos'
import { useJornada } from '../../dados/consultasDaJornada'
import { enderecoDaAba } from '../artista/abas'

const ABRIR: Record<AchadoDaBusca['aba'], string> = {
  artistas: 'Ver o artista',
  albuns: 'Abrir o disco',
  musicas: 'Abrir no disco',
  trilhas: 'Abrir a trilha',
  jornadas: 'Abrir a jornada',
  listas: 'Abrir a lista',
  pessoas: 'Ver o perfil',
}

/** O que mais provavelmente se procura, com a ação principal da página. */
export function MelhorResultado({
  achado,
  ouvidos,
  total,
}: {
  achado: AchadoDaBusca
  /** Dos discos originais do artista. */
  ouvidos: number
  total: number
}) {
  const anotar = useAnotarAbertura()
  const ehArtista = achado.aba === 'artistas'
  const jornada = useJornada(ehArtista ? achado.mbid : '')
  const descricao = ehColecao(achado) ? undefined : descricaoDoResultado(achado)
  const endereco = enderecoDoAchado(achado)
  return (
    <div className="rounded-md border border-linha bg-superficie p-5 max-[760px]:p-4">
      <div className="flex items-center gap-5 max-[760px]:gap-4">
        <ImagemDoAchado
          achado={achado}
          className="size-32 flex-none max-[760px]:size-24"
        />
        <div className="min-w-0">
          <Link
            to={endereco}
            onClick={() => anotar(achado)}
            className="cartaz-em-duas-linhas tipo-headline break-words no-underline hover:underline"
          >
            {achado.nome}
          </Link>
          <div className="mt-1.5 break-words text-tinta-suave">
            <ComPontos texto={linhaComTipo(achado)} />
          </div>
          {descricao && <p className="text-tinta-suave">{descricao}</p>}
          {ehArtista && total > 0 && (
            <p className="mt-1 tabular-nums">
              {ouvidos} de {total} {total === 1 ? 'disco' : 'discos'}{' '}
              {total === 1 ? 'ouvido' : 'ouvidos'}
            </p>
          )}
        </div>
      </div>
      <Link
        to={jornada ? enderecoDaAba(achado.mbid, 'jornada') : endereco}
        onClick={() => anotar(achado)}
        className={`mt-5 no-underline max-[760px]:w-full ${BOTAO_PRIMARIO}`}
      >
        {jornada ? 'Abrir a jornada' : ABRIR[achado.aba]}
      </Link>
    </div>
  )
}
