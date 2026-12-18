// Leitura (hooks com escuta em tempo real) e gravação no Firestore. `esp` é o espaço da pessoa em foco
// (`{esp}/perfis/{perfil}`, de useEspaco): tudo fica sob `usuarios/{esp}/...`.
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
} from 'firebase/firestore'
import { useEffect } from 'react'
import { db } from './firebase'
import { acharRegra, type Categoria, type Fixa, type Lancamento, type Regra } from './financas'
import { normalizar, periodoDoMes, type Calendario } from './formatacao'
import { useLembrado } from './memoria'

const col = (esp: string, nome: string) => collection(db, `usuarios/${esp}/${nome}`)

/** Escuta uma consulta; `valor` é undefined enquanto carrega (ou o último resultado guardado em memoria.ts). */
function useConsulta<T>(chave: string, consulta: () => Query, ler: (id: string, d: DocumentData) => T) {
  const [valor, definir] = useLembrado<T[] | undefined>(chave, undefined)
  useEffect(
    () => onSnapshot(consulta(), (snap) => definir(snap.docs.map((d) => ler(d.id, d.data())))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chave],
  )
  return valor
}

const lerLancamento = (id: string, d: DocumentData): Lancamento => ({
  id,
  data: d.data,
  descricao: d.descricao,
  valor: d.valor,
  categoriaId: d.categoriaId ?? null,
  fixaId: d.fixaId ?? null,
  origem: d.origem ?? 'extrato',
})

/** Lançamentos do exercício `mes` ('AAAA-MM' em que ele termina), entre as datas de início e de fim dele. */
export function useLancamentosDoMes(esp: string, mes: string, cal: Calendario) {
  const [de, ate] = periodoDoMes(mes, cal)
  return useConsulta(
    `${esp}/lancamentos/${de}`,
    () => query(col(esp, 'lancamentos'), where('data', '>=', de), where('data', '<=', ate)),
    lerLancamento,
  )
    ?.filter((l) => l.valor < 0 || l.origem === 'manual') // créditos de extratos antigos: entrada só vale à mão
    .sort((a, b) => b.data.localeCompare(a.data) || a.descricao.localeCompare(b.descricao))
}

/** Todos os lançamentos sem categoria nem fixa, de qualquer mês (a "caixa de entrada" da classificação). */
export function useNaoClassificados(esp: string) {
  return useConsulta(
    `${esp}/lancamentos/pendentes`,
    () => query(col(esp, 'lancamentos'), where('categoriaId', '==', null), where('fixaId', '==', null)),
    lerLancamento,
  )
    ?.filter((l) => l.valor < 0) // entrada não é despesa: não precisa de classificação
    .sort((a, b) => b.data.localeCompare(a.data))
}

export const useCategorias = (esp: string) =>
  useConsulta<Categoria>(`${esp}/categorias`, () => col(esp, 'categorias'), (id, d) => ({ id, nome: d.nome }))?.sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR'),
  )

export const useFixas = (esp: string) =>
  useConsulta<Fixa>(
    `${esp}/fixas`,
    () => col(esp, 'fixas'),
    (id, d) => ({ id, nome: d.nome, valor: d.valor ?? 0, ativa: d.ativa !== false }),
  )?.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

export const useRegras = (esp: string) =>
  useConsulta<Regra>(
    `${esp}/regras`,
    () => col(esp, 'regras'),
    (id, d) => ({ id, padrao: d.padrao, categoriaId: d.categoriaId ?? null, fixaId: d.fixaId ?? null }),
  )?.sort((a, b) => a.padrao.localeCompare(b.padrao))

// ------------------------------------------------------------------ gravação

export const criarCategoria = async (esp: string, nome: string) =>
  (await addDoc(col(esp, 'categorias'), { nome: nome.trim(), criadoEm: serverTimestamp() })).id

export const renomearCategoria = (esp: string, id: string, nome: string) => updateDoc(doc(col(esp, 'categorias'), id), { nome: nome.trim() })

/** Apaga a categoria ou fixa e solta os lançamentos dela (voltam para "sem classificação"). */
async function apagarDestino(esp: string, nome: 'categorias' | 'fixas', campo: 'categoriaId' | 'fixaId', id: string, regras: Regra[]) {
  const presos = await getDocs(query(col(esp, 'lancamentos'), where(campo, '==', id)))
  const lote = writeBatch(db)
  lote.delete(doc(col(esp, nome), id))
  regras.filter((r) => r[campo] === id).forEach((r) => lote.delete(doc(col(esp, 'regras'), r.id)))
  presos.docs.forEach((d) => lote.update(d.ref, { [campo]: null }))
  await lote.commit()
}

export const excluirCategoria = (esp: string, id: string, regras: Regra[]) => apagarDestino(esp, 'categorias', 'categoriaId', id, regras)

export type DadosFixa = Omit<Fixa, 'id'>
export const criarFixa = (esp: string, d: DadosFixa) => addDoc(col(esp, 'fixas'), { ...d, criadoEm: serverTimestamp() })
export const atualizarFixa = (esp: string, id: string, d: Partial<DadosFixa>) => updateDoc(doc(col(esp, 'fixas'), id), d)
export const excluirFixa = (esp: string, id: string, regras: Regra[]) => apagarDestino(esp, 'fixas', 'fixaId', id, regras)

export async function criarVarios(esp: string, nome: 'fixas' | 'categorias', itens: Record<string, unknown>[]) {
  const lote = writeBatch(db)
  itens.forEach((i) => lote.set(doc(col(esp, nome)), { ...i, criadoEm: serverTimestamp() }))
  await lote.commit()
}

export const excluirRegra = (esp: string, id: string) => deleteDoc(doc(col(esp, 'regras'), id))

export type Destino = { categoriaId: string | null; fixaId: string | null }

export const classificarLancamento = (esp: string, id: string, d: Destino) => updateDoc(doc(col(esp, 'lancamentos'), id), d)

/** Cria a regra e já aplica aos lançamentos sem classificação que combinam; devolve quantos foram. */
export async function criarRegraEAplicar(esp: string, padrao: string, destino: Destino, pendentes: Lancamento[]) {
  const regra = { padrao: normalizar(padrao), ...destino }
  const lote = writeBatch(db)
  lote.set(doc(col(esp, 'regras')), regra)
  const alvo = pendentes.filter((l) => acharRegra(l.descricao, [{ id: '', ...regra }]))
  alvo.forEach((l) => lote.update(doc(col(esp, 'lancamentos'), l.id), destino))
  await lote.commit()
  return alvo.length
}

export async function criarLancamentoManual(esp: string, l: { data: string; descricao: string; valor: number } & Destino) {
  await addDoc(col(esp, 'lancamentos'), { ...l, origem: 'manual', criadoEm: serverTimestamp() })
}

/** Exclui vários de uma vez (mesma marca em `excluidos/`). Lotes de 200: cada um gasta 2 operações, e o limite é 500. */
export async function excluirLancamentos(esp: string, ids: string[]) {
  for (let i = 0; i < ids.length; i += 200) {
    const lote = writeBatch(db)
    for (const id of ids.slice(i, i + 200)) {
      lote.delete(doc(col(esp, 'lancamentos'), id))
      lote.set(doc(col(esp, 'excluidos'), id), { em: serverTimestamp() })
    }
    await lote.commit()
  }
}

/** Exclui o lançamento e deixa uma marca em `excluidos/{id}`: reimportar o mesmo extrato não o traz de volta. */
export async function excluirLancamento(esp: string, id: string) {
  const lote = writeBatch(db)
  lote.delete(doc(col(esp, 'lancamentos'), id))
  lote.set(doc(col(esp, 'excluidos'), id), { em: serverTimestamp() })
  await lote.commit()
}
