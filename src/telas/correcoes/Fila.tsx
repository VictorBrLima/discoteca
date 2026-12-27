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
import { LinhaDaCorrecao } from './LinhaDaCorrecao'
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

  return (
    <>
      {fila.data.length === 0 ? (
        <Vazio
          titulo="Nada na fila"
          texto="As sugestões novas aparecem aqui, da mais antiga."
        />
      ) : (
        <ul>
          {fila.data.map((c) => (
            <LinhaDaCorrecao
              key={c.id}
              correcao={c}
              quem={<Quem correcao={c} />}
            >
              {c.minha ? (
                <p className="text-sm text-tinta-suave">
                  A sugestão é sua: outra pessoa precisa responder.
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={ocupado}
                    aria-label={`Aceitar a correção em ${c.retrato.titulo}`}
                    onClick={() =>
                      void fazer(
                        (s) => s.decidir(c.id, true),
                        `Correção em ${c.retrato.titulo} aceita. Já vale para todos.`,
                      )
                    }
                    className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
                  >
                    Aceitar
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    aria-label={`Recusar a correção em ${c.retrato.titulo}`}
                    onClick={() => setPedindo({ acao: 'recusar', correcao: c })}
                    className={BOTAO_FANTASMA}
                  >
                    Recusar
                  </button>
                </>
              )}
            </LinhaDaCorrecao>
          ))}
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
                    aria-label={`Desfazer a correção em ${c.retrato.titulo}`}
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
              ? `Recusar a correção em ${pedindo.correcao.retrato.titulo}?`
              : `Desfazer a correção em ${pedindo.correcao.retrato.titulo}?`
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
