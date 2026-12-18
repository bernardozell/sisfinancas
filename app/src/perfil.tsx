import { collection, onSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { db } from './firebase'
import type { Perfil } from './financas'
import { useAuth, useUid } from './useAuth'

type Ctx = { perfil: Perfil; definir: (p: Perfil) => void }
const Contexto = createContext<Ctx | null>(null)
const CHAVE = 'sisfinancas.perfil'

/**
 * Pessoa em foco (a sua conta ou a da mãe): cada uma tem um espaço próprio no banco
 * (`usuarios/{uid}/perfis/{perfil}/...`) e o app mostra só o dela. Fica lembrado neste aparelho.
 * No perfil da mãe o app inteiro fica em marrom (`:root[data-perfil='mae']` em index.css).
 */
export function PerfilProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil>(() => (localStorage.getItem(CHAVE) === 'mae' ? 'mae' : 'eu'))
  const definir = (p: Perfil) => {
    localStorage.setItem(CHAVE, p)
    setPerfil(p)
  }
  useEffect(() => {
    document.documentElement.dataset.perfil = perfil
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', perfil === 'mae' ? '#4a2c1a' : '#3a1c71')
  }, [perfil])
  return <Contexto.Provider value={{ perfil, definir }}>{children}</Contexto.Provider>
}

export function usePerfil() {
  const c = useContext(Contexto)
  if (!c) throw new Error('usePerfil precisa estar dentro de <PerfilProvider>')
  return c
}

/** Caminho do espaço da pessoa em foco, abaixo de `usuarios/`: `{uid}/perfis/{perfil}`. Só depois do login. */
export function useEspaco() {
  const uid = useUid()
  const { perfil } = usePerfil()
  return `${uid}/perfis/${perfil}`
}

/** Nome de cada pessoa: o seu vem do Google; o da mãe, de `usuarios/{uid}/perfis/mae.nome` (padrão "Mãe"). */
export function useNomesPerfis(): Record<Perfil, string> {
  const auth = useAuth()
  const uid = useUid()
  const [nomes, setNomes] = useState<Partial<Record<Perfil, string>>>({})
  useEffect(
    () =>
      onSnapshot(
        collection(db, 'usuarios', uid, 'perfis'),
        (snap) => setNomes(Object.fromEntries(snap.docs.filter((d) => typeof d.data().nome === 'string').map((d) => [d.id, d.data().nome]))),
        () => setNomes({}),
      ),
    [uid],
  )
  const doGoogle = auth.status === 'autorizado' ? auth.user.displayName?.split(' ')[0] : undefined
  return { eu: nomes.eu ?? doGoogle ?? 'Eu', mae: nomes.mae ?? 'Mãe' }
}
