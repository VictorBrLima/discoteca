import { createBrowserRouter } from 'react-router'
import { economiza } from './componentes/useAdiantarDiscos'
import { Layout, type ManejoDaRota } from './componentes/Layout'
import { SoComConta } from './telas/conta/SoComConta'
import { Inicio } from './telas/Inicio'
import { Chegando, NaoAbriu } from './telas/NaoAbriu'
import { NaoEncontrada } from './telas/NaoEncontrada'

const abrirArtista = () => import('./telas/artista/Artista')
const abrirAlbum = () => import('./telas/album/Album')

/**
 * As duas telas a que quase todo toque leva, baixadas com o app já na tela,
 * para abrirem na hora (decisão 0055). Se falhar, a rota pede de novo.
 */
export function adiantarTelas(): void {
  if (economiza()) return
  for (const abrir of [abrirArtista, abrirAlbum]) abrir().catch(() => undefined)
}

// Rotas sem # (decisão 0061): as telas conhecidas têm um arquivo com prévia
// (scripts/previa), e o 404.html leva as outras ao app.
// A lista completa de rotas da Fase 1 está em docs/fase-1.md.
// Cada tela chega quando é aberta (decisão 0071); só o Início de quem tem conta
// vem no arquivo do app. Com o app já visitado, o service worker as guardou.
// O roteador lê a URL ao ser criado, por isso é criado fora do React
// (em main.tsx) e de novo em cada teste.
export function criarRoteador(base = '/') {
  return createBrowserRouter(
    [
      {
        Component: Layout,
        ErrorBoundary: NaoAbriu,
        // Só na chegada, enquanto a tela pedida não vem.
        HydrateFallback: Chegando,
        children: [
          {
            // Dentro do Layout: numa falha, o menu continua à mão.
            ErrorBoundary: NaoAbriu,
            children: [
              { index: true, Component: Inicio },
              {
                path: 'artista/:mbid/:aba?',
                lazy: async () => ({
                  Component: (await abrirArtista()).Artista,
                }),
                // O cabeçalho em faixa ocupa a largura toda; trocar de aba não é
                // trocar de tela (o foco fica na aba).
                handle: {
                  larguraTotal: true,
                  tela: ({ mbid }) => `artista/${mbid}`,
                } satisfies ManejoDaRota,
              },
              {
                path: 'album/:id',
                lazy: async () => ({ Component: (await abrirAlbum()).Album }),
                handle: { larguraTotal: true } satisfies ManejoDaRota,
              },
              {
                path: 'album/:id/estudo',
                lazy: async () => ({
                  Component: (await import('./telas/album/Estudo')).Estudo,
                }),
              },
              {
                path: 'explorar',
                lazy: async () => ({
                  Component: (await import('./telas/explorar/Buscar')).Buscar,
                }),
              },
              {
                // O que se escreveu está em `q` (decisão 0103).
                path: 'buscar',
                lazy: async () => ({
                  Component: (await import('./telas/busca/Resultados'))
                    .Resultados,
                }),
              },
              {
                path: 'genero/:id',
                lazy: async () => ({
                  Component: (await import('./telas/explorar/Paginas'))
                    .PaginaDoGenero,
                }),
              },
              {
                path: 'decada/:ano',
                lazy: async () => ({
                  Component: (await import('./telas/explorar/Paginas'))
                    .PaginaDaDecada,
                }),
              },
              {
                path: 'trilhas',
                lazy: async () => ({
                  Component: (await import('./telas/trilhas/Trilhas')).Trilhas,
                }),
              },
              {
                path: 'trilhas/:id',
                lazy: async () => ({
                  Component: (await import('./telas/trilhas/Trilha')).Trilha,
                }),
                handle: { larguraTotal: true } satisfies ManejoDaRota,
              },
              {
                path: 'novidades',
                lazy: async () => ({
                  Component: (await import('./telas/novidades/Novidades'))
                    .Novidades,
                }),
              },
              {
                path: 'regras',
                lazy: async () => ({
                  Component: (await import('./telas/sobre/Regras')).Regras,
                }),
              },
              {
                path: 'privacidade',
                lazy: async () => ({
                  Component: (await import('./telas/sobre/Privacidade'))
                    .Privacidade,
                }),
              },
              {
                path: 'fontes',
                lazy: async () => ({
                  Component: (await import('./telas/sobre/Fontes')).Fontes,
                }),
              },
              {
                // O link de uma jornada própria, com o código em `ver` (0107).
                path: 'jornada',
                lazy: async () => ({
                  Component: (await import('./telas/jornadas/JornadaDoLink'))
                    .JornadaDoLink,
                }),
                handle: { larguraTotal: true } satisfies ManejoDaRota,
              },
              {
                // O que é da pessoa e a Comunidade; o resto abre para todos.
                Component: SoComConta,
                children: [
                  {
                    path: 'ouvindo/:id',
                    lazy: async () => ({
                      Component: (await import('./telas/ouvindo/Ouvindo'))
                        .Ouvindo,
                    }),
                    handle: { telaFixa: true } satisfies ManejoDaRota,
                  },
                  {
                    path: 'diario',
                    lazy: async () => ({
                      Component: (await import('./telas/diario/Diario')).Diario,
                    }),
                  },
                  {
                    // As quatro abas da Biblioteca (decisões 0093 e 0098):
                    // trocar de aba não a monta de novo.
                    lazy: async () => ({
                      Component: (
                        await import('./telas/biblioteca/DaBiblioteca')
                      ).DaBiblioteca,
                    }),
                    children: [
                      'biblioteca',
                      'biblioteca/trilhas',
                      'minhas-musicas',
                      'listas',
                    ].map((path) => ({
                      path,
                      // Quem desenha a aba é a tela; sem isto, o roteador avisa no console.
                      element: null,
                      handle: {
                        tela: () => 'biblioteca',
                      } satisfies ManejoDaRota,
                    })),
                  },
                  {
                    path: 'biblioteca/trilhas/todas',
                    lazy: async () => ({
                      Component: (
                        await import('./telas/biblioteca/SuasTrilhas')
                      ).SuasTrilhas,
                    }),
                  },
                  {
                    path: 'listas/:id',
                    lazy: async () => ({
                      Component: (await import('./telas/musicas/Lista')).Lista,
                    }),
                  },
                  {
                    path: 'jornadas/nova',
                    lazy: async () => ({
                      Component: (
                        await import('./telas/jornadas/EditarJornada')
                      ).NovaJornada,
                    }),
                  },
                  {
                    path: 'jornadas/:id',
                    lazy: async () => ({
                      Component: (await import('./telas/jornadas/Jornada'))
                        .JornadaPropria,
                    }),
                    handle: { larguraTotal: true } satisfies ManejoDaRota,
                  },
                  {
                    path: 'jornadas/:id/editar',
                    lazy: async () => ({
                      Component: (
                        await import('./telas/jornadas/EditarJornada')
                      ).EditarJornada,
                    }),
                  },
                  {
                    path: 'perfil',
                    lazy: async () => ({
                      Component: (await import('./telas/perfil/Perfil')).Perfil,
                    }),
                  },
                  {
                    path: 'numeros',
                    lazy: async () => ({
                      Component: (await import('./telas/numeros/Numeros'))
                        .Numeros,
                    }),
                  },
                  {
                    path: 'retrospectiva/:ano',
                    lazy: async () => ({
                      Component: (await import('./telas/numeros/Retrospectiva'))
                        .Retrospectiva,
                    }),
                  },
                  {
                    path: 'comunidade',
                    lazy: async () => ({
                      Component: (await import('./telas/comunidade/Comunidade'))
                        .Comunidade,
                    }),
                  },
                  {
                    path: 'comunidade/:id',
                    lazy: async () => ({
                      Component: (await import('./telas/comunidade/Publicada'))
                        .Publicada,
                    }),
                  },
                  {
                    path: 'pessoa/:arroba',
                    lazy: async () => ({
                      Component: (await import('./telas/comunidade/Pessoa'))
                        .Pessoa,
                    }),
                  },
                  {
                    path: 'correcoes/:aba?',
                    lazy: async () => ({
                      Component: (await import('./telas/correcoes/Correcoes'))
                        .Correcoes,
                    }),
                    handle: { tela: () => 'correcoes' } satisfies ManejoDaRota,
                  },
                  {
                    path: 'completar/:mbid/:parte?',
                    lazy: async () => ({
                      Component: (
                        await import('./telas/completar/CompletarArtista')
                      ).CompletarArtista,
                    }),
                  },
                  {
                    path: 'configuracoes/:aba?',
                    lazy: async () => ({
                      Component: (await import('./telas/Configuracoes'))
                        .Configuracoes,
                    }),
                    handle: {
                      tela: () => 'configuracoes',
                    } satisfies ManejoDaRota,
                  },
                  {
                    path: 'importar',
                    lazy: async () => ({
                      Component: (await import('./telas/importar/Importar'))
                        .Importar,
                    }),
                  },
                  {
                    path: 'boas-vindas',
                    lazy: async () => ({
                      Component: (await import('./telas/conta/BoasVindas'))
                        .BoasVindas,
                    }),
                  },
                ],
              },
              { path: '*', Component: NaoEncontrada },
            ],
          },
        ],
      },
    ],
    { basename: base },
  )
}
