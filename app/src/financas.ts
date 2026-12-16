import { diasEntre, normalizar, periodoDoMes, type Calendario } from './formatacao.ts'

export type Perfil = 'eu' | 'mae'
export type FiltroPerfil = Perfil
export const NOME_PERFIL: Record<Perfil, string> = { eu: 'Minhas', mae: 'Mãe' }

export type Categoria = { id: string; nome: string }
export type Fixa = { id: string; nome: string; valor: number; perfil: Perfil; ativa: boolean }
export type Regra = { id: string; padrao: string; categoriaId: string | null; fixaId: string | null; perfil: Perfil | null }
export type Lancamento = {
  id: string
  perfil: Perfil
  data: string // AAAA-MM-DD
  descricao: string
  valor: number // centavos; negativo = saída
  categoriaId: string | null
  fixaId: string | null
  origem: 'extrato' | 'manual'
}

export const doPerfil = <T extends { perfil: Perfil }>(itens: T[], perfil: Perfil) => itens.filter((i) => i.perfil === perfil)

/** Entrada de dinheiro: só as lançadas à mão. Créditos que vieram de extratos antigos não contam (o importador hoje os ignora). */
export const ehEntrada = (l: Lancamento) => l.valor > 0 && l.origem === 'manual'

export const classificado = (l: Lancamento) => !!(l.categoriaId || l.fixaId)

export type ResumoMes = {
  fixasPrevistas: number
  fixasPagas: number
  variaveis: number
  naoClassificado: number
  entradas: number
  total: number // despesa total do mês: fixas previstas + variáveis (como na planilha)
  porCategoria: { id: string; nome: string; total: number }[]
  fixas: { fixa: Fixa; pago: number; quitada: boolean }[]
}

/** Valores em centavos, positivos (despesa). Espelha api/src/resumo.ts. */
export function resumirMes(lancamentos: Lancamento[], categorias: Categoria[], fixas: Fixa[]): ResumoMes {
  const saidas = lancamentos.filter((l) => l.valor < 0)
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]))
  const porCat = new Map<string, number>()
  let variaveis = 0
  let naoClassificado = 0
  for (const l of saidas) {
    if (l.fixaId) continue
    if (l.categoriaId) {
      variaveis -= l.valor
      porCat.set(l.categoriaId, (porCat.get(l.categoriaId) ?? 0) - l.valor)
    } else naoClassificado -= l.valor
  }
  const fixasDoMes = fixas
    .filter((f) => f.ativa)
    .map((fixa) => {
      const pago = saidas.filter((l) => l.fixaId === fixa.id).reduce((s, l) => s - l.valor, 0)
      return { fixa, pago, quitada: pago >= fixa.valor && pago > 0 }
    })
  const fixasPrevistas = fixasDoMes.reduce((s, f) => s + f.fixa.valor, 0)
  return {
    fixasPrevistas,
    fixasPagas: fixasDoMes.reduce((s, f) => s + f.pago, 0),
    variaveis,
    naoClassificado,
    entradas: lancamentos.filter(ehEntrada).reduce((s, l) => s + l.valor, 0),
    total: fixasPrevistas + variaveis,
    porCategoria: [...porCat]
      .map(([id, total]) => ({ id, nome: nomes.get(id) ?? 'Categoria removida', total }))
      .sort((a, b) => b.total - a.total),
    fixas: fixasDoMes,
  }
}

/** Regras que casam com a descrição (padrão normalizado contido nela); a de padrão maior vence. */
/** Saídas que compõem uma linha do resumo (categoria variável ou despesa fixa), da mais recente à mais antiga. */
export function saidasDoDestino(lancamentos: Lancamento[], destino: { categoriaId?: string; fixaId?: string }): Lancamento[] {
  return lancamentos
    .filter((l) => l.valor < 0 && (destino.fixaId ? l.fixaId === destino.fixaId : !l.fixaId && l.categoriaId === destino.categoriaId))
    .sort((a, b) => b.data.localeCompare(a.data) || a.valor - b.valor)
}

export function acharRegra(descricao: string, perfil: Perfil, regras: Regra[]): Regra | null {
  const alvo = ` ${normalizar(descricao)} `
  let melhor: Regra | null = null
  for (const r of regras) {
    if (r.perfil && r.perfil !== perfil) continue
    const p = normalizar(r.padrao)
    if (!p || !alvo.includes(` ${p}`)) continue
    if (!melhor || p.length > normalizar(melhor.padrao).length) melhor = r
  }
  return melhor
}

/** Sugestão de padrão para uma regra: a descrição sem números e pontuação ("IFOOD *PEDIDO 123" → "ifood pedido"). */
export function sugerirPadrao(descricao: string): string {
  return normalizar(descricao)
    .split(' ')
    .filter((p) => p && !/\d/.test(p))
    .slice(0, 3)
    .join(' ')
}

/** Despesas fixas da planilha original, para começar sem digitar tudo. Valores em centavos. */
export const MODELO_FIXAS: { nome: string; valor: number }[] = [
  ['Ajuda Roseli', 500], ['Caixa Ribeirinhos', 100], ['Condomínio', 1109], ['Profª Eduarda (8 aulas)', 1500],
  ['Adventista Belém (Plano de Saúde)', 1221], ['ASSINTRA (seguro vida)', 993], ['Energia', 775], ['VIVO (telefone e tv)', 683],
  ['Contadora (Ana)', 350], ['Ônibus Maria', 220], ['Salário Maria', 2200], ['Adventista Giovana', 290], ['FGTS Maria', 736],
  ['Plano de Saúde - Joyce', 286], ['GEAP', 1686], ['Gás', 144], ['Dona Sandra', 300], ['Cartão de crédito', 1220],
  ['Cuidadora - Vovó', 1600], ['Aluguel da Vovó', 1000], ['13º Maria', 2200],
].map(([nome, reais]) => ({ nome: nome as string, valor: (reais as number) * 100 }))

/** Categorias de despesa variável sugeridas (amplas de propósito: o detalhe fica por conta das regras, ex.: "ifood" → Alimentação). */
export const MODELO_CATEGORIAS = ['Lazer', 'Alimentação', 'Moradia', 'Saúde', 'Diversos']

export type Semana = { rotulo: string; fixas: number; variaveis: number }

/** Gasto classificado por semana do exercício (7 dias a partir do primeiro dia; os últimos dias vão para a última semana), em centavos positivos. */
export function porSemana(lancamentos: Lancamento[], mes: string, cal: Calendario): Semana[] {
  const [de, ate] = periodoDoMes(mes, cal)
  const semanas: Semana[] = Array.from({ length: Math.ceil(diasEntre(de, ate) / 7) }, (_, i) => ({ rotulo: `${i + 1}ª sem.`, fixas: 0, variaveis: 0 }))
  for (const l of lancamentos) {
    if (l.valor >= 0 || l.data < de || l.data > ate) continue
    const semana = semanas[Math.min(Math.floor((diasEntre(de, l.data) - 1) / 7), semanas.length - 1)]
    if (l.fixaId) semana.fixas -= l.valor
    else if (l.categoriaId) semana.variaveis -= l.valor
  }
  return semanas
}

/** Escala "bonita" do eixo: passo entre 1, 2 e 5 vezes uma potência de 10 (em reais), com 4 linhas no máximo. */
export function escalaDoEixo(maximoCentavos: number): { passo: number; topo: number } {
  const reais = Math.max(maximoCentavos / 100, 4) // eixo nunca menor que R$ 4 (gráfico vazio ainda tem escala)
  const bruto = reais / 4
  const base = 10 ** Math.floor(Math.log10(bruto))
  const passo = ([1, 2, 5, 10].find((m) => m * base >= bruto) ?? 10) * base
  return { passo: passo * 100, topo: Math.ceil(reais / passo) * passo * 100 }
}

/** Percentual (0 a 1) de saídas já classificadas, por quantidade de lançamentos. */
export function fracaoClassificada(lancamentos: Lancamento[]): number {
  const saidas = lancamentos.filter((l) => l.valor < 0)
  return saidas.length ? saidas.filter(classificado).length / saidas.length : 0
}
