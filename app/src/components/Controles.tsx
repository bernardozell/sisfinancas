import type { LucideIcon } from 'lucide-react'
import { ChevronDown, ChevronLeft, ChevronRight, Pencil } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Perfil } from '../financas'
import { mesAtual, nomeDoMes, periodoDoMes, rotuloDoPeriodo, somarMeses } from '../formatacao'
import { useCiclo } from '../useCiclo'
import { useNomesPerfis, usePerfil } from '../perfil'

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
/**
 * "Olá, Bernardo ▾": o nome é um seletor sem caixa (um <select> transparente por cima do texto, que no
 * iPhone abre a roda nativa). Trocar de pessoa troca o espaço de dados e as cores do app.
 */
export function SeletorPessoa() {
  const { perfil, definir } = usePerfil()
  const nomes = useNomesPerfis()
  return (
    <h1 className="seletor-pessoa">
      Olá, {nomes[perfil]}
      <ChevronDown size={22} aria-hidden />
      <select aria-label="Trocar de pessoa" value={perfil} onChange={(e) => definir(e.target.value as Perfil)}>
        <option value="eu">{nomes.eu}</option>
        <option value="mae">{nomes.mae}</option>
      </select>
    </h1>
  )
}

/** `naFaixa`: versão clara, para usar sobre a faixa de cor do topo. O nome é o do mês em que o exercício termina. */
export function SeletorMes({ mes, aoMudar, naFaixa = false }: { mes: string; aoMudar: (mes: string) => void; naFaixa?: boolean }) {
  const { cal } = useCiclo()
  const [editando, setEditando] = useState(false)
  return (
    <>
      <div className={naFaixa ? 'seletor-mes na-faixa' : 'seletor-mes'}>
        <button aria-label="Mês anterior" onClick={() => aoMudar(somarMeses(mes, -1))}>
          <ChevronLeft size={20} />
        </button>
        <button className="seletor-mes-nome" aria-label="Editar as datas deste mês" onClick={() => setEditando(true)}>
          <span>
            {nomeDoMes(mes)} <Pencil size={12} aria-hidden />
          </span>
          <small>{rotuloDoPeriodo(mes, cal)}</small>
        </button>
        <button aria-label="Próximo mês" disabled={mes >= mesAtual(cal)} onClick={() => aoMudar(somarMeses(mes, 1))}>
          <ChevronRight size={20} />
        </button>
      </div>
      {editando && <ExercicioFolha mes={mes} aoFechar={() => setEditando(false)} />}
    </>
  )
}

/** Datas exatas de início e de fim do exercício `mes` (o mês financeiro não precisa coincidir com o calendário). */
function ExercicioFolha({ mes, aoFechar }: { mes: string; aoFechar: () => void }) {
  const { cal, salvarExercicio, limparExercicio } = useCiclo()
  const [padraoDe, padraoAte] = periodoDoMes(mes, cal)
  const [inicio, setInicio] = useState(padraoDe)
  const [fim, setFim] = useState(padraoAte)
  const [salvando, setSalvando] = useState(false)

  const anterior = somarMeses(mes, -1)
  const proximo = somarMeses(mes, 1)
  const invalido = !inicio || !fim || inicio > fim
  const avisos = [
    !invalido && inicio <= periodoDoMes(anterior, cal)[1] ? `Começa antes do fim de ${nomeDoMes(anterior)} (${rotuloDoPeriodo(anterior, cal)}): os dias em comum aparecem nos dois meses.` : '',
    !invalido && fim >= periodoDoMes(proximo, cal)[0] ? `Termina depois do começo de ${nomeDoMes(proximo)} (${rotuloDoPeriodo(proximo, cal)}): os dias em comum aparecem nos dois meses.` : '',
  ].filter(Boolean)

  const salvar = async () => {
    setSalvando(true)
    await salvarExercicio(mes, { inicio, fim })
    aoFechar()
  }
  const restaurar = async () => {
    setSalvando(true)
    await limparExercicio(mes)
    aoFechar()
  }

  return (
    <Folha titulo={nomeDoMes(mes)} aoFechar={aoFechar}>
      <p className="texto-secundario">Escolha o dia exato em que este mês começou e terminou (por exemplo, o fechamento do cartão).</p>
      <div className="duas-colunas">
        <label className="rotulo-campo">
          Começou em
          <input className="campo" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </label>
        <label className="rotulo-campo">
          Terminou em
          <input className="campo" type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
        </label>
      </div>
      {inicio > fim && <p className="erro">O início precisa ser antes do fim.</p>}
      {avisos.map((a) => (
        <p key={a} className="texto-secundario">
          {a}
        </p>
      ))}
      <button className="botao-primario" disabled={invalido || salvando} onClick={salvar}>
        Salvar
      </button>
      {cal.exercicios[mes] && (
        <button className="botao-secundario" disabled={salvando} onClick={restaurar}>
          Voltar ao padrão
        </button>
      )}
    </Folha>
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
  selecionado = false,
}: {
  Icone: LucideIcon
  tom?: 'claro' | 'medio' | 'escuro'
  titulo: string
  subtitulo?: string
  meio?: string
  valor: string
  aoClicar?: () => void
  /** Marcado no modo de seleção (excluir vários). */
  selecionado?: boolean
}) {
  const classe = selecionado ? 'item selecionado' : 'item'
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
    <button className={classe} onClick={aoClicar} aria-pressed={selecionado || undefined}>
      {conteudo}
    </button>
  ) : (
    <div className={classe}>{conteudo}</div>
  )
}

/** Folha que sobe de baixo (formulários e escolhas), no estilo do iOS. */
export function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [aoFechar])
  // Portal no <body>: a folha não herda cor nem posição de onde foi aberta (ex.: a faixa roxa do topo).
  return createPortal(
    <div className="folha-fundo" onClick={aoFechar}>
      <div className="folha" role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <span className="folha-alca" aria-hidden />
        <h2>{titulo}</h2>
        {children}
      </div>
    </div>,
    document.body,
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
