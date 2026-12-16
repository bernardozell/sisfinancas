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

// ---------------------------------------------------------------- CSV

/** Divide o CSV respeitando aspas. Detecta o separador (`;` ou `,`) pela primeira linha. */
export function lerCsv(texto: string): string[][] {
  const primeira = texto.split(/\r?\n/, 1)[0] ?? ''
  const sep = (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0) ? ';' : ','
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let aspas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"'
        i++
      } else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === sep) {
      linha.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      linha.push(campo)
      campo = ''
      if (linha.some((x) => x.trim())) linhas.push(linha)
      linha = []
    } else campo += c
  }
  linha.push(campo)
  if (linha.some((x) => x.trim())) linhas.push(linha)
  return linhas
}

const sem = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()

/**
 * Lê CSVs de banco pelo cabeçalho, sem depender de um formato fixo. Reconhece:
 * - extrato do Nubank: Data, Valor, Identificador, Descrição (saída com sinal negativo);
 * - fatura do Nubank: date, category, title, amount (compra com sinal positivo → saída);
 * - extratos genéricos: colunas de data, descrição/histórico e valor (ou Débito/Crédito separados).
 */
export function lerCsvExtrato(texto: string): Movimento[] {
  const linhas = lerCsv(texto)
  const iCab = linhas.findIndex((l) => l.some((c) => /^(data|date)$/.test(sem(c))))
  if (iCab < 0) throw new ExtratoInvalido('Não achei a coluna de data no CSV')
  const cab = linhas[iCab].map(sem)
  const col = (...nomes: string[]) => cab.findIndex((c) => nomes.some((n) => c === n || c.startsWith(n)))

  const iData = col('data', 'date')
  const iDesc = col('descricao', 'historico', 'title', 'lancamento', 'estabelecimento', 'memo')
  const iValor = col('valor', 'amount')
  const iDebito = col('debito', 'saida')
  const iCredito = col('credito', 'entrada')
  const iId = col('identificador', 'id', 'documento')
  // Coluna própria com o nome de quem recebeu/enviou (alguns bancos separam do histórico; ex.: "DETALHES").
  const iNome = col('favorecido', 'beneficiario', 'destinatario', 'recebedor', 'remetente', 'pagador', 'contraparte', 'nome', 'detalhe')
  if (iDesc < 0 || (iValor < 0 && iDebito < 0 && iCredito < 0)) {
    throw new ExtratoInvalido('Não achei as colunas de descrição e valor no CSV')
  }
  // Fatura do Nubank traz "title" e "amount": compras são positivas, ao contrário do extrato.
  const ehFatura = cab.includes('title') && cab.includes('amount')

  const movimentos: Movimento[] = []
  for (const l of linhas.slice(iCab + 1)) {
    const data = lerData(l[iData] ?? '')
    if (!data) continue
    let valor: number | null = null
    if (iValor >= 0) {
      valor = lerValor(l[iValor] ?? '')
      if (valor !== null && ehFatura) valor = -valor
    } else {
      const deb = lerValor(l[iDebito] ?? '')
      const cre = lerValor(l[iCredito] ?? '')
      if (deb) valor = -Math.abs(deb)
      else if (cre) valor = Math.abs(cre)
    }
    if (valor === null || valor === 0) continue
    const descricao = juntarDescricao([l[iDesc], iNome >= 0 && iNome !== iDesc ? l[iNome] : undefined])
    const chave = (l[iDesc] ?? '').replace(/\s+/g, ' ').trim() || 'Sem descrição'
    const id = iId >= 0 ? (l[iId] ?? '').trim() : ''
    movimentos.push({ data, descricao, chave, valor, idExterno: id || undefined })
  }
  return movimentos
}

/** Escolhe o leitor pelo conteúdo: OFX (tem <STMTTRN>) ou CSV. PDF ainda não é suportado. */
export function lerExtrato(dados: Uint8Array): Movimento[] {
  if (String.fromCharCode(...dados.slice(0, 5)) === '%PDF-') {
    throw new ExtratoInvalido('PDF ainda não é suportado: exporte o extrato em OFX ou CSV')
  }
  const texto = decodificar(dados)
  const movimentos = /<STMTTRN>/i.test(texto) ? lerOfx(texto) : lerCsvExtrato(texto)
  if (movimentos.length === 0) throw new ExtratoInvalido('Nenhum lançamento encontrado no arquivo')
  return movimentos
}
