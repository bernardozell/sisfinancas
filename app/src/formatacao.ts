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

/** Dia em que o mês financeiro começa, se o usuário não escolheu outro (a renda cai no dia 21). */
export const DIA_INICIO_PADRAO = 21

/** Dia de início válido (1 a 28: existe em todo mês). */
export const limitarDia = (dia: unknown) => Math.min(28, Math.max(1, Math.round(Number(dia)) || DIA_INICIO_PADRAO))

/** Ciclo ('AAAA-MM', o mês em que ele COMEÇA) a que uma data pertence. Início 1 = mês do calendário. */
export function mesDaData(dataIso: string, inicio: number): string {
  const mes = dataIso.slice(0, 7)
  return Number(dataIso.slice(8, 10)) >= inicio ? mes : somarMeses(mes, -1)
}

export const mesAtual = (inicio: number) => mesDaData(hojeIso(), inicio)

/**
 * Primeiro e último dia do ciclo. Com início no dia 21, '2026-12' vai de 2026-12-21 a 2027-01-20.
 * Mesma regra da API (`periodoDoMes` em api/src/dominio.ts).
 */
export function periodoDoMes(mes: string, inicio: number): [string, string] {
  if (inicio === 1) return [`${mes}-01`, `${mes}-${pad(diasDoMes(mes))}`]
  return [`${mes}-${pad(inicio)}`, `${somarMeses(mes, 1)}-${pad(inicio - 1)}`]
}

/** "21/12 – 20/01"; vazio quando o ciclo é o mês do calendário (o nome do mês já diz tudo). */
export function rotuloDoPeriodo(mes: string, inicio: number): string {
  if (inicio === 1) return ''
  const [de, ate] = periodoDoMes(mes, inicio)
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
