import { Link } from 'react-router'
import { Barras, CartaoDoGrafico, type Dado } from '../../componentes/Graficos'
import { LINK } from '../../componentes/estilos'
import type { Escuta } from '../../dados/banco'
import { nomeDoGenero } from '../../dominio/generos'
import {
  contar,
  decadas,
  formatarTempo,
  tempoOuvido,
} from '../../dominio/numeros'
import {
  artistasMaisOuvidos,
  discosOuvidos,
  generosFavoritos,
} from '../../dominio/perfil'
import { useGenerosDosArtistas } from '../useGenerosDosArtistas'
import { useDuracoes } from './useDuracoes'

// Os cartões que Seus números e a Retrospectiva dividem (Fase 3).

export function Decadas({ escutas }: { escutas: Escuta[] }) {
  const dados: Dado[] = decadas(escutas).map(({ decada, discos }) => ({
    chave: String(decada),
    rotulo: decada === null ? 'Sem data' : `Anos ${decada}`,
    valor: discos,
    valorEmTexto: contar(discos, 'disco', 'discos'),
  }))
  return (
    <CartaoDoGrafico
      id="decadas-titulo"
      titulo="Décadas"
      resumo="De quando são os discos que você ouviu."
      dados={dados}
      colunaDoValor="Discos"
    >
      <Barras dados={dados} />
    </CartaoDoGrafico>
  )
}

export function Generos({ escutas }: { escutas: Escuta[] }) {
  const artistas = artistasMaisOuvidos(escutas)
  // A mesma consulta da página do artista e do Perfil.
  const { generos, lidos } = useGenerosDosArtistas(artistas)
  const dados: Dado[] = generosFavoritos(artistas, generos).map((g) => ({
    chave: g.nome,
    rotulo: nomeDoGenero(g.nome),
    valor: Math.round(g.peso * 10) / 10,
    valorEmTexto: `peso ${g.peso.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}`,
  }))
  const faltam = lidos < artistas.length
  return (
    <CartaoDoGrafico
      id="generos-numeros-titulo"
      titulo="Gêneros"
      resumo={
        <span role="status" aria-live={faltam ? 'off' : 'polite'}>
          {faltam
            ? `Lendo os gêneros no MusicBrainz: ${lidos} de ${artistas.length} artistas.`
            : dados.length === 0
              ? 'O MusicBrainz ainda não tem gêneros para estes artistas.'
              : 'O peso soma os discos ouvidos de cada artista do gênero.'}
        </span>
      }
      dados={dados}
      colunaDoValor="Peso"
    >
      {dados.length > 0 && <Barras dados={dados} />}
    </CartaoDoGrafico>
  )
}

/** O tempo ouvido do período, com o que ainda chega e o que falhou. */
export function TempoOuvido({ escutas }: { escutas: Escuta[] }) {
  const discos = discosOuvidos(escutas)
  const { duracoes, tentarDeNovo } = useDuracoes(discos)
  const { ms, faltam, semDuracao, falharam } = tempoOuvido(escutas, duracoes)
  return (
    <CartaoDoGrafico
      id="tempo-titulo"
      titulo="Tempo ouvido"
      resumo="A duração da edição original de cada disco, vezes as escutas."
    >
      <p className="font-cartaz text-6xl leading-none font-extrabold max-[480px]:text-5xl">
        {faltam > 0 && ms === 0 ? 'Calculando…' : formatarTempo(ms)}
      </p>
      <p role="status" className="mt-3 min-h-6 text-sm text-tinta-suave">
        {faltam > 0
          ? `${discos.length - faltam} de ${contar(discos.length, 'disco', 'discos')}.`
          : [
              semDuracao > 0 &&
                `${contar(semDuracao, 'disco ficou', 'discos ficaram')} de fora: o MusicBrainz não tem a duração.`,
              falharam > 0 &&
                `${contar(falharam, 'disco não respondeu', 'discos não responderam')} agora.`,
            ]
              .filter(Boolean)
              .join(' ')}
      </p>
      {faltam === 0 && falharam > 0 && (
        <button
          type="button"
          onClick={tentarDeNovo}
          className="mt-2 inline-flex min-h-11 items-center self-start rounded-md border border-contorno px-[18px] tipo-rotulo transition-colors hover:border-tinta hover:bg-superficie-elevada"
        >
          Tentar de novo
        </button>
      )}
      <p className="mt-auto pt-2 text-sm">
        <Link to="/diario" className={LINK}>
          Ver as escutas no Diário
        </Link>
      </p>
    </CartaoDoGrafico>
  )
}
