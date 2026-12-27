import { createBrowserRouter } from 'react-router'
import { Layout, type ManejoDaRota } from './componentes/Layout'
import { Album } from './telas/album/Album'
import { Estudo } from './telas/album/Estudo'
import { Artista } from './telas/artista/Artista'
import { Diario } from './telas/diario/Diario'
import { Biblioteca } from './telas/biblioteca/Biblioteca'
import { Configuracoes } from './telas/Configuracoes'
import { Importar } from './telas/importar/Importar'
import { Comunidade } from './telas/comunidade/Comunidade'
import { Pessoa } from './telas/comunidade/Pessoa'
import { Publicada } from './telas/comunidade/Publicada'
import { BoasVindas } from './telas/conta/BoasVindas'
import { SoComConta } from './telas/conta/SoComConta'
import { Correcoes } from './telas/correcoes/Correcoes'
import { Fontes } from './telas/sobre/Fontes'
import { Privacidade } from './telas/sobre/Privacidade'
import { Regras } from './telas/sobre/Regras'
import { Explorar } from './telas/explorar/Explorar'
import { PaginaDaDecada, PaginaDoGenero } from './telas/explorar/Paginas'
import { Inicio } from './telas/Inicio'
import { Lista } from './telas/musicas/Lista'
import { MinhasMusicas } from './telas/musicas/MinhasMusicas'
import { Ouvindo } from './telas/ouvindo/Ouvindo'
import { Perfil } from './telas/perfil/Perfil'
import { Numeros } from './telas/numeros/Numeros'
import { Retrospectiva } from './telas/numeros/Retrospectiva'
import { NaoEncontrada } from './telas/NaoEncontrada'
import { Novidades } from './telas/novidades/Novidades'
import { Trilha } from './telas/trilhas/Trilha'
import { Trilhas } from './telas/trilhas/Trilhas'

// Rotas sem # (decisão 0061): as telas conhecidas têm um arquivo com prévia
// (scripts/previa), e o 404.html leva as outras ao app.
// A lista completa de rotas da Fase 1 está em docs/fase-1.md.
// O roteador lê a URL ao ser criado, por isso é criado fora do React
// (em main.tsx) e de novo em cada teste.
export function criarRoteador(base = '/') {
  return createBrowserRouter(
    [
      {
        Component: Layout,
        children: [
          { index: true, Component: Inicio },
          {
            path: 'artista/:mbid/:aba?',
            Component: Artista,
            // O cabeçalho em faixa ocupa a largura toda; trocar de aba não é
            // trocar de tela (o foco fica na aba).
            handle: {
              larguraTotal: true,
              tela: ({ mbid }) => `artista/${mbid}`,
            } satisfies ManejoDaRota,
          },
          {
            path: 'album/:id',
            Component: Album,
            handle: { larguraTotal: true } satisfies ManejoDaRota,
          },
          { path: 'album/:id/estudo', Component: Estudo },
          { path: 'explorar', Component: Explorar },
          { path: 'genero/:id', Component: PaginaDoGenero },
          { path: 'decada/:ano', Component: PaginaDaDecada },
          { path: 'trilhas', Component: Trilhas },
          {
            path: 'trilhas/:id',
            Component: Trilha,
            handle: { larguraTotal: true } satisfies ManejoDaRota,
          },
          { path: 'novidades', Component: Novidades },
          { path: 'regras', Component: Regras },
          { path: 'privacidade', Component: Privacidade },
          { path: 'fontes', Component: Fontes },
          {
            // O que é da pessoa e a Comunidade; o resto abre para todos.
            Component: SoComConta,
            children: [
              {
                path: 'ouvindo/:id',
                Component: Ouvindo,
                handle: { telaFixa: true } satisfies ManejoDaRota,
              },
              { path: 'diario', Component: Diario },
              { path: 'biblioteca', Component: Biblioteca },
              {
                // Uma tela com duas abas: trocar de aba não a monta de novo.
                Component: MinhasMusicas,
                children: ['minhas-musicas', 'listas'].map((path) => ({
                  path,
                  // Quem desenha a aba é a tela; sem isto, o roteador avisa no console.
                  element: null,
                  handle: {
                    tela: () => 'minhas-musicas',
                  } satisfies ManejoDaRota,
                })),
              },
              { path: 'listas/:id', Component: Lista },
              { path: 'perfil', Component: Perfil },
              { path: 'numeros', Component: Numeros },
              { path: 'retrospectiva/:ano', Component: Retrospectiva },
              { path: 'comunidade', Component: Comunidade },
              { path: 'comunidade/:id', Component: Publicada },
              { path: 'pessoa/:arroba', Component: Pessoa },
              {
                path: 'correcoes/:aba?',
                Component: Correcoes,
                handle: { tela: () => 'correcoes' } satisfies ManejoDaRota,
              },
              { path: 'configuracoes', Component: Configuracoes },
              { path: 'importar', Component: Importar },
              { path: 'boas-vindas', Component: BoasVindas },
            ],
          },
          { path: '*', Component: NaoEncontrada },
        ],
      },
    ],
    { basename: base },
  )
}
