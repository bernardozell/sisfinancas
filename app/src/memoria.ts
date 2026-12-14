// Último resultado de cada consulta ao Firestore, guardado na memória enquanto o app está aberto.
// Sem isso, cada tela nasce "carregando" e mostra o esqueleto por um instante ao trocar de aba,
// mesmo com os dados já no cache: a tela parece pular. Com isso, ela já abre com o último valor
// conhecido e a escuta do Firestore atualiza em seguida.
import { useCallback, useState } from 'react'

const ultimos = new Map<string, unknown>()

const lembrado = <T>(chave: string, inicial: T) => (ultimos.has(chave) ? (ultimos.get(chave) as T) : inicial)

/**
 * Como useState, mas começa com o último valor guardado para `chave` (ou `inicial`, na primeira vez).
 * A chave deve identificar a consulta (uid e filtros); ao mudar, o valor passa a ser o da nova chave.
 */
export function useLembrado<T>(chave: string, inicial: T) {
  const [estado, setEstado] = useState(() => ({ chave, valor: lembrado(chave, inicial) }))
  const valor = estado.chave === chave ? estado.valor : lembrado(chave, inicial)
  const definir = useCallback(
    (novo: T) => {
      ultimos.set(chave, novo)
      setEstado({ chave, valor: novo })
    },
    [chave],
  )
  return [valor, definir] as const
}

/** Valor guardado para a chave, sem assinar nada (para começar um cálculo a partir dele). */
export function valorLembrado<T>(chave: string): T | undefined {
  return ultimos.get(chave) as T | undefined
}
