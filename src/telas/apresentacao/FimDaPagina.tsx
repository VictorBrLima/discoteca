// As perguntas, o convite final e o rodapé da página inicial sem conta.

import { memo } from 'react'
import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { IconeSeta } from '../../componentes/icones'
import { CREDITOS_DAS_FOTOS } from './exemplos'
import { abrirABusca } from './irPara'

const PERGUNTAS: readonly [string, string][] = [
  [
    'Preciso pagar?',
    'Não. A Discoteca é gratuita, e o catálogo abre sem conta. Ela só é pedida na hora de guardar.',
  ],
  [
    'Preciso do Spotify?',
    'Não. Quando há link, o disco também abre em outros streamings. As notas, o diário e a comunidade funcionam sem nenhum deles.',
  ],
  [
    'Alguém vê as minhas notas?',
    'Só se você publicar. Cada nota, resenha e lista começa privada. Já os comentários nos discos aparecem para todos que têm conta.',
  ],
  [
    'Os dados são meus?',
    'São. Dá para exportar tudo e apagar a conta quando quiser.',
  ],
  [
    'Preciso entender de música?',
    'Não. As trilhas e as jornadas dizem por onde começar, e o estudo do disco conta o resto.',
  ],
  [
    'O que mais tem na Discoteca?',
    'Novidades do Brasil e do mundo, biografias dos artistas, listas de faixas e de discos, e os seus números: os artistas, os gêneros e as décadas que mais aparecem no seu diário.',
  ],
  [
    'Funciona no celular?',
    'Sim. Dá para instalar na tela inicial, sem loja de apps.',
  ],
]

export const Perguntas = memo(function Perguntas() {
  return (
    <section id="perguntas">
      <div className="perguntas conteudo">
        <h2 tabIndex={-1}>Perguntas</h2>
        <div className="border-b border-linha">
          {PERGUNTAS.map(([pergunta, resposta]) => (
            <details key={pergunta} className="border-t border-linha">
              <summary className="flex cursor-pointer list-none justify-between gap-4 py-4 tipo-titulo [&::-webkit-details-marker]:hidden">
                {pergunta}
                <IconeSeta className="size-5 -rotate-90 transition-[rotate]" />
              </summary>
              <p className="max-w-[40em] pb-[18px] text-tinta-suave">
                {resposta}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
})

/** O convite final, que abre a busca, e o rodapé com o que abre sem conta. */
export const Fim = memo(function Fim() {
  return (
    <>
      <section className="fim" aria-label="Comece aqui">
        <div className="conteudo">
          <button
            type="button"
            onClick={abrirABusca}
            aria-label="Comece sua história com a Discoteca"
            className="comece"
          >
            <span>Comece sua história com a</span>
            <span className="marca" aria-hidden="true">
              Disco
              <i />
              Teca
            </span>
          </button>
        </div>
      </section>
      <footer className="border-t border-linha py-3 text-sm text-tinta-suave">
        <div className="conteudo flex flex-wrap gap-x-[26px]">
          <span className="leading-[44px]">Discoteca</span>
          {[
            ['/explorar', 'Explorar'],
            ['/trilhas', 'Trilhas'],
            ['/novidades', 'Novidades'],
          ].map(([para, nome]) => (
            <LinkDoRodape key={para} para={para} nome={nome} />
          ))}
          <LinkDoRodape para="/privacidade" nome="Privacidade" />
          <LinkDoRodape para="/fontes" nome="De onde vêm os dados" />
          <details className="basis-full">
            <summary className="w-fit cursor-pointer py-2.5 leading-6">
              Créditos das fotos
            </summary>
            <p className="max-w-[70em] pb-3">
              Fotos dos artistas do Wikimedia Commons, recortadas:{' '}
              {CREDITOS_DAS_FOTOS.map(({ nome, arquivo, credito }, i) => (
                <span key={nome}>
                  {i > 0 && '; '}
                  {nome} (
                  <a
                    href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(arquivo.replaceAll(' ', '_'))}`}
                    target="_blank"
                    rel="noreferrer"
                    className={LINK}
                  >
                    {credito}
                  </a>
                  )
                </span>
              ))}
              .
            </p>
          </details>
        </div>
      </footer>
    </>
  )
})

function LinkDoRodape({ para, nome }: { para: string; nome: string }) {
  return (
    <Link to={para} className="leading-[44px] no-underline hover:text-tinta">
      {nome}
    </Link>
  )
}
