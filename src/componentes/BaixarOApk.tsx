import { useAmbiente } from '../contextoAmbiente'
import { enderecoDoApk } from '../pwa/instalar'
import { BOTAO_SECUNDARIO } from './estilos'
import { IconeBaixar } from './icones'

/** O .apk, para o Android sem o botão de instalar (decisão 0101). */
export function BaixarOApk() {
  const ambiente = useAmbiente()
  return (
    <a href={enderecoDoApk(ambiente)} download className={BOTAO_SECUNDARIO}>
      <IconeBaixar />
      Baixar o app (.apk)
    </a>
  )
}

/** O que o Android pergunta a quem instala fora da loja. */
export const AO_ABRIR_O_APK =
  'Abra o arquivo baixado. Se o Android pedir, permita instalar apps deste navegador.'
