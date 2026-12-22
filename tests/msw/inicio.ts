import { http, HttpResponse } from 'msw/http'

// As fontes do Início em duas colunas (F1-16) sem nada a mostrar, para os
// testes de outras telas que passam pelo Início com dados no banco.
export const inicioSemNovidades = [
  http.get('https://api.listenbrainz.org/1/stats/sitewide/release-groups', () =>
    HttpResponse.json({ payload: { release_groups: [] } }),
  ),
  http.get('https://api.listenbrainz.org/1/stats/sitewide/artists', () =>
    HttpResponse.json({ payload: { artists: [] } }),
  ),
  http.get('https://labs.api.listenbrainz.org/similar-artists/json', () =>
    HttpResponse.json([]),
  ),
  http.get('https://musicbrainz.org/ws/2/release-group', () =>
    HttpResponse.json({ count: 0, 'release-groups': [] }),
  ),
]
