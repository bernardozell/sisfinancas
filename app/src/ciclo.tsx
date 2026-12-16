import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { useEffect, useState, type ReactNode } from 'react'
import { db } from './firebase'
import { DIA_INICIO_PADRAO, limitarDia } from './formatacao'
import { useUid } from './useAuth'
import { ContextoCiclo } from './useCiclo'

/** Lê o dia de início do mês financeiro (em `usuarios/{uid}`) e só mostra o app depois de saber qual é. */
export function CicloProvider({ children }: { children: ReactNode }) {
  const uid = useUid()
  const [inicio, setInicio] = useState<number | null>(null)

  useEffect(() => {
    const ref = doc(db, 'usuarios', uid)
    return onSnapshot(
      ref,
      (d) => setInicio(d.data()?.diaInicioMes == null ? DIA_INICIO_PADRAO : limitarDia(d.data()?.diaInicioMes)),
      () => setInicio(DIA_INICIO_PADRAO), // sem permissão ou sem sinal: usa o padrão, as regras seguem protegendo os dados
    )
  }, [uid])

  if (inicio === null) return <div className="tela-centro" aria-busy="true" />
  const definirInicio = (dia: number) => setDoc(doc(db, 'usuarios', uid), { diaInicioMes: limitarDia(dia) }, { merge: true })
  return <ContextoCiclo.Provider value={{ inicio, definirInicio }}>{children}</ContextoCiclo.Provider>
}
