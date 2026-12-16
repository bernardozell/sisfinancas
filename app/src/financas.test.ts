import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acharRegra, escalaDoEixo, fracaoClassificada, porSemana, resumirMes, sugerirPadrao, type Categoria, type Fixa, type Lancamento } from './financas.ts'
import { diasEntre, formatarReais, lerReais, limitarDia, mesDaData, nomeDoMes, paraCampo, periodoDoMes, rotuloDoPeriodo, somarMeses } from './formatacao.ts'

const l = (p: Partial<Lancamento>): Lancamento => ({
  id: 'x', perfil: 'eu', data: '2026-03-05', descricao: 'x', valor: -1000, categoriaId: null, fixaId: null, origem: 'extrato', ...p,
})
const categorias: Categoria[] = [{ id: 'acai', nome: 'Açaí' }, { id: 'ifood', nome: 'iFood' }]
const fixas: Fixa[] = [
  { id: 'cond', nome: 'Condomínio', valor: 110900, perfil: 'eu', ativa: true },
  { id: 'gas', nome: 'Gás', valor: 14400, perfil: 'eu', ativa: true },
  { id: 'velha', nome: 'Antiga', valor: 5000, perfil: 'eu', ativa: false },
]

test('resumo do mês: fixas previstas, variáveis, não classificado e total', () => {
  const r = resumirMes(
    [
      l({ valor: -110900, fixaId: 'cond' }),
      l({ valor: -3000, categoriaId: 'acai' }),
      l({ valor: -2000, categoriaId: 'acai' }),
      l({ valor: -4500, categoriaId: 'ifood' }),
      l({ valor: -700 }), // sem classificação
      l({ valor: 500000 }), // entrada
    ],
    categorias,
    fixas,
  )
  assert.equal(r.fixasPrevistas, 110900 + 14400) // só as ativas, mesmo as não pagas
  assert.equal(r.fixasPagas, 110900)
  assert.equal(r.variaveis, 9500)
  assert.equal(r.naoClassificado, 700)
  assert.equal(r.entradas, 500000)
  assert.equal(r.total, 125300 + 9500)
  assert.deepEqual(r.porCategoria.map((c) => [c.nome, c.total]), [['iFood', 4500], ['Açaí', 5000]].sort((a, b) => (b[1] as number) - (a[1] as number)))
  assert.equal(r.fixas.find((f) => f.fixa.id === 'cond')?.quitada, true)
  assert.equal(r.fixas.find((f) => f.fixa.id === 'gas')?.quitada, false)
})

test('regras: padrão contido na descrição, o mais longo vence', () => {
  const regras = [
    { id: '1', padrao: 'ifood', categoriaId: 'ifood', fixaId: null, perfil: null },
    { id: '2', padrao: 'ifood club', categoriaId: 'x', fixaId: null, perfil: null },
  ]
  assert.equal(acharRegra('IFOOD *PEDIDO 9', 'eu', regras)?.id, '1')
  assert.equal(acharRegra('Ifood Club', 'eu', regras)?.id, '2')
  assert.equal(acharRegra('Mercado', 'eu', regras), null)
})

test('sugerirPadrao tira números e pontuação', () => {
  assert.equal(sugerirPadrao('IFOOD *PEDIDO 123456'), 'ifood pedido')
  assert.equal(sugerirPadrao('Compra no débito - Padaria Boa Vista 0042'), 'compra no debito')
})

test('valores em reais', () => {
  assert.equal(lerReais('1.234,56'), 123456)
  assert.equal(lerReais('500'), 50000)
  assert.equal(lerReais('10,5'), 1050)
  assert.equal(lerReais('abc'), null)
  assert.equal(paraCampo(123456), '1234,56')
  assert.equal(paraCampo(50000), '500')
  assert.match(formatarReais(111100), /1\.111,00/)
})

test('meses', () => {
  assert.equal(somarMeses('2026-01', -1), '2025-12')
  assert.equal(somarMeses('2026-12', 1), '2027-01')
  assert.equal(nomeDoMes('2026-03'), 'Março de 2026')
})

test('gasto por semana do mês', () => {
  const s = porSemana(
    [
      l({ data: '2026-03-01', valor: -1000, fixaId: 'cond' }),
      l({ data: '2026-03-07', valor: -500, categoriaId: 'acai' }),
      l({ data: '2026-03-08', valor: -700, categoriaId: 'acai' }),
      l({ data: '2026-03-31', valor: -300, categoriaId: 'ifood' }), // 31 cai na 5ª semana
      l({ data: '2026-03-10', valor: -999 }), // sem classificação: fora do gráfico
      l({ data: '2026-03-10', valor: 5000 }), // entrada
    ],
    '2026-03',
    1,
  )
  assert.equal(s.length, 5)
  assert.deepEqual([s[0].fixas, s[0].variaveis, s[1].variaveis, s[4].variaveis], [1000, 500, 700, 300])
  assert.equal(porSemana([], '2026-02', 1).length, 4)
})

test('escala do eixo e fração classificada', () => {
  assert.deepEqual(escalaDoEixo(0), { passo: 100, topo: 400 })
  assert.deepEqual(escalaDoEixo(1_850_000), { passo: 500_000, topo: 2_000_000 })
  assert.equal(fracaoClassificada([l({ categoriaId: 'a' }), l({}), l({ valor: 100 })]), 0.5)
})

test('ciclo com início no dia 21 atravessa o mês e o ano', () => {
  assert.deepEqual(periodoDoMes('2026-12', 21), ['2026-12-21', '2027-01-20'])
  assert.deepEqual(periodoDoMes('2026-12', 1), ['2026-12-01', '2026-12-31'])
  assert.deepEqual(periodoDoMes('2027-02', 1), ['2027-02-01', '2027-02-28'])
  assert.equal(rotuloDoPeriodo('2026-12', 21), '21/12 – 20/01')
  assert.equal(rotuloDoPeriodo('2026-12', 1), '')
})

test('a data cai no ciclo certo: o dia do início abre o ciclo novo', () => {
  assert.equal(mesDaData('2026-12-21', 21), '2026-12')
  assert.equal(mesDaData('2026-12-20', 21), '2026-11')
  assert.equal(mesDaData('2027-01-05', 21), '2026-12')
  assert.equal(mesDaData('2027-01-05', 1), '2027-01')
  assert.equal(diasEntre('2026-12-21', '2027-01-20'), 31)
  assert.equal(limitarDia(undefined), 21)
  assert.equal(limitarDia(40), 28)
})

test('gasto por semana segue o ciclo, não o mês do calendário', () => {
  const semanas = porSemana(
    [
      l({ data: '2026-12-21', valor: -1000, categoriaId: 'acai' }), // 1º dia do ciclo → 1ª semana
      l({ data: '2026-12-28', valor: -2000, categoriaId: 'acai' }), // 8º dia → 2ª semana
      l({ data: '2027-01-20', valor: -4000, categoriaId: 'acai' }), // último dia → última semana
      l({ data: '2026-12-20', valor: -9999, categoriaId: 'acai' }), // do ciclo anterior: fora
      l({ data: '2027-01-21', valor: -9999, categoriaId: 'acai' }), // do ciclo seguinte: fora
    ],
    '2026-12',
    21,
  )
  assert.equal(semanas.length, 5)
  assert.equal(semanas[0].variaveis, 1000)
  assert.equal(semanas[1].variaveis, 2000)
  assert.equal(semanas[4].variaveis, 4000)
})
