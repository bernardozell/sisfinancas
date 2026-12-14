import { acharRegra, idsDosMovimentos, type Lancamento, type Perfil } from './dominio.ts'
import { lerExtrato } from './extrato.ts'
import type { Repositorio } from './repositorio.ts'

export type ResultadoImportacao = {
  lidos: number
  novos: number
  duplicados: number
  classificados: number // novos que já entraram classificados por uma regra
  naoClassificados: number // novos à espera de classificação
  periodo: { de: string; ate: string }
}

/**
 * Lê o extrato, descarta o que já foi lançado antes e grava o resto.
 * Cada lançamento novo passa pelas regras; o que nenhuma regra reconhece fica sem classificação.
 */
export async function importarExtrato(repo: Repositorio, perfil: Perfil, dados: Uint8Array): Promise<ResultadoImportacao> {
  const movimentos = lerExtrato(dados)
  const ids = idsDosMovimentos(perfil, movimentos)
  const [existentes, regras] = await Promise.all([repo.existentes(ids), repo.regras()])

  const novos: Lancamento[] = []
  movimentos.forEach((m, i) => {
    if (existentes.has(ids[i])) return
    const regra = acharRegra(m.descricao, perfil, regras)
    novos.push({
      id: ids[i],
      perfil,
      data: m.data,
      descricao: m.descricao,
      valor: m.valor,
      categoriaId: regra?.categoriaId ?? null,
      fixaId: regra?.fixaId ?? null,
      origem: 'extrato',
    })
  })
  await repo.gravar(novos)

  const classificados = novos.filter((l) => l.categoriaId || l.fixaId).length
  const datas = movimentos.map((m) => m.data).sort()
  return {
    lidos: movimentos.length,
    novos: novos.length,
    duplicados: movimentos.length - novos.length,
    classificados,
    naoClassificados: novos.length - classificados,
    periodo: { de: datas[0], ate: datas[datas.length - 1] },
  }
}
