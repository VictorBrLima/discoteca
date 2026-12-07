import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { ambienteDoModo } from './ambiente.ts'
import { criarRoteador } from './rotas.tsx'

const ambiente = ambienteDoModo(import.meta.env.MODE)
const roteador = criarRoteador()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App ambiente={ambiente} roteador={roteador} />
  </StrictMode>,
)
