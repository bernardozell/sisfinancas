import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acharRegra, resumirMes, sugerirPadrao, type Categoria, type Fixa, type Lancamento } from './financas.ts'
import { formatarReais, lerReais, nomeDoMes, paraCampo, somarMeses } from './formatacao.ts'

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
