import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { FiltroPerfil } from './financas'

type Ctx = { perfil: FiltroPerfil; definir: (p: FiltroPerfil) => void }
const Contexto = createContext<Ctx | null>(null)
const CHAVE = 'sisfinancas.perfil'

/** Perfil em foco (Minhas, Mãe ou Todas): vale para todas as telas e fica lembrado neste aparelho. */
export function PerfilProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<FiltroPerfil>(() => {
    const salvo = localStorage.getItem(CHAVE)
    return salvo === 'mae' ? 'mae' : 'eu' // 'todos' (versão antiga) cai em 'eu'
  })
  const definir = (p: FiltroPerfil) => {
    localStorage.setItem(CHAVE, p)
    setPerfil(p)
  }
  // Tema marrom no perfil Mãe (index.css) e a barra do navegador/iPhone na mesma cor.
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
