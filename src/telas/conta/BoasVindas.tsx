// Boas-vindas (Fase 8, docs/fase-8.md, F8-3): depois do primeiro login, uma
// vez por conta, três páginas: o que é a Discoteca, a conta em todo lugar e,
// por último, "Disco por disco", a apresentação do Início vazio (decisão
// 0032). A marca de vistas sincroniza: o outro aparelho não as mostra de novo.

import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { useConta, useSincronizacao } from '../../conta/useConta'
import { useBanco } from '../../dados/contextoBanco'
import { contar } from '../../dominio/numeros'
import { useTituloDaPagina } from '../../tituloDaPagina'
import {
  CartaoDeInstalar,
  dispensarConvite,
  useConviteCabe,
} from '../ConviteParaInstalar'
import { DiscoPorDisco } from '../Inicio'

const BOTAO_PRIMARIO =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover'
const BOTAO_FANTASMA =
  'inline-flex min-h-11 items-center px-1 tipo-rotulo text-tinta-suave hover:text-tinta'

const PAGINAS = 3

export function BoasVindas() {
  useTituloDaPagina('Boas-vindas')
  const banco = useBanco()
  const conta = useConta()
  const { primeira } = useSincronizacao()
  const [pagina, setPagina] = useState(0)
  const convite = useConviteCabe()
  const dispensar = () =>
    dispensarConvite(banco).then(
      () => undefined,
      () => undefined,
    )
  // Quem chegou por um link (um disco, uma resenha) volta a ele no fim.
  const de = (useLocation().state as { de?: string } | null)?.de ?? '/'
  const titulo = useRef<HTMLHeadingElement>(null)
  const primeiraPagina = useRef(true)

  // Abrir já conta como visto: quem sai no meio não as vê de novo.
  useEffect(() => {
    void banco.configuracoes
      .put({ chave: 'boasVindas', valor: true })
      .catch(() => undefined)
  }, [banco])

  // Ao passar de página, o foco vai ao título dela.
  useEffect(() => {
    if (primeiraPagina.current) {
      primeiraPagina.current = false
      return
    }
    const alvo =
      titulo.current ?? document.querySelector<HTMLElement>('#inicio-titulo')
    alvo?.focus()
  }, [pagina])

  const nome = conta?.usuario.nome?.split(/\s+/)[0]
  const subiram =
    primeira?.primeira && primeira.enviados > 0 ? primeira.enviados : 0

  const passos = (
    <nav
      aria-label="Páginas das boas-vindas"
      className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-linha pt-6"
    >
      <span className="tipo-pequeno text-tinta-suave">
        {pagina + 1} de {PAGINAS}
      </span>
      {pagina > 0 && (
        <button
          type="button"
          onClick={() => setPagina(pagina - 1)}
          className={BOTAO_FANTASMA}
        >
          Voltar
        </button>
      )}
      {pagina < PAGINAS - 1 ? (
        <button
          type="button"
          onClick={() => {
            // Seguiu sem instalar: o Início não convida de novo.
            if (pagina === 1 && convite) void dispensar()
            setPagina(pagina + 1)
          }}
          className={`ml-auto ${BOTAO_PRIMARIO}`}
        >
          Continuar
        </button>
      ) : (
        <Link to={de} className={`ml-auto ${BOTAO_PRIMARIO}`}>
          {de === '/' ? 'Ir para o Início' : 'Voltar para onde você estava'}
        </Link>
      )}
    </nav>
  )

  if (pagina === PAGINAS - 1)
    return (
      <>
        <DiscoPorDisco>{null}</DiscoPorDisco>
        {passos}
      </>
    )

  return (
    <section aria-labelledby="boas-vindas-titulo" className="max-w-[44rem]">
      {pagina === 0 ? (
        <>
          <h1
            ref={titulo}
            id="boas-vindas-titulo"
            tabIndex={-1}
            className="tipo-display outline-none"
          >
            {nome ? `Boas-vindas, ${nome}` : 'Boas-vindas'}
          </h1>
          <p className="mt-5 tipo-rotulo">
            A Discoteca é um diário de escuta: você percorre a obra de um
            artista na ordem em que os discos saíram, dá a sua nota, escreve e
            guarda as faixas que marcaram.
          </p>
          <p className="mt-4 text-tinta-suave">
            O Spotify fica só para ouvir. Notas, resenhas, favoritas e o
            progresso de cada jornada ficam aqui.
          </p>
          {subiram > 0 && (
            <p className="mt-4 text-tinta-suave">
              {contar(subiram, 'registro', 'registros')} deste navegador{' '}
              {subiram === 1 ? 'já está' : 'já estão'} na sua conta.
            </p>
          )}
        </>
      ) : (
        <>
          <h1
            ref={titulo}
            id="boas-vindas-titulo"
            tabIndex={-1}
            className="tipo-display outline-none"
          >
            Em todo lugar
          </h1>
          <p className="mt-5 tipo-rotulo">
            Entre com a mesma conta no celular e no computador: o que você
            registra num aparece no outro.
          </p>
          <p className="mt-4 text-tinta-suave">
            Sem internet, a Discoteca continua funcionando e sincroniza quando a
            conexão volta. Os dados são seus: o backup e o apagar a conta ficam
            nas{' '}
            <Link to="/configuracoes" className={LINK}>
              Configurações
            </Link>
            .
          </p>
          {convite && (
            <div className="mt-8">
              <CartaoDeInstalar
                jeito={convite}
                aoRecusar={dispensar}
                nota="Se preferir depois, é só ir em Configurações, na aba Preferências."
              />
            </div>
          )}
        </>
      )}
      {passos}
    </section>
  )
}
