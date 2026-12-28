// Os avisos da Comunidade (decisão 0068): quem curtiu o que você publicou ou
// comentou, quem respondeu e o que saiu do ar. Abrir marca tudo como visto.

import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { IconeAlerta } from '../../componentes/icones'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { Vazio } from '../../componentes/Vazio'
import type { AvisoDaComunidade } from '../../dominio/avisosDaComunidade'
import { formatarData } from '../../dominio/datas'
import { contar } from '../../dominio/numeros'
import { hojeLocal } from '../../dominio/registro'
import { Avatar } from './Avatar'
import {
  useAvisosDaComunidade,
  useAvisosVistosAte,
  useMarcarAvisosVistos,
} from './useComunidade'

export function Avisos() {
  const { avisos, consultas } = useAvisosDaComunidade()
  const vistosAte = useAvisosVistosAte()
  if (consultas.some((c) => c.isError))
    return <NaoCarregou oQue="os avisos" consultas={consultas} />
  if (!avisos || vistosAte === undefined)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (avisos.length === 0)
    return (
      <div className="mt-4">
        <Vazio
          titulo="Nenhum aviso"
          texto="Quando alguém curtir o que você publicou ou responder a um comentário seu, aparece aqui."
        />
      </div>
    )
  return <Lista avisos={avisos} vistosAte={vistosAte} />
}

function Lista({
  avisos,
  vistosAte,
}: {
  avisos: AvisoDaComunidade[]
  vistosAte: string
}) {
  const marcar = useMarcarAvisosVistos()
  // A marca de novo fica até a pessoa sair daqui.
  const [desde] = useState(vistosAte)
  const maisNovo = avisos[0].em
  useEffect(() => {
    // Nunca volta atrás: outro aparelho pode ter visto mais.
    if (maisNovo > vistosAte) void marcar(maisNovo)
  }, [maisNovo, vistosAte, marcar])

  return (
    <ul>
      {avisos.map((a) => (
        <li
          key={a.chave}
          className="relative flex gap-3 border-linha py-4 not-first:border-t"
        >
          {a.quem.length > 0 ? (
            <Avatar perfil={a.quem[0]} />
          ) : (
            <span className="flex size-10 flex-none items-center justify-center">
              <IconeAlerta className="size-6 text-sulco-atual" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="break-words">
              <Link
                to={a.para}
                className="after:absolute after:inset-0 hover:underline"
              >
                <Frase aviso={a} />
              </Link>
            </p>
            {a.texto && (
              <p className="mt-0.5 line-clamp-2 break-words text-tinta-suave">
                {a.texto}
              </p>
            )}
            <p className="mt-0.5 text-sm text-tinta-suave">
              {formatarData(hojeLocal(new Date(a.em)))}
            </p>
          </div>
          {a.em > desde && (
            <span className="self-start rounded-full bg-primario px-2 text-sm font-semibold text-primario-tinta">
              Novo
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

function Frase({
  aviso: { tipo, quem, titulo },
}: {
  aviso: AvisoDaComunidade
}) {
  const alvo = <strong className="font-semibold">{titulo}</strong>
  if (tipo === 'retirado') return <>O seu comentário em {alvo} saiu do ar</>
  const pessoas = (
    <strong className="font-semibold">
      @{quem[0].arroba}
      {quem.length === 2 && ` e @${quem[1].arroba}`}
      {quem.length > 2 &&
        ` e mais ${contar(quem.length - 1, 'pessoa', 'pessoas')}`}
    </strong>
  )
  if (tipo === 'resposta')
    return (
      <>
        {pessoas} respondeu na conversa de {alvo}
      </>
    )
  const oque: Record<'resenha' | 'lista' | 'comentario', ReactNode> = {
    resenha: 'a sua resenha de',
    lista: 'a sua lista',
    comentario: 'o seu comentário em',
  }
  return (
    <>
      {pessoas} {quem.length > 1 ? 'curtiram' : 'curtiu'} {oque[tipo]} {alvo}
    </>
  )
}
