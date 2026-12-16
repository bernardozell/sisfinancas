import { createContext, useContext } from 'react'
import type { Calendario, Exercicio } from './formatacao'

export type Ciclo = {
  /** Fechamento padrão e datas próprias dos exercícios (o mês financeiro não é o do calendário). */
  cal: Calendario
  definirFechamento: (dia: number) => Promise<void>
  /** Grava as datas exatas de início e de fim do exercício `mes` ('AAAA-MM' em que ele termina). */
  salvarExercicio: (mes: string, datas: Required<Exercicio>) => Promise<void>
  /** Volta o exercício ao padrão (começa no dia seguinte ao anterior, termina no fechamento padrão). */
  limparExercicio: (mes: string) => Promise<void>
}

export const ContextoCiclo = createContext<Ciclo | null>(null)

/** Calendário financeiro. Só use dentro das telas (depois do login). */
export function useCiclo(): Ciclo {
  const ciclo = useContext(ContextoCiclo)
  if (!ciclo) throw new Error('useCiclo fora do CicloProvider')
  return ciclo
}
