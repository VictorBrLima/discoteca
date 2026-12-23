import { useQueries } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import {
  Barras,
  CartaoDoGrafico,
  Colunas,
  type Dado,
} from '../../componentes/Graficos'
import { Vazio } from '../../componentes/Vazio'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import type { Escuta } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { nomeDoMes } from '../../dominio/datas'
import { distribuicaoDasNotas } from '../../dominio/diario'
import {
  anosComEscuta,
  decadas,
  discosPorAno,
  discosPorMes,
  doAno,
  formatarTempo,
  tempoOuvido,
} from '../../dominio/numeros'
import {
  artistasMaisOuvidos,
  discosOuvidos,
  generosFavoritos,
  type GeneroDoArtista,
} from '../../dominio/perfil'
import { textoDaNota } from '../../dominio/registro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BuscarUmArtista } from '../BuscarUmArtista'
import { useDuracoes } from './useDuracoes'

const contar = (n: number, um: string, varios: string) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

/**
 * Seus números (F3-1, docs/fase-3.md): discos por mês, notas, décadas,
 * gêneros e tempo ouvido, de um ano ou de todos.
 */
export function Numeros() {
  useTituloDaPagina('Seus números')
  const banco = useBanco()
  const escutas = useLiveQuery(() => banco.escutas.toArray(), [banco])
  return (
    <section aria-labelledby="numeros-titulo">
      <h1
        id="numeros-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Seus números
      </h1>
      {escutas &&
        (escutas.length === 0 ? (
          <div className="mt-6 max-[760px]:mt-4">
            <Vazio
              titulo="Ainda não há números"
              texto="Quando você registra discos ouvidos, aqui aparecem os meses, as notas, as décadas, os gêneros e o tempo que passou ouvindo."
            >
              <BuscarUmArtista />
            </Vazio>
          </div>
        ) : (
          <Painel escutas={escutas} />
        ))}
    </section>
  )
}

function Painel({ escutas }: { escutas: Escuta[] }) {
  const [parametros, mudarParametros] = useSearchParams()
  const anos = anosComEscuta(escutas)
  const pedido = parametros.get('ano')
  // Sem ano no endereço, o mais recente; "todos" mostra tudo.
  const ano =
    pedido === 'todos'
      ? null
      : (anos.find((a) => String(a) === pedido) ?? anos[0])
  const visiveis = doAno(escutas, ano)
  const mudar = (novo: number | null) =>
    mudarParametros(
      { ano: novo === null ? 'todos' : String(novo) },
      {
        replace: true,
      },
    )

  return (
    <>
      <div
        role="group"
        aria-label="Ano"
        className={`${LINHA_DE_CHIPS} mt-6 border-t border-linha pt-3.5 max-[760px]:mt-4`}
      >
        <Chip
          nome="Todos"
          quantos={escutas.length}
          marcado={ano === null}
          aoTocar={() => mudar(null)}
        />
        {anos.map((a) => (
          <Chip
            key={a}
            nome={String(a)}
            quantos={doAno(escutas, a).length}
            marcado={a === ano}
            aoTocar={() => mudar(a)}
          />
        ))}
      </div>
      {ano !== null && (
        <p className="mt-5">
          <Link to={`/retrospectiva/${ano}`} className={BOTAO_SECUNDARIO}>
            Ver a retrospectiva de {ano}
          </Link>
        </p>
      )}
      <div className="mt-8 grid grid-cols-2 gap-6 max-[1000px]:grid-cols-1">
        <TempoOuvido escutas={visiveis} />
        <PorPeriodo escutas={visiveis} todas={escutas} ano={ano} />
        <Notas escutas={visiveis} />
        <Decadas escutas={visiveis} />
        <Generos escutas={visiveis} />
      </div>
    </>
  )
}

function PorPeriodo({
  escutas,
  todas,
  ano,
}: {
  escutas: Escuta[]
  todas: Escuta[]
  ano: number | null
}) {
  const barras = ano === null ? discosPorAno(todas) : discosPorMes(todas, ano)
  const dados: Dado[] = barras.map((b) => ({
    chave: b.chave,
    rotulo:
      ano === null
        ? b.chave
        : `${nomeDoMes(b.chave)} de ${b.chave.slice(0, 4)}`,
    rotuloCurto:
      ano === null ? b.chave.slice(2) : nomeDoMes(b.chave).slice(0, 3),
    valor: b.discos,
    valorEmTexto: `${contar(b.discos, 'disco', 'discos')} · ${contar(b.escutas, 'escuta', 'escutas')}`,
  }))
  const discos = new Set(escutas.map((e) => e.albumId)).size
  return (
    <CartaoDoGrafico
      id="por-periodo-titulo"
      titulo={ano === null ? 'Discos por ano' : 'Discos por mês'}
      resumo={`${contar(discos, 'disco ouvido', 'discos ouvidos')} em ${contar(escutas.length, 'escuta', 'escutas')}.`}
      dados={dados}
      colunaDoValor="Discos"
    >
      <Colunas dados={dados} />
    </CartaoDoGrafico>
  )
}

function Notas({ escutas }: { escutas: Escuta[] }) {
  const { notas, media, semNota } = distribuicaoDasNotas(escutas)
  const dados: Dado[] = notas.map(({ nota, quantas }) => ({
    chave: String(nota),
    rotulo: `Nota ${textoDaNota(nota)}`,
    rotuloCurto: textoDaNota(nota),
    valor: quantas,
    valorEmTexto: contar(quantas, 'escuta', 'escutas'),
  }))
  return (
    <CartaoDoGrafico
      id="notas-titulo"
      titulo="Suas notas"
      resumo={
        media === null
          ? 'Nenhuma escuta com nota neste período.'
          : `Média ${textoDaNota(media)}${semNota > 0 ? ` · ${contar(semNota, 'escuta sem nota', 'escutas sem nota')}` : ''}.`
      }
      dados={media === null ? undefined : dados}
      colunaDoValor="Escutas"
    >
      {media !== null && <Colunas dados={dados} altura={120} />}
    </CartaoDoGrafico>
  )
}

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
  const { musicbrainz } = useFontesDaBusca()
  const artistas = artistasMaisOuvidos(escutas)
  // A mesma consulta da página do artista e do Perfil.
  const consultas = useQueries({
    queries: artistas.map((a) => ({
      queryKey: ['artista', a.artistaId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        musicbrainz.artista(a.artistaId, { signal }),
      staleTime: Infinity,
      retry: 1,
    })),
  })
  const lidos = consultas.filter((c) => !c.isPending).length
  const generos = new Map<string, readonly GeneroDoArtista[]>()
  artistas.forEach((a, i) => {
    const dado = consultas[i].data?.dado
    if (dado) generos.set(a.artistaId, dado.genres ?? [])
  })
  const dados: Dado[] = generosFavoritos(artistas, generos).map((g) => ({
    chave: g.nome,
    rotulo: g.nome,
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

function TempoOuvido({ escutas }: { escutas: Escuta[] }) {
  const discos = discosOuvidos(escutas)
  const duracoes = useDuracoes(discos)
  const { ms, faltam, semDuracao } = tempoOuvido(escutas, duracoes)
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
          ? `Calculando: faltam ${contar(faltam, 'disco', 'discos')} de ${discos.length}.`
          : semDuracao > 0
            ? `${contar(semDuracao, 'disco ficou', 'discos ficaram')} de fora: o MusicBrainz não tem a duração ou não respondeu.`
            : ''}
      </p>
      <p className="mt-auto pt-2 text-sm">
        <Link to="/diario" className={LINK}>
          Ver as escutas no Diário
        </Link>
      </p>
    </CartaoDoGrafico>
  )
}
