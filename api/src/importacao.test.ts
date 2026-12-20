import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Lancamento, Regra } from './dominio.ts'
import { importarExtrato } from './importacao.ts'
import type { Existente, Mudanca, Repositorio } from './repositorio.ts'

function repoEmMemoria(regras: Regra[]) {
  const guardados = new Map<string, Lancamento>()
  const excluidos = new Set<string>()
  const repo = {
    regras: async () => regras,
    existentes: async (ids: string[]) => {
      const achados = new Map<string, Existente | null>()
      for (const id of ids) {
        if (excluidos.has(id)) achados.set(id, null)
        else if (guardados.has(id)) achados.set(id, { descricao: guardados.get(id)!.descricao })
      }
      return achados
    },
    atualizar: async (ms: Mudanca[]) => ms.forEach(({ id, ...campos }) => Object.assign(guardados.get(id)!, campos)),
    gravar: async (ls: Lancamento[]) => ls.forEach((l) => guardados.set(l.id, l)),
  } as unknown as Repositorio
  return { repo, guardados, excluidos }
}

/** Monta um OFX a partir de [data AAAAMMDD, valor, FITID, MEMO, NAME?]. */
const ofx = (...linhas: [string, string, string, string, string?][]) =>
  '<OFX><BANKTRANLIST>' +
  linhas.map(([d, v, id, memo, nome]) => `<STMTTRN><DTPOSTED>${d}<TRNAMT>${v}${id ? `<FITID>${id}` : ''}<MEMO>${memo}${nome ? `<NAME>${nome}` : ''}</STMTTRN>`).join('') +
  '</BANKTRANLIST></OFX>'
const OFX = ofx(['20260305', '-42.50', 'a', 'IFOOD *PEDIDO'], ['20260306', '-10.00', 'b', 'Loja qualquer'], ['20260307', '5000.00', 'c', 'PIX RECEBIDO'])
const enc = (t: string) => new TextEncoder().encode(t)

test('importa só saídas, classifica por regra e ignora o que já foi importado', async () => {
  const { repo, guardados } = repoEmMemoria([{ id: 'r', padrao: 'ifood', categoriaId: 'cat-ifood', fixaId: null }])
  const bytes = enc(OFX)

  const primeira = await importarExtrato(repo, bytes)
  assert.deepEqual(
    { novos: primeira.novos, classificados: primeira.classificados, naoClassificados: primeira.naoClassificados },
    { novos: 2, classificados: 1, naoClassificados: 1 },
  )
  assert.equal(primeira.entradasIgnoradas, 1) // entrada só à mão
  assert.deepEqual(primeira.periodo, { de: '2026-03-05', ate: '2026-03-07' })
  assert.equal([...guardados.values()].find((l) => l.descricao.startsWith('IFOOD'))?.categoriaId, 'cat-ifood')

  const segunda = await importarExtrato(repo, bytes)
  assert.equal(segunda.novos, 0)
  assert.equal(segunda.duplicados, 2)
  assert.equal(guardados.size, 2)
})

test('lançamento excluído não volta ao reimportar; reimportar completa a descrição', async () => {
  const { repo, guardados, excluidos } = repoEmMemoria([])
  await importarExtrato(repo, enc(OFX))
  const loja = [...guardados.values()].find((l) => l.descricao === 'Loja qualquer')!
  guardados.delete(loja.id)
  excluidos.add(loja.id)

  const comNome = ofx(['20260305', '-42.50', 'a', 'PIX ENVIADO', 'Fulano de Tal'], ['20260306', '-10.00', 'b', 'Loja qualquer'])
  const r = await importarExtrato(repo, enc(comNome))
  assert.equal(r.novos, 0)
  assert.equal(r.descricoesAtualizadas, 1)
  assert.equal(guardados.size, 1)
  assert.equal([...guardados.values()][0].descricao, 'PIX ENVIADO - Fulano de Tal')
})

test('sem identificador do banco, reimportar com o nome do beneficiário não duplica', async () => {
  const { repo, guardados } = repoEmMemoria([])
  await importarExtrato(repo, enc(ofx(['20260305', '-42.50', '', 'PIX ENVIADO'])))
  const r = await importarExtrato(repo, enc(ofx(['20260305', '-42.50', '', 'PIX ENVIADO', 'Fulano'])))
  assert.equal(r.novos, 0)
  assert.equal(guardados.size, 1)
  assert.equal([...guardados.values()][0].descricao, 'PIX ENVIADO - Fulano')
})
