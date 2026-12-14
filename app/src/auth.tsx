import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useEffect, useState, type ReactNode } from 'react'
import { auth, db } from './firebase'
import { Contexto, type Estado } from './useAuth'

// A lista de e-mails autorizados vive só nas regras do Firestore.
// Se a leitura do próprio perfil for negada, o e-mail não está na lista.
async function verificarAcesso(user: User): Promise<boolean> {
  const ref = doc(db, 'usuarios', user.uid)
  try {
    const perfil = await getDoc(ref)
    if (!perfil.exists()) {
      await setDoc(ref, { nome: user.displayName ?? '', email: user.email, criadoEm: serverTimestamp() })
    }
    return true
  } catch (erro) {
    // Outros erros (ex.: sem sinal) não bloqueiam a interface; as regras seguem protegendo os dados.
    return (erro as { code?: string }).code !== 'permission-denied'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ status: 'carregando' })

  useEffect(
    () =>
      onAuthStateChanged(auth, async (user) => {
        if (!user) return setEstado({ status: 'deslogado' })
        setEstado({ status: 'carregando' })
        const autorizado = await verificarAcesso(user)
        setEstado({ status: autorizado ? 'autorizado' : 'nao-autorizado', user })
      }),
    [],
  )

  const entrar = async () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    // Popup no desenvolvimento (localhost); redirecionamento em produção, mais confiável no PWA instalado.
    await (import.meta.env.DEV ? signInWithPopup(auth, provider) : signInWithRedirect(auth, provider))
  }

  const sair = () => signOut(auth)

  return <Contexto.Provider value={{ ...estado, entrar, sair }}>{children}</Contexto.Provider>
}
