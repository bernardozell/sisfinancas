import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from './firebase'
import { ehData, FECHAMENTO_PADRAO, limitarDia, type Exercicio } from './formatacao'
import { useUid } from './useAuth'
import { ContextoCiclo } from './useCiclo'

/** Lê o fechamento padrão (`usuarios/{uid}.diaFechamento`) e os exercícios com datas próprias (`usuarios/{uid}/exercicios/{AAAA-MM}`). */
export function CicloProvider({ children }: { children: ReactNode }) {
  const uid = useUid()
  const [fechamento, setFechamento] = useState<number | null>(null)
  const [exercicios, setExercicios] = useState<Record<string, Exercicio> | null>(null)

  useEffect(() => {
    // Sem permissão ou sem sinal: usa o padrão (as regras seguem protegendo os dados).
    const a = onSnapshot(
      doc(db, 'usuarios', uid),
      (d) => setFechamento(d.data()?.diaFechamento == null ? FECHAMENTO_PADRAO : limitarDia(d.data()?.diaFechamento)),
      () => setFechamento(FECHAMENTO_PADRAO),
    )
    const b = onSnapshot(
      collection(db, 'usuarios', uid, 'exercicios'),
      (snap) =>
        setExercicios(
          Object.fromEntries(
            snap.docs.map((d) => [d.id, { inicio: ehData(d.data().inicio) ? d.data().inicio : undefined, fim: ehData(d.data().fim) ? d.data().fim : undefined }]),
          ),
        ),
      () => setExercicios({}),
    )
    return () => {
      a()
      b()
    }
  }, [uid])

  const valor = useMemo(
    () =>
      fechamento === null || exercicios === null
        ? null
        : {
            cal: { fechamento, exercicios },
            definirFechamento: (dia: number) => setDoc(doc(db, 'usuarios', uid), { diaFechamento: limitarDia(dia) }, { merge: true }),
            salvarExercicio: (mes: string, datas: Required<Exercicio>) => setDoc(doc(db, 'usuarios', uid, 'exercicios', mes), datas),
            limparExercicio: (mes: string) => deleteDoc(doc(db, 'usuarios', uid, 'exercicios', mes)),
          },
    [uid, fechamento, exercicios],
  )

  if (!valor) return <div className="tela-centro" aria-busy="true" />
  return <ContextoCiclo.Provider value={valor}>{children}</ContextoCiclo.Provider>
}
