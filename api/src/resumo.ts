import type { Lancamento } from './dominio.ts'
import type { Categoria, Fixa } from './repositorio.ts'

export type ResumoMes = {
  fixasPrevistas: number
  fixasPagas: number
  variaveis: number
  naoClassificado: number
  entradas: number
  porCategoria: { categoria: string; total: number }[]
  fixas: { nome: string; previsto: number; pago: number }[]
}

/** Entrada de dinheiro: só as lançadas à mão. Créditos que vieram de extratos antigos não contam (o importador hoje os ignora). */
export const ehEntrada = (l: Lancamento) => l.valor > 0 && l.origem === 'manual'

/** Valores em centavos, sempre positivos (despesa). Espelha app/src/financas.ts. */
export function resumirMes(lancamentos: Lancamento[], categorias: Categoria[], fixas: Fixa[]): ResumoMes {
  const saidas = lancamentos.filter((l) => l.valor < 0)
  const nomeDe = new Map(categorias.map((c) => [c.id, c.nome]))
  const porCategoria = new Map<string, number>()
  let variaveis = 0
  let naoClassificado = 0
  for (const l of saidas) {
    const gasto = -l.valor
    if (l.fixaId) continue
    if (l.categoriaId) {
      variaveis += gasto
      const nome = nomeDe.get(l.categoriaId) ?? 'Categoria removida'
      porCategoria.set(nome, (porCategoria.get(nome) ?? 0) + gasto)
    } else naoClassificado += gasto
  }
  const ativas = fixas.filter((f) => f.ativa)
  const fixasDoMes = ativas.map((f) => ({
    nome: f.nome,
    previsto: f.valor,
    pago: saidas.filter((l) => l.fixaId === f.id).reduce((s, l) => s - l.valor, 0),
  }))
  return {
    fixasPrevistas: fixasDoMes.reduce((s, f) => s + f.previsto, 0),
    fixasPagas: fixasDoMes.reduce((s, f) => s + f.pago, 0),
    variaveis,
    naoClassificado,
    entradas: lancamentos.filter(ehEntrada).reduce((s, l) => s + l.valor, 0),
    porCategoria: [...porCategoria].map(([categoria, total]) => ({ categoria, total })).sort((a, b) => b.total - a.total),
    fixas: fixasDoMes,
  }
}
