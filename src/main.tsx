import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { ambienteDoModo } from './ambiente.ts'
import {
  configuracaoDoAmbiente,
  criarServicoDeConta,
  temSessaoGuardada,
} from './conta/supabase.ts'
import {
  acompanharEnderecoAntigo,
  trocarEnderecoAntigo,
} from './enderecoAntigo.ts'
import { soltarBancosEmSegundoPlano } from './dados/vigiaDoBanco.ts'
import { registrarApp } from './pwa/registrar.ts'
import { adiantarTelas, criarRoteador } from './rotas.tsx'
import { configuracaoDoSpotify, recolherRetorno } from './spotify/sessao.ts'
import { cabeAbertura, comoApp } from './telas/abertura/estado.ts'
import { adiantarAbertura } from './telas/abertura/porDemanda.ts'
import { adiantarApresentacao } from './telas/apresentacao/porDemanda.ts'
import { acompanharTema, prenderNoEscuro } from './tema.ts'

acompanharTema()

const ambiente = ambienteDoModo(import.meta.env.MODE)
// Antes de tudo: um link de antes da decisão 0061 vira o de agora.
trocarEnderecoAntigo(ambiente)
// Antes da conta: a volta do Spotify também chega com ?code= (Fase 10).
const spotify = configuracaoDoSpotify(ambiente)
recolherRetorno(spotify, ambiente)
// Antes do roteador: a conta limpa o erro que o login devolve no endereço.
// A conta é obrigatória onde há servidor configurado (Fase 8, decisão 0037).
const configuracao = configuracaoDoAmbiente()
const conta = configuracao && criarServicoDeConta(ambiente, configuracao)
if (
  conta &&
  location.pathname === ambiente.base &&
  !temSessaoGuardada(ambiente)
) {
  if (cabeAbertura(ambiente, { pathname: '/', search: location.search })) {
    // A abertura é escura desde o primeiro quadro; o Layout solta o tema.
    prenderNoEscuro()
    adiantarAbertura()
  } else if (!comoApp(ambiente)) adiantarApresentacao()
}
const roteador = criarRoteador(ambiente.base)
acompanharEnderecoAntigo((rota) => roteador.navigate(rota, { replace: true }))
registrarApp()
soltarBancosEmSegundoPlano()

function desenhar() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App
        ambiente={ambiente}
        roteador={roteador}
        conta={conta}
        spotify={spotify}
      />
    </StrictMode>,
  )
}

// Espera a fonte dos títulos para o título de cartaz não aparecer primeiro em
// Arial e trocar na frente do usuário. A fonte é local e chega rápido; o limite
// de 800ms garante que o app abre mesmo se ela falhar.
const fonteDosTitulos = document.fonts
  .load('800 1em "Big Shoulders Display"')
  .catch(() => undefined)
const limite = new Promise((resolver) => setTimeout(resolver, 800))
void Promise.race([fonteDosTitulos, limite]).then(desenhar)
// Depois da primeira tela e do que ela baixa, para não disputar a rede.
window.addEventListener('load', () => setTimeout(adiantarTelas, 1500))
