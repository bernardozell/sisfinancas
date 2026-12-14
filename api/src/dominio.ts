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

/** Primeiro e último dia do mês 'AAAA-MM', para consultas por intervalo de datas. */
export function intervaloDoMes(mes: string): [string, string] {
  return [`${mes}-01`, `${mes}-31`]
}
