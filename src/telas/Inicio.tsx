import { Sulcos } from '../componentes/Sulcos'
import { useTituloDaPagina } from '../tituloDaPagina'

// Início sem dados: a busca fica no topo (F1-5); "Continue sua jornada" e
// "Quero ouvir" entram na F1-8 e na F1-10. Até lá, o Início explica o ritual.
const PASSOS = [
  {
    titulo: 'Escolha um artista',
    texto:
      'A discografia aparece na ordem em que aconteceu, só com os discos originais.',
  },
  {
    titulo: 'Ouça o próximo disco',
    texto: 'Um toque abre a edição certa no Spotify.',
  },
  {
    titulo: 'Registre sua escuta',
    texto: 'Sua nota, uma resenha curta e as faixas que marcaram.',
  },
]

export function Inicio() {
  useTituloDaPagina()

  return (
    <section aria-labelledby="inicio-titulo">
      <div className="grid items-center gap-x-16 md:grid-cols-[auto_minmax(0,40rem)]">
        {/* No computador, o disco fica à esquerda do texto. */}
        <Sulcos
          ouvidos={0}
          atual={0}
          total={12}
          tamanho={200}
          className="hidden md:block"
        />
        <div>
          <Sulcos
            ouvidos={0}
            atual={0}
            total={12}
            tamanho={96}
            className="mb-6 md:hidden"
          />
          <h1
            id="inicio-titulo"
            tabIndex={-1}
            className="tipo-display outline-none"
          >
            Disco por disco
          </h1>
          <p className="mt-5 tipo-rotulo">
            Busque um artista no campo do topo e percorra a obra dele, disco por
            disco.
          </p>
          <p className="mt-4 flex items-start gap-3 text-tinta-suave">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
              className="mt-0.5 size-5 flex-none fill-none stroke-destaque"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
              <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
            </svg>
            Sua opinião vem primeiro: a crítica e os prêmios de cada disco só
            abrem depois que você o ouve.
          </p>
        </div>
      </div>
      <ol className="mt-12 grid gap-x-10 gap-y-8 border-t border-linha pt-8 md:grid-cols-3">
        {PASSOS.map((passo, i) => (
          <li key={passo.titulo} className="flex gap-4">
            <span
              aria-hidden="true"
              className="min-w-7 flex-none tipo-numeral text-tinta-suave max-[760px]:text-[36px]"
            >
              {i + 1}
            </span>
            <div className="pt-1">
              <h2 className="tipo-titulo">{passo.titulo}</h2>
              <p className="mt-1.5 text-tinta-suave">{passo.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
