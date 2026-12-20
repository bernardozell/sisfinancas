import type { Movimento } from './dominio.ts'

export class ExtratoInvalido extends Error {}

/** Decodifica o arquivo: UTF-8 e, se houver caracteres inválidos, Latin-1 (comum em OFX de bancos). */
export function decodificar(dados: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(dados).replace(/^﻿/, '')
  } catch {
    return new TextDecoder('latin1').decode(dados)
  }
}

/** Valor em reais como texto → centavos. Aceita "1.234,56", "1234.56", "-R$ 10,00" e "(10,00)". */
export function lerValor(texto: string): number | null {
  let t = texto.trim().replace(/R\$|\s/g, '')
  if (!t) return null
  let negativo = false
  if (/^\(.*\)$/.test(t)) {
    negativo = true
    t = t.slice(1, -1)
  }
  if (t.startsWith('-')) {
    negativo = !negativo
    t = t.slice(1)
  } else if (t.startsWith('+')) t = t.slice(1)
  if (t.endsWith('-')) {
    negativo = !negativo
    t = t.slice(0, -1)
  }
  // O último separador (ponto ou vírgula) é o decimal; os demais são milhar.
  const ultimo = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'))
  const decimais = ultimo >= 0 ? t.length - ultimo - 1 : 0
  let inteiro: string
  let fracao: string
  if (ultimo >= 0 && decimais > 0 && decimais <= 2) {
    inteiro = t.slice(0, ultimo)
    fracao = t.slice(ultimo + 1).padEnd(2, '0')
  } else {
    inteiro = t
    fracao = '00'
  }
  inteiro = inteiro.replace(/[.,]/g, '')
  if (!/^\d+$/.test(inteiro) || !/^\d{2}$/.test(fracao)) return null
  const centavos = Number(inteiro) * 100 + Number(fracao)
  return negativo ? -centavos : centavos
}

/** Data como 'AAAA-MM-DD', 'DD/MM/AAAA', 'DD/MM/AA' ou 'AAAAMMDD...' → 'AAAA-MM-DD'. */
export function lerData(texto: string): string | null {
  const t = texto.trim()
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return valida(m[1], m[2], m[3])
  m = t.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (m) return valida(m[3], m[2], m[1])
  m = t.match(/^(\d{2})\/(\d{2})\/(\d{2})$/)
  if (m) return valida(`20${m[3]}`, m[2], m[1])
  m = t.match(/^(\d{4})(\d{2})(\d{2})/)
  if (m) return valida(m[1], m[2], m[3])
  return null
}

function valida(a: string, m: string, d: string): string | null {
  const dia = new Date(Date.UTC(Number(a), Number(m) - 1, Number(d)))
  const ok = dia.getUTCFullYear() === Number(a) && dia.getUTCMonth() === Number(m) - 1 && dia.getUTCDate() === Number(d)
  return ok ? `${a}-${m}-${d}` : null
}

// ---------------------------------------------------------------- OFX

const sem = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()

/** Junta textos de colunas diferentes (ex.: "PIX ENVIADO" + nome do beneficiário), sem repetir o que um já contém. */
export function juntarDescricao(partes: (string | undefined)[]): string {
  const limpas: string[] = []
  for (const p of partes) {
    const t = (p ?? '').replace(/\s+/g, ' ').trim()
    if (!t) continue
    const n = sem(t)
    if (limpas.some((x) => sem(x).includes(n))) continue
    for (let i = limpas.length - 1; i >= 0; i--) if (n.includes(sem(limpas[i]))) limpas.splice(i, 1)
    limpas.push(t)
  }
  return limpas.join(' - ') || 'Sem descrição'
}

function tag(bloco: string, nome: string): string | undefined {
  // OFX 1.x não fecha as tags (<MEMO>texto\n); OFX 2.x fecha (<MEMO>texto</MEMO>).
  const m = bloco.match(new RegExp(`<${nome}>([^<\\r\\n]*)`, 'i'))
  return m?.[1].trim()
}

export function lerOfx(texto: string): Movimento[] {
  const blocos = texto.split(/<STMTTRN>/i).slice(1)
  const movimentos: Movimento[] = []
  for (const bloco of blocos) {
    const data = lerData(tag(bloco, 'DTPOSTED') ?? '')
    const valor = lerValor((tag(bloco, 'TRNAMT') ?? '').replace(',', '.'))
    if (!data || valor === null) continue
    // Muitos bancos põem o tipo num campo e o beneficiário do Pix no outro: os dois entram.
    const descricao = juntarDescricao([tag(bloco, 'MEMO'), tag(bloco, 'NAME')])
    const chave = ([tag(bloco, 'MEMO'), tag(bloco, 'NAME')].find((t) => t) ?? 'Sem descrição').replace(/\s+/g, ' ')
    movimentos.push({ data, descricao, chave, valor, idExterno: tag(bloco, 'FITID') || undefined })
  }
  return movimentos
}

/** Lê o extrato. Só OFX (tem <STMTTRN>) é suportado; CSV e PDF dão erro. */
export function lerExtrato(dados: Uint8Array): Movimento[] {
  if (String.fromCharCode(...dados.slice(0, 5)) === '%PDF-') {
    throw new ExtratoInvalido('PDF ainda não é suportado: exporte o extrato em OFX')
  }
  const texto = decodificar(dados)
  if (!/<STMTTRN>/i.test(texto)) throw new ExtratoInvalido('Só OFX é suportado: exporte o extrato em OFX')
  const movimentos = lerOfx(texto)
  if (movimentos.length === 0) throw new ExtratoInvalido('Nenhum lançamento encontrado no arquivo')
  return movimentos
}
