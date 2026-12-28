import { useState } from 'react'
import { useConectado } from '../pwa/conexao'
import { Iniciais } from './Iniciais'

/**
 * A foto de quem usa a Discoteca, redonda; sem ela, ou quando não carrega
 * (sem internet), a primeira letra do nome. Decorativa: o nome vem ao lado, ou
 * no rótulo do botão.
 */
export function FotoDaPessoa({
  nome,
  foto,
  className = 'size-10',
}: {
  nome: string
  foto?: string
  className?: string
}) {
  // O que falhou, não um sim ou não: outra foto, ou a volta da conexão, merece
  // nova tentativa.
  const tentativa = `${useConectado()} ${foto}`
  const [falhou, setFalhou] = useState<string>()
  if (!foto || falhou === tentativa)
    return (
      <Iniciais
        texto={nome}
        redondo
        umaLetra
        className={`flex-none ${className}`}
      />
    )
  return (
    <img
      src={foto}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFalhou(tentativa)}
      className={`flex-none rounded-full bg-superficie object-cover ${className}`}
    />
  )
}
