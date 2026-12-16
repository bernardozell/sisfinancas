import { acharRegra, idsDosMovimentos, type Lancamento, type Perfil } from './dominio.ts'
import { lerExtrato } from './extrato.ts'
import type { Repositorio } from './repositorio.ts'

export type ResultadoImportacao = {
  lidos: number
  novos: number
  duplicados: number
  descricoesAtualizadas: number // já existiam, mas agora com o nome do beneficiário
  entradasIgnoradas: number // créditos do extrato: entradas só são lançadas à mão
  classificados: number // novos que já entraram classificados por uma regra
  naoClassificados: number // novos à espera de classificação
  periodo: { de: string; ate: string }
}

/**
 * Lê o extrato, descarta o que já foi lançado antes e grava o resto.
 * Cada lançamento novo passa pelas regras; o que nenhuma regra reconhece fica sem classificação.
 * Só saídas entram: créditos do extrato (salário, Pix recebido, estorno, pagamento de fatura) são ignorados,
 * porque toda entrada de dinheiro é lançada à mão no app.
 */
export async function importarExtrato(repo: Repositorio, perfil: Perfil, dados: Uint8Array): Promise<ResultadoImportacao> {
  const lidos = lerExtrato(dados)
  const movimentos = lidos.filter((m) => m.valor < 0)
  const ids = idsDosMovimentos(perfil, movimentos)
  const [existentes, regras] = await Promise.all([repo.existentes(ids), repo.regras()])

  const novos: Lancamento[] = []
  const atualizadas: { id: string; descricao: string }[] = []
  movimentos.forEach((m, i) => {
    if (existentes.has(ids[i])) {
      const atual = existentes.get(ids[i])
      if (atual != null && atual !== m.descricao) atualizadas.push({ id: ids[i], descricao: m.descricao })
      return
    }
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
  await repo.atualizarDescricoes(atualizadas)

  const classificados = novos.filter((l) => l.categoriaId || l.fixaId).length
  const datas = lidos.map((m) => m.data).sort()
  return {
    lidos: lidos.length,
    novos: novos.length,
    duplicados: movimentos.length - novos.length,
    descricoesAtualizadas: atualizadas.length,
    entradasIgnoradas: lidos.length - movimentos.length,
    classificados,
    naoClassificados: novos.length - classificados,
    periodo: { de: datas[0], ate: datas[datas.length - 1] },
  }
}
