import type { Calendario, Lancamento, Regra } from './dominio.ts'

export type Categoria = { id: string; nome: string }
export type Existente = { descricao: string }
export type Mudanca = { id: string; descricao: string }
export type Fixa = { id: string; nome: string; valor: number; ativa: boolean }

/** Acesso aos dados de UMA pessoa (o espaço `usuarios/{uid}/perfis/{perfil}`). A implementação real é o Firestore (firestore.ts); os testes usam uma em memória. */
export interface Repositorio {
  regras(): Promise<Regra[]>
  categorias(): Promise<Categoria[]>
  fixas(): Promise<Fixa[]>
  /**
   * Dos ids dados, os que já existem (para não lançar duas vezes), com a descrição gravada;
   * `null` = excluído pelo usuário (não volta ao reimportar).
   */
  existentes(ids: string[]): Promise<Map<string, Existente | null>>
  /** Troca a descrição de lançamentos já gravados (reimportar traz o nome do beneficiário que faltava). */
  atualizar(mudancas: Mudanca[]): Promise<void>
  gravar(lancamentos: Lancamento[]): Promise<void>
  /** Fechamento padrão e datas próprias dos exercícios do usuário. */
  calendario(): Promise<Calendario>
  /** Lançamentos do exercício 'AAAA-MM' (mês em que ele TERMINA). */
  doMes(mes: string): Promise<Lancamento[]>
  naoClassificados(limite: number): Promise<Lancamento[]>
  obter(id: string): Promise<Lancamento | null>
  classificar(id: string, destino: { categoriaId: string | null; fixaId: string | null }): Promise<void>
  criarCategoria(nome: string): Promise<Categoria>
  criarRegra(regra: Omit<Regra, 'id'>): Promise<Regra>
}
