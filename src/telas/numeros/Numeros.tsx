import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { CartaoDoGrafico, Colunas, type Dado } from '../../componentes/Graficos'
import { Voltar } from '../../componentes/Voltar'
import { Vazio } from '../../componentes/Vazio'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import type { Escuta } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { formatarData, nomeDoMes } from '../../dominio/datas'
import { distribuicaoDasNotas } from '../../dominio/diario'
import {
  anosComEscuta,
  contar,
  discosPorAno,
  discosPorMes,
  doAno,
  ritmoSemanal,
} from '../../dominio/numeros'
import {
  comData,
  hojeLocal,
  textoDaMedia,
  textoDaNota,
} from '../../dominio/registro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BuscarUmArtista } from '../BuscarUmArtista'
import { SemData } from '../SemData'
import { Decadas, Generos, TempoOuvido } from './Cartoes'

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
      <Voltar acima={{ para: '/perfil', nome: 'Perfil' }} />
      <h1
        id="numeros-titulo"
        tabIndex={-1}
        className="mt-6 tipo-display outline-none"
      >
        Seus números
      </h1>
      {escutas &&
        (comData(escutas).length === 0 ? (
          <div className="mt-6 max-[760px]:mt-4">
            <Vazio
              titulo="Ainda não há números"
              texto="Quando você registra discos ouvidos, aqui aparecem os meses, as notas, as décadas, os gêneros e o tempo que passou ouvindo."
            >
              <BuscarUmArtista />
              <SemData escutas={escutas} />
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
          quantos={comData(escutas).length}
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
      <SemData escutas={escutas} />
      <div className="mt-8 grid grid-cols-2 gap-6 max-[1000px]:grid-cols-1">
        <TempoOuvido escutas={visiveis} />
        <PorPeriodo escutas={visiveis} todas={escutas} ano={ano} />
        <Notas escutas={visiveis} ano={ano} />
        <Decadas escutas={visiveis} />
        <Generos escutas={visiveis} />
        <SeuRitmo escutas={escutas} />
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

/** As últimas semanas, seja qual for o ano escolhido (decisão 0067). */
function SeuRitmo({ escutas }: { escutas: Escuta[] }) {
  const [hoje] = useState(() => hojeLocal(new Date()))
  const { semanas, media } = ritmoSemanal(escutas, hoje)
  const dados: Dado[] = semanas.map((s, i) => {
    const mes = nomeDoMes(s.chave.slice(0, 7)).slice(0, 3)
    const doMesAnterior =
      semanas[i - 1]?.chave.slice(0, 7) === s.chave.slice(0, 7)
    return {
      chave: s.chave,
      rotulo: `Semana de ${formatarData(s.chave)}`,
      // Doze datas não cabem no celular: só a primeira semana diz o mês.
      rotuloCurto: doMesAnterior ? '' : mes,
      valor: s.discos,
      valorEmTexto: contar(s.discos, 'disco', 'discos'),
    }
  })
  const porSemana = media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return (
    <CartaoDoGrafico
      id="ritmo-titulo"
      titulo="Seu ritmo"
      resumo={
        media === 0
          ? 'Nenhuma escuta nas últimas 12 semanas.'
          : `Nas últimas 12 semanas, em média ${porSemana} ${media < 2 ? 'disco' : 'discos'} por semana.`
      }
      dados={media === 0 ? undefined : dados}
      colunaDoValor="Discos"
    >
      {media > 0 && <Colunas dados={dados} altura={120} />}
    </CartaoDoGrafico>
  )
}

function Notas({ escutas, ano }: { escutas: Escuta[]; ano: number | null }) {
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
          : `Média ${textoDaMedia(media)} das escutas${ano === null ? '' : ` de ${ano}`}${semNota > 0 ? ` · ${contar(semNota, 'escuta sem nota', 'escutas sem nota')}` : ''}.`
      }
      dados={media === null ? undefined : dados}
      colunaDoValor="Escutas"
    >
      {media !== null && <Colunas dados={dados} altura={120} />}
    </CartaoDoGrafico>
  )
}
