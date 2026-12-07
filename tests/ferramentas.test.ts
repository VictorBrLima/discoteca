// Teste de exemplo das ferramentas de teste: confirma que o IndexedDB falso
// e o MSW estão ligados, para que os testes das próximas entregas possam
// contar com eles.
import Dexie, { type EntityTable } from 'dexie'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import exemplo from './fixtures/exemplo.json'
import { servidor } from './msw/servidor'

interface Disco {
  id: string
  titulo: string
}

describe('ferramentas de teste', () => {
  it('o Dexie grava e lê no IndexedDB falso', async () => {
    const banco = new Dexie('teste-ferramentas') as Dexie & {
      discos: EntityTable<Disco, 'id'>
    }
    banco.version(1).stores({ discos: 'id' })

    await banco.discos.put({ id: exemplo.id, titulo: exemplo.title })

    expect(await banco.discos.get(exemplo.id)).toEqual({
      id: exemplo.id,
      titulo: 'OK Computer',
    })
    await banco.delete()
  })

  it('o MSW responde com a fixture gravada', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        HttpResponse.json(exemplo),
      ),
    )

    const resposta = await fetch(
      `https://musicbrainz.org/ws/2/release-group/${exemplo.id}`,
    )

    expect(await resposta.json()).toEqual(exemplo)
  })

  it('um pedido sem resposta gravada falha, para nenhum teste ir à rede', async () => {
    await expect(fetch('https://musicbrainz.org/ws/2/artist')).rejects.toThrow()
  })
})
