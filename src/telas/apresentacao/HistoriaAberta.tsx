import { useRef, type ReactNode } from 'react'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { textoDaMedia } from '../../dominio/registro'
import { RESENHA_DE_EXEMPLO } from './exemplos'
import { abrirABusca } from './irPara'
import { subida, suave, useAoAparecer, useEntrada } from './rolagem'
import type { Experiencia } from './useExperiencia'

/** O que se abre depois da opinião: a crítica, a época, os prêmios. */
export function HistoriaAberta({
  experiencia,
  semMovimento,
  irANota,
}: {
  experiencia: Experiencia
  semMovimento: boolean
  irANota: () => void
}) {
  const secao = useRef<HTMLElement>(null)
  const { nota, notaPropria, resenha, resenhaPropria } = experiencia
  useEntrada(
    secao,
    (elemento) =>
      elemento
        .querySelectorAll('.fato')
        .forEach((fato) =>
          fato
            .querySelector<HTMLElement>('.grande')!
            .style.setProperty('--t', String(suave(subida(fato, 0.08, 0.42)))),
        ),
    semMovimento,
  )
  // Sem as cenas da rolagem, o exemplo se preenche ao chegar aqui.
  useAoAparecer(secao, () => experiencia.passarOExemplo(1), semMovimento)

  const deExemplo = [
    !notaPropria && 'nota',
    !resenhaPropria && 'resenha',
  ].filter(Boolean)
  return (
    <section id="abre" ref={secao}>
      <div className="conteudo">
        <h2 tabIndex={-1}>Aí a história se abre</h2>
        <p className="subtitulo">
          Com a sua opinião guardada, abre-se o que houver sobre o disco: a
          crítica, os prêmios e o que acontecia quando ele saiu.
        </p>
        <div className="fatos">
          <Fato grande={nota === undefined ? '?' : textoDaMedia(nota)}>
            <h3>Você e a crítica</h3>
            {/* O exemplo guarda o lugar dele antes de aparecer: o que está
                abaixo não pode mudar de altura no meio de um salto. */}
            {(!resenhaPropria || resenha.trim()) && (
              <p className={`mb-4 ${resenha ? '' : 'invisible'}`}>
                “{resenhaPropria ? resenha : RESENHA_DE_EXEMPLO}”
              </p>
            )}
            <Barra
              nome={notaPropria ? 'Você' : 'Você (exemplo)'}
              nota={nota}
              sua
            />
            <Barra nome="AllMusic" nota={5} />
            <Barra nome="Album of the Year" nota={4.7} />
            {deExemplo.length > 0 && (
              <p className="pt-3">
                {deExemplo.length > 1
                  ? 'Nota e resenha de exemplo.'
                  : deExemplo[0] === 'nota'
                    ? 'Nota de exemplo.'
                    : 'Resenha de exemplo.'}
                {!notaPropria &&
                  ' No seu diário, a crítica só abre depois da sua nota.'}
              </p>
            )}
            {!notaPropria && (
              <button
                type="button"
                onClick={irANota}
                className={`mt-3 ${BOTAO_SECUNDARIO}`}
              >
                Dar a minha nota
              </button>
            )}
          </Fato>
          <Fato grande="1997">
            <h3>Na época</h3>
            <p>
              Gravado entre um espaço de ensaio em Oxfordshire e uma mansão
              histórica em Bath. A gravadora achou o disco pouco comercial; ele
              chegou ao primeiro lugar no Reino Unido.
            </p>
          </Fato>
          <Fato grande="Grammy">
            <h3>Prêmio</h3>
            <p>Melhor álbum de música alternativa, em 1998.</p>
          </Fato>
          <Fato grande="2014">
            <h3>Legado</h3>
            <p>
              Ajudou a levar o rock britânico para longe do britpop, e entrou no
              Registro Nacional de Gravações dos Estados Unidos.
            </p>
          </Fato>
        </div>
        <p className="nota-de-rodape">Fontes: Wikipedia e Wikidata.</p>
        <button
          type="button"
          onClick={abrirABusca}
          className={`mt-8 ${BOTAO_PRIMARIO}`}
        >
          Escolher um artista
        </button>
      </div>
    </section>
  )
}

function Fato({ grande, children }: { grande: string; children: ReactNode }) {
  return (
    <div className="fato">
      <div className="grande">{grande}</div>
      <div>{children}</div>
    </div>
  )
}

function Barra({
  nome,
  nota,
  sua = false,
}: {
  nome: string
  nota: number | undefined
  sua?: boolean
}) {
  return (
    <div className={`barra-de-nota ${sua ? 'sua' : ''}`}>
      <span>{nome}</span>
      <i style={{ width: `${(nota ?? 0) * 20}%` }} />
      <b>{nota === undefined ? '–' : textoDaMedia(nota)}</b>
    </div>
  )
}
