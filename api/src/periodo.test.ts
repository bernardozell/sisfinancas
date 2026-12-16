import assert from 'node:assert/strict'
import { test } from 'node:test'
import { limitarDia, mesDaData, periodoDoMes, type Calendario } from './dominio.ts'

const padrao: Calendario = { fechamento: 21, exercicios: {} }

test('exercício leva o nome do mês em que termina e começa no dia seguinte ao anterior', () => {
  assert.deepEqual(periodoDoMes('2026-12', padrao), ['2026-11-22', '2026-12-21'])
  assert.deepEqual(periodoDoMes('2027-01', padrao), ['2026-12-22', '2027-01-21'])
})

test('datas próprias: dezembro de 21/11 a 25/12 e o seguinte começa em 26/12', () => {
  const cal: Calendario = { fechamento: 21, exercicios: { '2026-12': { inicio: '2026-11-21', fim: '2026-12-25' } } }
  assert.deepEqual(periodoDoMes('2026-12', cal), ['2026-11-21', '2026-12-25'])
  assert.deepEqual(periodoDoMes('2027-01', cal), ['2026-12-26', '2027-01-21'])
})

test('a data cai no exercício certo', () => {
  assert.equal(mesDaData('2026-12-16', padrao), '2026-12') // hoje: exercício de dezembro
  assert.equal(mesDaData('2026-12-21', padrao), '2026-12')
  assert.equal(mesDaData('2026-12-22', padrao), '2027-01')
  assert.equal(mesDaData('2026-11-22', padrao), '2026-12')
  assert.equal(mesDaData('2026-11-21', padrao), '2026-11')
})

test('dia de fechamento inválido volta ao padrão ou ao limite', () => {
  assert.equal(limitarDia(undefined), 21)
  assert.equal(limitarDia(40), 28)
  assert.equal(limitarDia(-3), 1)
})
