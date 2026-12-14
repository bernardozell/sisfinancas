import { useState } from 'react'
import { escalaDoEixo, type Semana } from '../financas'
import { formatarReais } from '../formatacao'

const L = 340 // largura do desenho
const A = 190 // altura da área das barras
const MARGEM = { esq: 34, topo: 10, base: 26 }
const COR_FIXAS = 'var(--grafico-1)'
const COR_VARIAVEIS = 'var(--grafico-2)'

/** Barras agrupadas por semana: despesas fixas × variáveis classificadas. Toque numa semana para ver os valores. */
export function GraficoSemanas({ semanas }: { semanas: Semana[] }) {
  const [sel, setSel] = useState<number | null>(null)
  const maximo = Math.max(0, ...semanas.flatMap((s) => [s.fixas, s.variaveis]))
  const { passo, topo } = escalaDoEixo(maximo)
  const y = (v: number) => MARGEM.topo + A - (v / topo) * A
  const largura = (L - MARGEM.esq) / semanas.length
  const barra = 11
  const rotuloEixo = (v: number) => (v >= 100_000 ? `${String(v / 100_000).replace('.', ',')}k` : String(v / 100))
  const linhas = Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo)
  const atual = sel !== null ? semanas[sel] : null

  return (
    <div className="grafico-cartao">
      <div className="grafico-cab">
        <strong>Gastos por semana</strong>
        <span className="legenda">
          <span><i style={{ background: COR_FIXAS }} /> Fixas</span>
          <span><i style={{ background: COR_VARIAVEIS }} /> Variáveis</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${L} ${MARGEM.topo + A + MARGEM.base}`} role="img" aria-label="Gastos fixos e variáveis por semana do mês">
        {linhas.map((v) => (
          <g key={v}>
            <line x1={MARGEM.esq} x2={L} y1={y(v)} y2={y(v)} className={v === 0 ? 'eixo-base' : 'eixo-grade'} />
            <text x={MARGEM.esq - 6} y={y(v) + 4} textAnchor="end" className="eixo-texto">
              {rotuloEixo(v)}
            </text>
          </g>
        ))}
        {semanas.map((s, i) => {
          const x0 = MARGEM.esq + i * largura + largura / 2
          return (
            <g key={s.rotulo} onClick={() => setSel(sel === i ? null : i)} className="grupo-barras">
              <rect x={MARGEM.esq + i * largura} y={MARGEM.topo} width={largura} height={A + MARGEM.base} fill={sel === i ? 'var(--cor-borda)' : 'transparent'} opacity={0.5} rx={8} />
              <Barra x={x0 - barra - 1} y={y(s.fixas)} largura={barra} base={y(0)} cor={COR_FIXAS} />
              <Barra x={x0 + 1} y={y(s.variaveis)} largura={barra} base={y(0)} cor={COR_VARIAVEIS} />
              <text x={x0} y={MARGEM.topo + A + 18} textAnchor="middle" className="eixo-texto">
                {s.rotulo}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="grafico-detalhe" aria-live="polite">
        {atual ? (
          <>
            <strong>{atual.rotulo}</strong> · Fixas {formatarReais(atual.fixas)} · Variáveis {formatarReais(atual.variaveis)}
          </>
        ) : (
          'Toque em uma semana para ver os valores. Só entram gastos já classificados.'
        )}
      </p>
      <table className="so-leitor">
        <caption>Gastos por semana</caption>
        <thead>
          <tr><th>Semana</th><th>Fixas</th><th>Variáveis</th></tr>
        </thead>
        <tbody>
          {semanas.map((s) => (
            <tr key={s.rotulo}><td>{s.rotulo}</td><td>{formatarReais(s.fixas)}</td><td>{formatarReais(s.variaveis)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Barra fina presa à linha de base, com o topo arredondado (4 px). */
function Barra({ x, y, largura, base, cor }: { x: number; y: number; largura: number; base: number; cor: string }) {
  const h = base - y
  if (h <= 0) return <rect x={x} y={base - 1.5} width={largura} height={1.5} rx={0.75} fill={cor} opacity={0.5} />
  const r = Math.min(4, h / 2, largura / 2)
  return <path d={`M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + largura - r} Q${x + largura},${y} ${x + largura},${y + r} V${base} Z`} fill={cor} />
}
