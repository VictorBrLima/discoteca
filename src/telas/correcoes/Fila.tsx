// A fila dos adms de informações: aceitar ou recusar com um motivo, e desfazer
// o que já foi aceito. A própria sugestão espera outra pessoa.

import { useState } from 'react'
import { Link } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { Vazio } from '../../componentes/Vazio'
import type { CorrecaoNaFila } from '../../conta/correcoes'
import {
  useCorrecoesDecididas,
  useFilaDeCorrecoes,
} from '../../conta/useCorrecoes'
import { nomeDaCorrecao } from '../../dominio/correcoes'
import { InformacoesDoArtista, LinhaDaCorrecao } from './LinhaDaCorrecao'
import { PedirMotivo } from './PedirMotivo'
import { useFazer } from './useFazer'

function Quem({ correcao }: { correcao: CorrecaoNaFila }) {
  return (
    <>
      {correcao.arroba && (
        <>
          {' · sugerida por '}
          <Link
            to={`/pessoa/${correcao.arroba}`}
            className="text-tinta hover:underline"
          >
            @{correcao.arroba}
          </Link>
        </>
      )}
      {correcao.decididaPor && ` · resposta de @${correcao.decididaPor}`}
    </>
  )
}

/** As de um artista enviadas pela mesma pessoa ficam juntas, na da mais antiga. */
function juntarPorArtista(fila: readonly CorrecaoNaFila[]): CorrecaoNaFila[][] {
  const grupos = new Map<string, CorrecaoNaFila[]>()
  for (const c of fila) {
    const chave = c.artistaId ? `${c.artistaId} ${c.arroba ?? ''}` : c.id
    grupos.set(chave, [...(grupos.get(chave) ?? []), c])
  }
  return [...grupos.values()]
}

export function Fila() {
  const fila = useFilaDeCorrecoes()
  const decididas = useCorrecoesDecididas()
  const { fazer, ocupado } = useFazer()
  const [pedindo, setPedindo] = useState<{
    acao: 'recusar' | 'desfazer'
    correcao: CorrecaoNaFila
  }>()

  if (fila.isError || decididas.isError)
    return <NaoCarregou oQue="a fila" consultas={[fila, decididas]} />
  if (!fila.data || !decididas.data)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />

  const botoes = (c: CorrecaoNaFila) =>
    c.minha ? (
      <p className="text-sm text-tinta-suave">
        A sugestão é sua: outra pessoa precisa responder.
      </p>
    ) : (
      <>
        <button
          type="button"
          disabled={ocupado}
          aria-label={`Aceitar ${nomeDaCorrecao(c)}`}
          onClick={() =>
            void fazer(
              (s) => s.decidir(c.id, true),
              c.artistaId
                ? `Informação de ${c.retrato.titulo} aceita. Já vale para todos.`
                : `Correção em ${c.retrato.titulo} aceita. Já vale para todos.`,
            )
          }
          className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
        >
          Aceitar
        </button>
        <button
          type="button"
          disabled={ocupado}
          aria-label={`Recusar ${nomeDaCorrecao(c)}`}
          onClick={() => setPedindo({ acao: 'recusar', correcao: c })}
          className={BOTAO_FANTASMA}
        >
          Recusar
        </button>
      </>
    )

  return (
    <>
      {fila.data.length === 0 ? (
        <Vazio
          titulo="Nada na fila"
          texto="As sugestões novas aparecem aqui, da mais antiga."
        />
      ) : (
        <ul>
          {juntarPorArtista(fila.data).map((grupo) => {
            const [c] = grupo
            const quem = <Quem correcao={c} />
            return c.artistaId ? (
              <InformacoesDoArtista
                key={c.id}
                correcoes={grupo}
                quem={quem}
                botoes={botoes}
              />
            ) : (
              <LinhaDaCorrecao key={c.id} correcao={c} quem={quem}>
                {botoes(c)}
              </LinhaDaCorrecao>
            )
          })}
        </ul>
      )}
      {decididas.data.length > 0 && (
        <section aria-labelledby="correcoes-decididas" className="mt-12">
          <h2 id="correcoes-decididas" className="tipo-headline">
            Já respondidas
          </h2>
          <ul className="mt-2">
            {decididas.data.map((c) => (
              <LinhaDaCorrecao
                key={c.id}
                correcao={c}
                quem={<Quem correcao={c} />}
              >
                {c.estado === 'aceita' && (
                  <button
                    type="button"
                    disabled={ocupado}
                    aria-label={`Desfazer ${nomeDaCorrecao(c)}`}
                    onClick={() =>
                      setPedindo({ acao: 'desfazer', correcao: c })
                    }
                    className={BOTAO_FANTASMA}
                  >
                    Desfazer
                  </button>
                )}
              </LinhaDaCorrecao>
            ))}
          </ul>
        </section>
      )}
      {pedindo && (
        <PedirMotivo
          titulo={
            pedindo.acao === 'recusar'
              ? `Recusar ${nomeDaCorrecao(pedindo.correcao)}?`
              : `Desfazer ${nomeDaCorrecao(pedindo.correcao)}?`
          }
          texto={
            pedindo.acao === 'recusar'
              ? 'Quem sugeriu vai ler o motivo.'
              : 'Volta a valer o que havia antes, para todos. Quem sugeriu vai ler o motivo.'
          }
          confirmar={pedindo.acao === 'recusar' ? 'Recusar' : 'Desfazer'}
          aoConfirmar={(motivo) =>
            pedindo.acao === 'recusar'
              ? fazer(
                  (s) => s.decidir(pedindo.correcao.id, false, motivo),
                  'Correção recusada.',
                )
              : fazer(
                  (s) => s.desfazer(pedindo.correcao.id, motivo),
                  'Correção desfeita.',
                )
          }
          aoFechar={() => setPedindo(undefined)}
        />
      )}
    </>
  )
}
