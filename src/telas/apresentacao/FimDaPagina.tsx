// Da coleção do ano ao rodapé: as partes da página inicial sem conta que não
// ficam presas à janela.

import { memo, useRef } from 'react'
import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { IconeCoracao, IconeSeta, IconeVisto } from '../../componentes/icones'
import { COLECAO, CREDITOS_DAS_FOTOS } from './exemplos'
import { abrirABusca, irParaAParte } from './irPara'
import { CapaDoExemplo } from './partes'
import { aparecerEmFila, entre, subida, suave, useEntrada } from './rolagem'

/** Quantos discos caem em cada mês do ano de exemplo. */
const MESES: readonly [string, number][] = [
  ['Jan', 2],
  ['Fev', 4],
  ['Mar', 3],
  ['Abr', 5],
  ['Mai', 2],
  ['Jun', 6],
  ['Jul', 4],
  ['Ago', 3],
  ['Set', 5],
  ['Out', 7],
  ['Nov', 4],
  ['Dez', 3],
]

/** Os discos de cada mês, espalhados pela coleção. */
const ANO = MESES.map(([mes, quantos], i) => {
  const antes = MESES.slice(0, i).reduce((soma, [, n]) => soma + n, 0)
  return {
    mes,
    discos: Array.from(
      { length: quantos },
      (_, j) => COLECAO[((antes + j) * 7) % COLECAO.length],
    ),
  }
})

export const AnoDeExemplo = memo(function AnoDeExemplo({
  semMovimento,
}: {
  semMovimento: boolean
}) {
  const ano = useRef<HTMLDivElement>(null)
  useEntrada(
    ano,
    (elemento) => {
      const capas = elemento.querySelectorAll<HTMLElement>('.capa')
      aparecerEmFila(capas, subida(elemento, 0.1, 0.85) * (capas.length + 8), 8)
    },
    semMovimento,
  )
  return (
    <section id="diario">
      <div className="conteudo">
        <h2 tabIndex={-1}>E o ano vira uma coleção</h2>
        <p className="subtitulo">
          Cada escuta entra no diário com a data, a nota, a resenha e as faixas
          que marcaram. Em dezembro, a retrospectiva já está pronta.
        </p>
        <div
          ref={ano}
          role="img"
          aria-label="Exemplo de um ano de escutas, com os discos empilhados por mês"
          className="ano-de-exemplo"
        >
          {ANO.map(({ mes, discos }) => (
            <div key={mes}>
              {discos.map((disco, i) => (
                <CapaDoExemplo key={i} disco={disco} />
              ))}
              <small>{mes}</small>
            </div>
          ))}
        </div>
        <p className="nota-de-rodape">
          Exemplo de um ano: cada capa é um disco ouvido.
        </p>
      </div>
    </section>
  )
})

const TOCADAS = [
  'Airbag',
  'Paranoid Android',
  'Karma Police',
  'No Surprises',
  'Lucky',
]
const FAVORITAS = ['Airbag', 'Karma Police', 'Lucky']

export const FicaNaDiscoteca = memo(function FicaNaDiscoteca({
  semMovimento,
}: {
  semMovimento: boolean
}) {
  const fica = useRef<HTMLUListElement>(null)
  useEntrada(
    fica,
    (lista) => {
      const itens = [...lista.children] as HTMLElement[]
      const posicao = subida(lista, 0.2, 0.65) * (itens.length + 1)
      itens.forEach((item, i) =>
        item.style.setProperty(
          '--o',
          String(suave(entre(posicao - i, 0, 1.6))),
        ),
      )
    },
    semMovimento,
  )
  return (
    <section id="spotify" className="chao">
      <div className="do-spotify conteudo">
        <div>
          <h2 tabIndex={-1}>Toca no Spotify, fica na Discoteca</h2>
          <ul className="mt-[22px] grid gap-3">
            {[
              'Um toque abre o disco no Spotify, e não uma busca.',
              'A nota, a resenha e as favoritas ficam aqui.',
            ].map((texto) => (
              <li key={texto} className="flex items-start gap-2.5">
                <IconeVisto className="mt-0.5 size-5" />
                {texto}
              </li>
            ))}
          </ul>
          <p className="mt-[26px] border-t border-linha pt-[18px] text-[17px]">
            Usa outro streaming? Quando há link, o disco também abre no Apple
            Music, no Deezer, no YouTube Music e em outros.
          </p>
        </div>
        <div className="ponte">
          <div className="lado">
            <h3>Toca no Spotify</h3>
            <ul>
              {TOCADAS.map((faixa) => (
                <li key={faixa}>{faixa}</li>
              ))}
            </ul>
          </div>
          <div className="lado">
            <h3>Fica na Discoteca</h3>
            <ul ref={fica}>
              <li className="vem">
                Sua nota <b>4,0</b>
              </li>
              <li className="vem text-tinta-suave">
                “Envelheceu como um aviso.”
              </li>
              {FAVORITAS.map((faixa) => (
                <li key={faixa} className="vem">
                  {faixa}
                  <span className="text-coracao">
                    <IconeCoracao marcado />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
})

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
          <a
            href="#comunidade"
            onClick={(evento) => {
              evento.preventDefault()
              irParaAParte('comunidade')
            }}
            className="leading-[44px] no-underline hover:text-tinta"
          >
            Comunidade
          </a>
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
