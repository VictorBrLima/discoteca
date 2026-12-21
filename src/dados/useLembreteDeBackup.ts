import { useLiveQuery } from 'dexie-react-hooks'
import { lembrarDoBackup } from './backup'
import { useBanco } from './contextoBanco'

/** Ao vivo: some ao exportar ou adiar; undefined enquanto o banco lê. */
export function useLembreteDeBackup(): boolean | undefined {
  const banco = useBanco()
  return useLiveQuery(() => lembrarDoBackup(banco), [banco])
}
