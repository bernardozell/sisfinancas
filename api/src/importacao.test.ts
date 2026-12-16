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
        else if (guardados.has(id)) achados.set(id, { descricao: guardados.get(id)!.descricao, perfil: guardados.get(id)!.perfil })
      }
      return achados
    },
    atualizar: async (ms: Mudanca[]) => ms.forEach(({ id, ...campos }) => Object.assign(guardados.get(id)!, campos)),
    gravar: async (ls: Lancamento[]) => ls.forEach((l) => guardados.set(l.id, l)),
  } as unknown as Repositorio
  return { repo, guardados, excluidos }
}

const CSV = 'Data,Valor,Identificador,Descrição\n05/03/2026,-42.50,a,IFOOD *PEDIDO\n06/03/2026,-10.00,b,Loja qualquer\n07/03/2026,5000.00,c,PIX RECEBIDO\n'

test('importa só saídas, classifica por regra e ignora o que já foi importado', async () => {
  const { repo, guardados } = repoEmMemoria([{ id: 'r', padrao: 'ifood', categoriaId: 'cat-ifood', fixaId: null, perfil: null }])
  const bytes = new TextEncoder().encode(CSV)

  const primeira = await importarExtrato(repo, 'eu', bytes)
  assert.deepEqual(
    { novos: primeira.novos, classificados: primeira.classificados, naoClassificados: primeira.naoClassificados },
    { novos: 2, classificados: 1, naoClassificados: 1 },
  )
  assert.equal(primeira.entradasIgnoradas, 1) // entrada só à mão
  assert.deepEqual(primeira.periodo, { de: '2026-03-05', ate: '2026-03-07' })
  assert.equal([...guardados.values()].find((l) => l.descricao.startsWith('IFOOD'))?.categoriaId, 'cat-ifood')

  const segunda = await importarExtrato(repo, 'eu', bytes)
  assert.equal(segunda.novos, 0)
  assert.equal(segunda.duplicados, 2)
  assert.equal(guardados.size, 2)
})

test('lançamento excluído não volta ao reimportar; reimportar completa a descrição', async () => {
  const { repo, guardados, excluidos } = repoEmMemoria([])
  await importarExtrato(repo, 'eu', new TextEncoder().encode(CSV))
  const loja = [...guardados.values()].find((l) => l.descricao === 'Loja qualquer')!
  guardados.delete(loja.id)
  excluidos.add(loja.id)

  const comNome = 'Data,Valor,Identificador,Descrição,Favorecido\n05/03/2026,-42.50,a,PIX ENVIADO,Fulano de Tal\n06/03/2026,-10.00,b,Loja qualquer,\n'
  const r = await importarExtrato(repo, 'eu', new TextEncoder().encode(comNome))
  assert.equal(r.novos, 0)
  assert.equal(r.descricoesAtualizadas, 1)
  assert.equal(guardados.size, 1)
  assert.equal([...guardados.values()][0].descricao, 'PIX ENVIADO - Fulano de Tal')
})

test('sem identificador do banco, reimportar com o nome do beneficiário não duplica', async () => {
  const { repo, guardados } = repoEmMemoria([])
  await importarExtrato(repo, 'eu', new TextEncoder().encode('Data,Valor,Descrição\n05/03/2026,-42.50,PIX ENVIADO\n'))
  const r = await importarExtrato(repo, 'eu', new TextEncoder().encode('Data,Valor,Descrição,Favorecido\n05/03/2026,-42.50,PIX ENVIADO,Fulano\n'))
  assert.equal(r.novos, 0)
  assert.equal(guardados.size, 1)
  assert.equal([...guardados.values()][0].descricao, 'PIX ENVIADO - Fulano')
})

test('coluna DETALHES traz o beneficiário do Pix', async () => {
  const { repo, guardados } = repoEmMemoria([])
  const csv = 'DATA;LANÇAMENTO;DETALHES;VALOR\n05/03/2026;PIX ENVIADO;FULANO DE TAL;-42,50\n06/03/2026;COMPRA CARTAO;;-10,00\n'
  await importarExtrato(repo, 'eu', new TextEncoder().encode(csv))
  assert.deepEqual([...guardados.values()].map((l) => l.descricao).sort(), ['COMPRA CARTAO', 'PIX ENVIADO - FULANO DE TAL'])
})

test('extrato da mãe importado antes como seu: reimportar como "mae" não duplica e muda o perfil', async () => {
  const { repo, guardados } = repoEmMemoria([{ id: 'r', padrao: 'ifood', categoriaId: 'cat-ifood', fixaId: null, perfil: null }])
  const bytes = new TextEncoder().encode(CSV)
  await importarExtrato(repo, 'eu', bytes)
  const r = await importarExtrato(repo, 'mae', bytes)
  assert.equal(r.novos, 0)
  assert.equal(r.perfilCorrigido, 2)
  assert.equal(guardados.size, 2)
  assert.deepEqual([...guardados.values()].map((l) => l.perfil), ['mae', 'mae'])
  assert.equal([...guardados.values()].find((l) => l.descricao.startsWith('IFOOD'))?.categoriaId, 'cat-ifood') // classificação mantida
  const de_novo = await importarExtrato(repo, 'mae', bytes)
  assert.equal(de_novo.novos + de_novo.perfilCorrigido, 0)
})
