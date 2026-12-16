import { createHashRouter } from 'react-router'
import { Layout } from './componentes/Layout'
import { Album } from './telas/Album'
import { Artista } from './telas/Artista'
import { Inicio } from './telas/Inicio'
import { NaoEncontrada } from './telas/NaoEncontrada'

// Rotas com # (decisão 0002): o GitHub Pages não serve rotas de página única.
// A lista completa de rotas da Fase 1 está em docs/fase-1.md.
// O roteador lê a URL ao ser criado, por isso é criado fora do React
// (em main.tsx) e de novo em cada teste.
export function criarRoteador() {
  return createHashRouter([
    {
      Component: Layout,
      children: [
        { index: true, Component: Inicio },
        { path: 'artista/:mbid', Component: Artista },
        { path: 'album/:id', Component: Album },
        { path: '*', Component: NaoEncontrada },
      ],
    },
  ])
}
