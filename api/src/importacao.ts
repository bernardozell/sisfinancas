import { acharRegra, idsDosMovimentos, type Lancamento, type Perfil } from './dominio.ts'
import { lerExtrato } from './extrato.ts'
import type { Mudanca, Repositorio } from './repositorio.ts'

export type ResultadoImportacao = {
  lidos: number
  novos: number
  duplicados: number
  perfilCorrigido: number // já existiam no outro perfil (extrato importado antes como seu) e mudaram para o escolhido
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
  // O id leva o perfil. Antes de existir a escolha "de quem é o extrato", tudo entrava como "eu": o mesmo
  // movimento com o id do outro perfil já é este lançamento (não duplica; passa para o perfil escolhido).
  const idsOutro = idsDosMovimentos(perfil === 'eu' ? 'mae' : 'eu', movimentos)
  const [existentes, regras] = await Promise.all([repo.existentes([...ids, ...idsOutro]), repo.regras()])

  const novos: Lancamento[] = []
  const mudancas: Mudanca[] = []
  let perfilCorrigido = 0
  movimentos.forEach((m, i) => {
    const id = existentes.has(ids[i]) ? ids[i] : existentes.has(idsOutro[i]) ? idsOutro[i] : null
    if (id) {
      const atual = existentes.get(id)
      if (!atual) return // excluído pelo usuário
      const mudanca: Mudanca = { id }
      if (atual.descricao !== m.descricao) mudanca.descricao = m.descricao
      if (id === idsOutro[i] && atual.perfil !== perfil) {
        mudanca.perfil = perfil
        perfilCorrigido++
      }
      if (mudanca.descricao || mudanca.perfil) mudancas.push(mudanca)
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
  await repo.atualizar(mudancas)

  const classificados = novos.filter((l) => l.categoriaId || l.fixaId).length
  const datas = lidos.map((m) => m.data).sort()
  return {
    lidos: lidos.length,
    novos: novos.length,
    duplicados: movimentos.length - novos.length,
    descricoesAtualizadas: mudancas.filter((x) => x.descricao).length,
    perfilCorrigido,
    entradasIgnoradas: lidos.length - movimentos.length,
    classificados,
    naoClassificados: novos.length - classificados,
    periodo: { de: datas[0], ate: datas[datas.length - 1] },
  }
}
