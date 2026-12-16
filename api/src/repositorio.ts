import type { Calendario, Lancamento, Perfil, Regra } from './dominio.ts'

export type Categoria = { id: string; nome: string }
export type Existente = { descricao: string; perfil: Perfil }
export type Mudanca = { id: string; descricao?: string; perfil?: Perfil }
export type Fixa = { id: string; nome: string; valor: number; perfil: Perfil; ativa: boolean }

/** Acesso aos dados do usuário. A implementação real é o Firestore (firestore.ts); os testes usam uma em memória. */
export interface Repositorio {
  regras(): Promise<Regra[]>
  categorias(): Promise<Categoria[]>
  fixas(): Promise<Fixa[]>
  /**
   * Dos ids dados, os que já existem (para não lançar duas vezes), com a descrição e o perfil gravados;
   * `null` = excluído pelo usuário (não volta ao reimportar).
   */
  existentes(ids: string[]): Promise<Map<string, Existente | null>>
  /** Atualiza lançamentos já gravados: descrição (nome do beneficiário que faltava) e/ou perfil (extrato reimportado como da mãe). */
  atualizar(mudancas: Mudanca[]): Promise<void>
  gravar(lancamentos: Lancamento[]): Promise<void>
  /** Fechamento padrão e datas próprias dos exercícios do usuário. */
  calendario(): Promise<Calendario>
  /** Lançamentos do exercício 'AAAA-MM' (mês em que ele TERMINA), de um perfil ou de ambos. */
  doMes(mes: string, perfil?: Perfil): Promise<Lancamento[]>
  naoClassificados(perfil: Perfil | undefined, limite: number): Promise<Lancamento[]>
  obter(id: string): Promise<Lancamento | null>
  /** `perfil` só muda quando informado (a marca "despesa da mãe"). */
  classificar(id: string, destino: { categoriaId: string | null; fixaId: string | null }, perfil?: Perfil): Promise<void>
  criarCategoria(nome: string): Promise<Categoria>
  criarRegra(regra: Omit<Regra, 'id'>): Promise<Regra>
}
