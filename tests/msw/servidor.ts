import { setupServer } from 'msw/node'

// Servidor do MSW para os testes. Começa sem respostas: cada teste registra
// as suas com servidor.use(), a partir das fixtures de tests/fixtures.
export const servidor = setupServer()
