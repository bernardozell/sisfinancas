import { createContext, useContext } from 'react'

export type Ciclo = {
  /** Dia (1 a 28) em que o mês financeiro começa. */
  inicio: number
  definirInicio: (dia: number) => Promise<void>
}

export const ContextoCiclo = createContext<Ciclo | null>(null)

/** Dia de início do mês financeiro. Só use dentro das telas (depois do login). */
export function useCiclo(): Ciclo {
  const ciclo = useContext(ContextoCiclo)
  if (!ciclo) throw new Error('useCiclo fora do CicloProvider')
  return ciclo
}
