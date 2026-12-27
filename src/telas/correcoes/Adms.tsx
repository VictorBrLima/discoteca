// Só para a pessoa dona: quem pediu para ser adm de informações, com o
// histórico, e quem já é.

import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Confirmar } from '../../componentes/Confirmar'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import type { PessoaDasCorrecoes } from '../../conta/correcoes'
import { usePessoasDasCorrecoes } from '../../conta/useCorrecoes'
import { formatarData } from '../../dominio/datas'
import { contar } from '../../dominio/numeros'
import { hojeLocal } from '../../dominio/registro'
import { Avatar } from '../comunidade/Avatar'
import { useFazer } from './useFazer'

export function Adms() {
  const consulta = usePessoasDasCorrecoes()
  const { data, isError } = consulta
  const { fazer, ocupado } = useFazer()
  const [retirando, setRetirando] = useState<PessoaDasCorrecoes>()
  if (isError) return <NaoCarregou oQue="os adms" consultas={[consulta]} />
  if (!data) return <EscolhendoODisco texto="Carregando…" className="py-8" />
  const pedidos = data.filter((p) => p.pedido)
  const adms = data.filter((p) => !p.pedido)

  return (
    <>
      <section aria-labelledby="adms-pedidos">
        <h2 id="adms-pedidos" className="tipo-headline">
          Pedidos
        </h2>
        {pedidos.length === 0 && (
          <p className="mt-3 text-tinta-suave">Nenhum pedido à espera.</p>
        )}
        <ul className="mt-2">
          {pedidos.map((p) => (
            <Linha key={p.perfil.id} pessoa={p} desde="Pediu em">
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Aceitar @${p.perfil.arroba} como adm`}
                onClick={() =>
                  void fazer(
                    (s) => s.decidirPedido(p.pedido!, true),
                    `@${p.perfil.arroba} agora é adm de informações.`,
                  )
                }
                className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
              >
                Aceitar
              </button>
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Recusar o pedido de @${p.perfil.arroba}`}
                onClick={() =>
                  void fazer(
                    (s) => s.decidirPedido(p.pedido!, false),
                    'Pedido recusado.',
                  )
                }
                className={BOTAO_FANTASMA}
              >
                Recusar
              </button>
            </Linha>
          ))}
        </ul>
      </section>
      <section aria-labelledby="adms-atuais" className="mt-10">
        <h2 id="adms-atuais" className="tipo-headline">
          Adms de informações
        </h2>
        {adms.length === 0 && (
          <p className="mt-3 text-tinta-suave">
            Ninguém ainda. Por enquanto, só você responde à fila.
          </p>
        )}
        <ul className="mt-2">
          {adms.map((p) => (
            <Linha key={p.perfil.id} pessoa={p} desde="Adm desde">
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Retirar o papel de @${p.perfil.arroba}`}
                onClick={() => setRetirando(p)}
                className={BOTAO_FANTASMA}
              >
                Retirar o papel
              </button>
            </Linha>
          ))}
        </ul>
      </section>
      {retirando && (
        <Confirmar
          titulo={`Retirar o papel de @${retirando.perfil.arroba}?`}
          confirmar="Retirar"
          cancelar="Cancelar"
          aoConfirmar={() =>
            fazer(
              (s) => s.retirarAdm(retirando.perfil.id),
              `@${retirando.perfil.arroba} não é mais adm de informações.`,
            )
          }
          aoFechar={() => setRetirando(undefined)}
        >
          A pessoa deixa de ver a fila. As correções que ela já aceitou
          continuam valendo.
        </Confirmar>
      )}
    </>
  )
}

function Linha({
  pessoa,
  desde,
  children,
}: {
  pessoa: PessoaDasCorrecoes
  desde: string
  children: ReactNode
}) {
  const { perfil, aceitas, recusadas, desfeitas } = pessoa
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-linha py-4 not-first:border-t">
      <Avatar perfil={perfil} />
      <div className="min-w-0 flex-[1_1_14rem]">
        <Link
          to={`/pessoa/${perfil.arroba}`}
          className="font-semibold hover:underline"
        >
          @{perfil.arroba}
        </Link>
        <p className="text-sm text-tinta-suave">
          {contar(aceitas, 'aceita', 'aceitas')},{' '}
          {contar(recusadas, 'recusada', 'recusadas')},{' '}
          {contar(desfeitas, 'desfeita', 'desfeitas')}
          {' · '}
          {desde} {formatarData(hojeLocal(new Date(pessoa.desde)))}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </li>
  )
}
