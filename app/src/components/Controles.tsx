import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { NOME_PERFIL, type FiltroPerfil } from '../financas'
import { mesAtual, nomeDoMes, somarMeses } from '../formatacao'
import { usePerfil } from '../perfil'

/** Faixa verde do topo com o título; o recorte branco por baixo dá o efeito de "folha". */
export function Topo({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="topo">
      <h1>{titulo}</h1>
      {children}
    </header>
  )
}

export function SeletorPerfil({ comTodas = true }: { comTodas?: boolean }) {
  const { perfil, definir } = usePerfil()
  const opcoes: FiltroPerfil[] = comTodas ? ['eu', 'mae', 'todos'] : ['eu', 'mae']
  const atual = !comTodas && perfil === 'todos' ? 'eu' : perfil
  return (
    <div className="segmentado" role="tablist">
      {opcoes.map((p) => (
        <button key={p} role="tab" aria-selected={atual === p} className={atual === p ? 'ativo' : ''} onClick={() => definir(p)}>
          {NOME_PERFIL[p]}
        </button>
      ))}
    </div>
  )
}

export function SeletorMes({ mes, aoMudar }: { mes: string; aoMudar: (mes: string) => void }) {
  return (
    <div className="seletor-mes">
      <button aria-label="Mês anterior" onClick={() => aoMudar(somarMeses(mes, -1))}>
        <ChevronLeft size={20} />
      </button>
      <span>{nomeDoMes(mes)}</span>
      <button aria-label="Próximo mês" disabled={mes >= mesAtual()} onClick={() => aoMudar(somarMeses(mes, 1))}>
        <ChevronRight size={20} />
      </button>
    </div>
  )
}

/** Folha que sobe de baixo (formulários e escolhas), no estilo do iOS. */
export function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [aoFechar])
  return (
    <div className="folha-fundo" onClick={aoFechar}>
      <div className="folha" role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <span className="folha-alca" aria-hidden />
        <h2>{titulo}</h2>
        {children}
      </div>
    </div>
  )
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="vazio">
      <strong>{titulo}</strong>
      {texto && <p className="texto-secundario">{texto}</p>}
      {children}
    </div>
  )
}

export function Carregando() {
  return <div className="carregando" aria-busy="true" aria-label="Carregando" />
}
