/** Centavos → "R$ 1.234,56". */
export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Reais sem centavos quando redondo ("R$ 500"), como na planilha; com centavos quando precisa. */
export function formatarReaisCurto(centavos: number): string {
  const inteiro = centavos % 100 === 0
  return (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: inteiro ? 0 : 2,
  })
}

/** Texto digitado ("1.234,56", "500", "10,5") → centavos; null se inválido. */
export function lerReais(texto: string): number | null {
  const t = texto.replace(/R\$|\s/g, '')
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null
  const [inteiro, fracao = ''] = t.replace(/\./g, '').split(',')
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'))
}

/** Centavos → texto para campo de edição ("1234,56"). */
export function paraCampo(centavos: number): string {
  const reais = Math.floor(centavos / 100)
  const resto = centavos % 100
  return resto ? `${reais},${String(resto).padStart(2, '0')}` : String(reais)
}

const pad = (n: number) => String(n).padStart(2, '0')

export function hojeIso(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Dia de fechamento do cartão usado quando o exercício não tem data de fim própria. */
export const FECHAMENTO_PADRAO = 21

/** Dia (1 a 28: existe em todo mês) válido. */
export const limitarDia = (dia: unknown) => Math.min(28, Math.max(1, Math.round(Number(dia)) || FECHAMENTO_PADRAO))

/** Datas próprias de um exercício ('AAAA-MM-DD'); o que faltar é calculado. */
export type Exercicio = { inicio?: string; fim?: string }

/** `exercicios` é indexado pelo mês em que o exercício TERMINA ('AAAA-MM'). */
export type Calendario = { fechamento: number; exercicios: Record<string, Exercicio> }

export const ehData = (valor: unknown): valor is string => typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)

export function adicionarDias(dataIso: string, delta: number): string {
  return new Date(Date.UTC(Number(dataIso.slice(0, 4)), Number(dataIso.slice(5, 7)) - 1, Number(dataIso.slice(8, 10)) + delta)).toISOString().slice(0, 10)
}

const fimPadrao = (mes: string, fechamento: number) => `${mes}-${pad(fechamento)}`

/**
 * Primeiro e último dia do exercício `mes` ('AAAA-MM' em que ele TERMINA: dezembro = fechamento de dezembro).
 * Sem datas próprias, termina no dia de fechamento e começa no dia seguinte ao fim do anterior.
 * Mesma regra da API (`periodoDoMes` em api/src/dominio.ts).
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

export const mesAtual = (cal: Calendario) => mesDaData(hojeIso(), cal)

/** "22/11 – 21/12". */
export function rotuloDoPeriodo(mes: string, cal: Calendario): string {
  const [de, ate] = periodoDoMes(mes, cal)
  return `${diaMes(de)} – ${diaMes(ate)}`
}

/** Dias corridos de `de` até `ate` (AAAA-MM-DD), contando o primeiro. */
export function diasEntre(de: string, ate: string): number {
  const t = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)))
  return Math.round((t(ate) - t(de)) / 86_400_000) + 1
}

/** Soma (ou subtrai) meses de 'AAAA-MM'. */
export function somarMeses(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number)
  const total = a * 12 + (m - 1) + delta
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`
}

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

/** 'AAAA-MM' → "Outubro de 2026". */
export function nomeDoMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  return `${MESES[m - 1]} de ${a}`
}

/** 'AAAA-MM-DD' → "05/03". */
export const diaMes = (dataIso: string) => `${dataIso.slice(8, 10)}/${dataIso.slice(5, 7)}`

/** Minúsculas, sem acento e sem pontuação — igual ao normalizar() da API, para as regras valerem nos dois lados. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Saída com sinal ("-R$ 100,00"), entrada sem ("R$ 4.000,00"). */
export const formatarComSinal = (centavos: number) => (centavos < 0 ? '-' : '') + formatarReais(Math.abs(centavos))

/** Dias do mês 'AAAA-MM'. */
export function diasDoMes(mes: string): number {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m, 0).getDate()
}
