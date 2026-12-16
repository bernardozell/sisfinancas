import assert from 'node:assert/strict'
import { test } from 'node:test'
import { limitarDia, mesDaData, periodoDoMes } from './dominio.ts'

test('ciclo com início no dia 21 atravessa o mês e o ano', () => {
  assert.deepEqual(periodoDoMes('2026-12', 21), ['2026-12-21', '2027-01-20'])
  assert.deepEqual(periodoDoMes('2026-03', 22), ['2026-03-22', '2026-04-21'])
})

test('início no dia 1 é o mês do calendário (inclusive fevereiro)', () => {
  assert.deepEqual(periodoDoMes('2026-12', 1), ['2026-12-01', '2026-12-31'])
  assert.deepEqual(periodoDoMes('2027-02', 1), ['2027-02-01', '2027-02-28'])
})

test('a data cai no ciclo certo: o dia do início abre o ciclo novo', () => {
  assert.equal(mesDaData('2026-12-21', 21), '2026-12')
  assert.equal(mesDaData('2026-12-20', 21), '2026-11')
  assert.equal(mesDaData('2027-01-05', 21), '2026-12')
  assert.equal(mesDaData('2027-01-05', 1), '2027-01')
})

test('dia de início inválido volta ao padrão ou ao limite', () => {
  assert.equal(limitarDia(undefined), 21)
  assert.equal(limitarDia(40), 28)
  assert.equal(limitarDia(0), 21)
  assert.equal(limitarDia(-3), 1)
})
