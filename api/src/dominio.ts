import { createHash } from 'node:crypto'

export type Perfil = 'eu' | 'mae'
export const PERFIS: Perfil[] = ['eu', 'mae']

/** Uma linha do extrato, já lida do arquivo. `valor` em centavos: negativo = saída, positivo = entrada. */
export type Movimento = {
  data: string // AAAA-MM-DD
  descricao: string
  valor: number
  idExterno?: string // identificador do banco (FITID no OFX, "Identificador" no CSV do Nubank)
  /** Texto que identifica o movimento quando o banco não dá identificador: a descrição sem o nome do beneficiário,
   *  como era lida antes de juntarmos os campos — assim reimportar não duplica o que já foi lançado. */
  chave?: string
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
      : `${perfil}|${m.data}|${m.valor}|${normalizar(m.chave ?? m.descricao)}`
    const n = (vistos.get(base) ?? 0) + 1
    vistos.set(base, n)
    return createHash('sha256').update(`${base}|${n}`).digest('hex').slice(0, 32)
  })
}

export const mesDe = (dataIso: string) => dataIso.slice(0, 7)

/** Dia de fechamento do cartão usado quando o exercício não tem data de fim própria. */
export const FECHAMENTO_PADRAO = 21

/** Dia (1 a 28: existe em todo mês) válido. */
export const limitarDia = (dia: unknown) => Math.min(28, Math.max(1, Math.round(Number(dia)) || FECHAMENTO_PADRAO))

/** Datas próprias de um exercício ('AAAA-MM-DD'); o que faltar é calculado. */
export type Exercicio = { inicio?: string; fim?: string }

/** `exercicios` é indexado pelo mês em que o exercício TERMINA ('AAAA-MM'). */
export type Calendario = { fechamento: number; exercicios: Record<string, Exercicio> }

export const ehData = (valor: unknown): valor is string => typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)

const pad = (n: number) => String(n).padStart(2, '0')

function somarMeses(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number)
  const total = a * 12 + (m - 1) + delta
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`
}

function adicionarDias(dataIso: string, delta: number): string {
  return new Date(Date.UTC(Number(dataIso.slice(0, 4)), Number(dataIso.slice(5, 7)) - 1, Number(dataIso.slice(8, 10)) + delta)).toISOString().slice(0, 10)
}

const fimPadrao = (mes: string, fechamento: number) => `${mes}-${pad(fechamento)}`

/**
 * Primeiro e último dia do exercício `mes` ('AAAA-MM' em que ele TERMINA: dezembro = fechamento de dezembro).
 * Sem datas próprias, termina no dia de fechamento e começa no dia seguinte ao fim do anterior.
 * Mesma regra do app (`periodoDoMes` em app/src/formatacao.ts).
 */
export function periodoDoMes(mes: string, cal: Calendario): [string, string] {
  const proprio = cal.exercicios[mes]
  const anterior = somarMeses(mes, -1)
  const fimAnterior = cal.exercicios[anterior]?.fim ?? fimPadrao(anterior, cal.fechamento)
  return [proprio?.inicio ?? adicionarDias(fimAnterior, 1), proprio?.fim ?? fimPadrao(mes, cal.fechamento)]
}

/** Exercício ('AAAA-MM' do fim) a que uma data pertence; em sobreposição vale o mais antigo. */
export function mesDaData(dataIso: string, cal: Calendario): string {
  const mes = dataIso.slice(0, 7)
  for (const candidato of [mes, somarMeses(mes, 1)]) {
    const [de, ate] = periodoDoMes(candidato, cal)
    if (dataIso >= de && dataIso <= ate) return candidato
  }
  return mes
}
