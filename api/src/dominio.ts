import { createHash } from 'node:crypto'

export type Perfil = 'eu' | 'mae'
export const PERFIS: Perfil[] = ['eu', 'mae']

/** Uma linha do extrato, já lida do arquivo. `valor` em centavos: negativo = saída, positivo = entrada. */
export type Movimento = {
  data: string // AAAA-MM-DD
  descricao: string
  valor: number
  idExterno?: string // identificador do banco (FITID no OFX, "Identificador" no CSV do Nubank)
}

export type Regra = { id: string; padrao: string; categoriaId: string | null; fixaId: string | null; perfil: Perfil | null }

export type Lancamento = {
  id: string
  perfil: Perfil
  data: string
  descricao: string
  valor: number
  categoriaId: string | null
  fixaId: string | null
  origem: 'extrato' | 'manual'
}

/** Minúsculas, sem acento e sem pontuação: "IFOOD*Pedido 123" → "ifood pedido 123". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** A regra vale quando o padrão (normalizado) aparece na descrição; a mais específica (padrão maior) vence. */
export function acharRegra(descricao: string, perfil: Perfil, regras: Regra[]): Regra | null {
  const alvo = ` ${normalizar(descricao)} `
  let melhor: Regra | null = null
  for (const regra of regras) {
    if (regra.perfil && regra.perfil !== perfil) continue
    const padrao = normalizar(regra.padrao)
    if (!padrao || !alvo.includes(` ${padrao}`)) continue
    if (!melhor || padrao.length > normalizar(melhor.padrao).length) melhor = regra
  }
  return melhor
}

/**
 * Identificador estável do lançamento: reimportar o mesmo extrato (ou um que se sobrepõe) gera os mesmos ids,
 * então nada é lançado duas vezes. Sem id do banco, lançamentos idênticos no mesmo dia são distinguidos pela ordem.
 */
export function idsDosMovimentos(perfil: Perfil, movimentos: Movimento[]): string[] {
  const vistos = new Map<string, number>()
  return movimentos.map((m) => {
    const base = m.idExterno
      ? `${perfil}|id|${m.idExterno}`
      : `${perfil}|${m.data}|${m.valor}|${normalizar(m.descricao)}`
    const n = (vistos.get(base) ?? 0) + 1
    vistos.set(base, n)
    return createHash('sha256').update(`${base}|${n}`).digest('hex').slice(0, 32)
  })
}

export const mesDe = (dataIso: string) => dataIso.slice(0, 7)

/** Dia em que o mês financeiro começa, se o usuário não escolheu outro (a renda cai no dia 21). */
export const DIA_INICIO_PADRAO = 21

/** Dia de início válido (1 a 28: existe em todo mês). */
export const limitarDia = (dia: unknown) => Math.min(28, Math.max(1, Math.round(Number(dia)) || DIA_INICIO_PADRAO))

const pad = (n: number) => String(n).padStart(2, '0')

function somarMeses(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number)
  const total = a * 12 + (m - 1) + delta
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`
}

/**
 * Primeiro e último dia do ciclo 'AAAA-MM' (o mês em que ele COMEÇA). Com início no dia 21,
 * '2026-12' vai de 2026-12-21 a 2027-01-20. Início 1 = mês do calendário.
 * Mesma regra do app (`periodoDoMes` em app/src/formatacao.ts).
 */
export function periodoDoMes(mes: string, inicio: number): [string, string] {
  if (inicio === 1) {
    const [a, m] = mes.split('-').map(Number)
    return [`${mes}-01`, `${mes}-${pad(new Date(a, m, 0).getDate())}`]
  }
  return [`${mes}-${pad(inicio)}`, `${somarMeses(mes, 1)}-${pad(inicio - 1)}`]
}

/** Ciclo ('AAAA-MM') a que uma data pertence. */
export function mesDaData(dataIso: string, inicio: number): string {
  const mes = dataIso.slice(0, 7)
  return Number(dataIso.slice(8, 10)) >= inicio ? mes : somarMeses(mes, -1)
}
