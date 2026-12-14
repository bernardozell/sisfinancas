import type { User } from 'firebase/auth'
import { createContext, useContext } from 'react'

export type Estado =
  | { status: 'carregando' }
  | { status: 'deslogado' }
  | { status: 'nao-autorizado'; user: User }
  | { status: 'autorizado'; user: User }

type AuthContexto = Estado & {
  entrar: () => Promise<void>
  sair: () => Promise<void>
}

export const Contexto = createContext<AuthContexto | null>(null)

export function useAuth() {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return contexto
}

/** uid do usuário logado. Só use em telas que exigem login autorizado. */
export function useUid() {
  const auth = useAuth()
  if (auth.status !== 'autorizado') throw new Error('useUid exige login autorizado')
  return auth.user.uid
}
