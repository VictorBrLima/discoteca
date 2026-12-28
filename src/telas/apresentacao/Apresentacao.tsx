// O Início de quem não tem conta (decisão 0069): a página que conta o que é a
// Discoteca, com a rolagem. A busca e o Entrar são os do app; os exemplos
// estão em exemplos.ts, e nada do que se experimenta aqui é guardado.

import { useCallback, useRef } from 'react'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { useVigiarAAbertura } from './aberturaAVista'
import './apresentacao.css'
import { CenaDoDisco } from './CenaDoDisco'
import { Comunidade } from './Comunidade'
import { Estante } from './Estante'
import { Fim, Perguntas } from './FimDaPagina'
import { Frase } from './Frase'
import { HistoriaAberta } from './HistoriaAberta'
import { abrirABusca } from './irPara'
import { Obra } from './Obra'
import { useSemMovimento } from './rolagem'
import { TocaDiscos } from './TocaDiscos'
import { useExperiencia } from './useExperiencia'

export function Apresentacao({ aoCriarConta }: { aoCriarConta: () => void }) {
  useTituloDaPagina()
  const semMovimento = useSemMovimento()
  // Trocar a preferência monta a página de novo, sem restos do outro modo.
  return (
    <Historia
      key={String(semMovimento)}
      semMovimento={semMovimento}
      aoCriarConta={aoCriarConta}
    />
  )
}

function Historia({
  semMovimento,
  aoCriarConta,
}: {
  semMovimento: boolean
  aoCriarConta: () => void
}) {
  const experiencia = useExperiencia()
  const escolher = useRef<HTMLButtonElement>(null)
  useVigiarAAbertura(escolher)
  const irANota = useRef(() => {})
  const guardarIrANota = useCallback((ir: () => void) => {
    irANota.current = ir
  }, [])
  return (
    <div className={`apresentacao ${semMovimento ? 'sem-movimento' : ''}`}>
      <div className="abertura faixa">
        <div className="conteudo">
          <div>
            <h1 id="inicio-titulo" tabIndex={-1}>
              Disco por disco, do primeiro ao último
            </h1>
            <p className="mt-[22px] mb-7 max-w-[36em] text-[18px] max-[900px]:mt-4 max-[900px]:mb-5 max-[900px]:text-base">
              Escolha um artista e ouça a obra na ordem em que saiu. Dê a sua
              nota antes de ver a da crítica e guarde tudo no seu diário.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                ref={escolher}
                type="button"
                onClick={abrirABusca}
                className={BOTAO_PRIMARIO}
              >
                Escolher um artista
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={aoCriarConta}
                className={BOTAO_SECUNDARIO}
              >
                Criar conta grátis
              </button>
            </div>
            <p className="mt-3.5 text-[15px] text-tinta-suave">
              Grátis. Dá para explorar o catálogo sem conta.
            </p>
          </div>
          <TocaDiscos semMovimento={semMovimento} />
        </div>
      </div>
      <Frase semMovimento={semMovimento} />
      <Obra semMovimento={semMovimento} />
      <CenaDoDisco
        experiencia={experiencia}
        semMovimento={semMovimento}
        aoIrANota={guardarIrANota}
      />
      <HistoriaAberta
        experiencia={experiencia}
        semMovimento={semMovimento}
        irANota={() => irANota.current()}
      />
      <Estante semMovimento={semMovimento} />
      <Comunidade experiencia={experiencia} semMovimento={semMovimento} />
      <Perguntas />
      <Fim />
    </div>
  )
}
