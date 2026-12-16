import type { LucideIcon } from 'lucide-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { NOME_PERFIL, type FiltroPerfil } from '../financas'
import { mesAtual, nomeDoMes, rotuloDoPeriodo, somarMeses } from '../formatacao'
import { useCiclo } from '../useCiclo'
import { usePerfil } from '../perfil'

/**
 * Tela padrão: faixa de cor no topo (título e, opcionalmente, mais conteúdo) e, por cima, a folha
 * arredondada onde ficam os controles e as listas. O conteúdo da faixa vem em `cabecalho`.
 */
export function Pagina({ titulo, acao, cabecalho, children }: { titulo?: string; acao?: ReactNode; cabecalho?: ReactNode; children: ReactNode }) {
  return (
    <section className="pagina">
      <header className="topo">
        {titulo && (
          <div className="topo-linha">
            <h1>{titulo}</h1>
            {acao}
          </div>
        )}
        {cabecalho}
      </header>
      <div className="corpo">{children}</div>
    </section>
  )
}

/** Troca entre os dois perfis (os dois ficam sob o mesmo login). */
export function SeletorPerfil() {
  const { perfil: atual, definir } = usePerfil()
  const opcoes: FiltroPerfil[] = ['eu', 'mae']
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

/** `naFaixa`: versão clara, para usar sobre a faixa de cor do topo. */
export function SeletorMes({ mes, aoMudar, naFaixa = false }: { mes: string; aoMudar: (mes: string) => void; naFaixa?: boolean }) {
  const { inicio } = useCiclo()
  const periodo = rotuloDoPeriodo(mes, inicio)
  return (
    <div className={naFaixa ? 'seletor-mes na-faixa' : 'seletor-mes'}>
      <button aria-label="Mês anterior" onClick={() => aoMudar(somarMeses(mes, -1))}>
        <ChevronLeft size={20} />
      </button>
      <span className="seletor-mes-nome">
        {nomeDoMes(mes)}
        {periodo && <small>{periodo}</small>}
      </span>
      <button aria-label="Próximo mês" disabled={mes >= mesAtual(inicio)} onClick={() => aoMudar(somarMeses(mes, 1))}>
        <ChevronRight size={20} />
      </button>
    </div>
  )
}

/** Quadrado arredondado com ícone, como nas listas do design. `tom`: claro, medio ou escuro. */
export function Azulejo({ Icone, tom = 'medio' }: { Icone: LucideIcon; tom?: 'claro' | 'medio' | 'escuro' }) {
  return (
    <span className={`azulejo azulejo-${tom}`} aria-hidden>
      <Icone size={24} strokeWidth={1.75} />
    </span>
  )
}

/** Linha de lista: azulejo | título + subtítulo | meio | valor, separados por filetes verticais. */
export function ItemLista({
  Icone,
  tom,
  titulo,
  subtitulo,
  meio,
  valor,
  aoClicar,
}: {
  Icone: LucideIcon
  tom?: 'claro' | 'medio' | 'escuro'
  titulo: string
  subtitulo?: string
  meio?: string
  valor: string
  aoClicar?: () => void
}) {
  const conteudo = (
    <>
      <Azulejo Icone={Icone} tom={tom} />
      <span className="item-principal">
        <strong>{titulo}</strong>
        {subtitulo && <small>{subtitulo}</small>}
      </span>
      {meio !== undefined && <span className="item-meio">{meio}</span>}
      <strong className="item-valor">{valor}</strong>
    </>
  )
  return aoClicar ? (
    <button className="item" onClick={aoClicar}>
      {conteudo}
    </button>
  ) : (
    <div className="item">{conteudo}</div>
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

/** Anel de progresso (0 a 1) com conteúdo no centro. */
export function Anel({ progresso, children }: { progresso: number; children?: ReactNode }) {
  const r = 44
  const c = 2 * Math.PI * r
  return (
    <span className="anel">
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r={r} className="anel-fundo" />
        <circle
          cx="50"
          cy="50"
          r={r}
          className="anel-valor"
          strokeDasharray={`${Math.max(0, Math.min(1, progresso)) * c} ${c}`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <span className="anel-centro">{children}</span>
    </span>
  )
}
