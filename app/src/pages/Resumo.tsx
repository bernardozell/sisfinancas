import { Bell, ChevronRight, CircleCheck, CircleHelp, Receipt, Tag, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Anel, Carregando, Folha, ItemLista, Pagina, SeletorMes, SeletorPerfil } from '../components/Controles'
import { useCategorias, useFixas, useLancamentosDoMes, useNaoClassificados } from '../dados'
import { auth } from '../firebase'
import { classificado, doPerfil, ehEntrada, fracaoClassificada, resumirMes, saidasDoDestino, type Lancamento } from '../financas'
import { diaMes, formatarComSinal, formatarReais, formatarReaisCurto, mesAtual, nomeDoMes } from '../formatacao'
import { ClassificarFolha } from './Lancamentos'
import { usePerfil } from '../perfil'
import { useUid } from '../useAuth'
import { useCiclo } from '../useCiclo'

const saudacao = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function Resumo() {
  const uid = useUid()
  const { perfil } = usePerfil()
  const { cal } = useCiclo()
  const [mes, setMes] = useState(mesAtual(cal))
  const lancamentos = useLancamentosDoMes(uid, mes, cal)
  const categorias = useCategorias(uid)
  const fixas = useFixas(uid)
  const pendentes = useNaoClassificados(uid)
  // Linha do resumo aberta (categoria ou fixa) e lançamento aberto para reclassificar.
  const [detalhe, setDetalhe] = useState<{ titulo: string; categoriaId?: string; fixaId?: string; entradas?: boolean } | null>(null)
  const [aberto, setAberto] = useState<Lancamento | null>(null)

  const doMes = lancamentos && doPerfil(lancamentos, perfil)
  const r = doMes && categorias && fixas ? resumirMes(doMes, categorias, doPerfil(fixas, perfil)) : null
  const aClassificar = (pendentes ?? []).length // seus e da mãe: a aba Lançamentos mostra os dois
  const primeiroNome = auth.currentUser?.displayName?.split(' ')[0]

  const pagas = r ? r.fixas.filter((f) => f.quitada).length : 0
  const fracaoPaga = r && r.fixasPrevistas > 0 ? Math.min(r.fixasPagas / r.fixasPrevistas, 1) : 0
  const pct = Math.round(fracaoPaga * 100)
  const qtdVariaveis = (id: string) => (doMes ?? []).filter((l) => l.categoriaId === id && !l.fixaId).length

  const cabecalho = (
    <>
      <div className="topo-linha">
        <div className="saudacao">
          <h1>{primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}</h1>
          <span>{saudacao()}</span>
        </div>
        <Link to="/lancamentos" className="sino" aria-label={aClassificar ? `${aClassificar} lançamentos para classificar` : 'Lançamentos'}>
          <Bell size={20} />
          {aClassificar > 0 && <span className="selo">{aClassificar > 99 ? '99+' : aClassificar}</span>}
        </Link>
      </div>
      <SeletorMes mes={mes} aoMudar={setMes} naFaixa />
      <div className="metricas">
        <button type="button" aria-label="Ver as entradas do mês" onClick={() => setDetalhe({ titulo: 'Entradas', entradas: true })}>
          <span className="metrica-rotulo">
            <TrendingUp size={14} /> Entradas <ChevronRight size={14} aria-hidden />
          </span>
          <strong>{r ? formatarReais(r.entradas) : '—'}</strong>
        </button>
        <div>
          <span className="metrica-rotulo">
            <TrendingDown size={14} /> Despesa total
          </span>
          <strong>{r ? `-${formatarReais(r.total)}` : '—'}</strong>
        </div>
      </div>
      <div className="progresso" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Fixas pagas">
        <span className="progresso-valor" style={{ width: `${Math.max(pct, 14)}%` }}>
          {pct}%
        </span>
        <span className="progresso-meta">{r ? formatarReaisCurto(r.fixasPrevistas) : ''}</span>
      </div>
      <p className="mensagem">
        <CircleCheck size={16} />
        {r && r.fixas.length > 0 ? `${pagas} de ${r.fixas.length} despesas fixas pagas` : 'Cadastre suas despesas fixas'}
      </p>
    </>
  )

  return (
    <Pagina cabecalho={cabecalho}>
      {!r ? (
        <Carregando />
      ) : (
        <>
          <Link to="/analise" className="cartao-destaque" aria-label="Ver análise do mês">
            <Anel progresso={fracaoClassificada(doMes ?? [])}>
              <strong>{Math.round(fracaoClassificada(doMes ?? []) * 100)}%</strong>
            </Anel>
            <span className="cartao-destaque-ring-rotulo">Gastos classificados</span>
            <span className="cartao-destaque-divisor" aria-hidden />
            <span className="cartao-destaque-dados">
              <span>
                <small>Despesa fixa mensal</small>
                <strong>{formatarReais(r.fixasPrevistas)}</strong>
              </span>
              <span>
                <small>Despesa variável</small>
                <strong>-{formatarReais(r.variaveis)}</strong>
              </span>
            </span>
            <ChevronRight size={18} className="cartao-destaque-seta" aria-hidden />
          </Link>

          <SeletorPerfil />

          <h2 className="secao">Despesas fixas</h2>
          {r.fixas.length === 0 ? (
            <p className="texto-secundario">
              Nenhuma despesa fixa cadastrada. <Link to="/fixas">Cadastrar</Link>
            </p>
          ) : (
            <div className="lista">
              {r.fixas.map(({ fixa, pago, quitada }) => (
                <ItemLista
                  key={fixa.id}
                  Icone={Receipt}
                  tom={quitada ? 'escuro' : 'claro'}
                  titulo={fixa.nome}
                  subtitulo={quitada ? 'Pago' : pago > 0 ? `Pago ${formatarReaisCurto(pago)}` : 'Pendente'}
                  meio="Fixa"
                  valor={`-${formatarReaisCurto(fixa.valor)}`}
                  aoClicar={() => setDetalhe({ titulo: fixa.nome, fixaId: fixa.id })}
                />
              ))}
            </div>
          )}

          <h2 className="secao">Variáveis por categoria</h2>
          {r.porCategoria.length === 0 ? (
            <p className="texto-secundario">Nenhum gasto classificado neste mês.</p>
          ) : (
            <div className="lista">
              {r.porCategoria.map((c) => (
                <ItemLista
                  key={c.id}
                  Icone={Tag}
                  tom="medio"
                  titulo={c.nome}
                  subtitulo={`${qtdVariaveis(c.id)} lançamento${qtdVariaveis(c.id) === 1 ? '' : 's'}`}
                  meio={r.variaveis ? `${Math.round((c.total / r.variaveis) * 100)}%` : ''}
                  valor={`-${formatarReais(c.total)}`}
                  aoClicar={() => setDetalhe({ titulo: c.nome, categoriaId: c.id })}
                />
              ))}
            </div>
          )}
          {r.naoClassificado > 0 && (
            <Link to="/lancamentos" className="aviso-classificar">
              <strong>{formatarReais(r.naoClassificado)}</strong> ainda sem classificar
              <span>Classificar ›</span>
            </Link>
          )}
        </>
      )}

      {detalhe && doMes && (
        <DetalheFolha
          titulo={`${detalhe.titulo} · ${nomeDoMes(mes)}`}
          lancamentos={detalhe.entradas ? doMes.filter(ehEntrada).sort((a, b) => b.valor - a.valor) : saidasDoDestino(doMes, detalhe)}
          aoAbrir={setAberto}
          aoFechar={() => setDetalhe(null)}
        />
      )}
      {aberto && categorias && fixas && (
        <ClassificarFolha uid={uid} lancamento={aberto} categorias={categorias} fixas={fixas} pendentes={pendentes ?? []} aoFechar={() => setAberto(null)} />
      )}
    </Pagina>
  )
}

/** Os lançamentos que formam uma linha do resumo; tocar num deles abre a reclassificação. */
function DetalheFolha({
  titulo,
  lancamentos,
  aoAbrir,
  aoFechar,
}: {
  titulo: string
  lancamentos: Lancamento[]
  aoAbrir: (l: Lancamento) => void
  aoFechar: () => void
}) {
  const total = lancamentos.reduce((s, l) => s + l.valor, 0)
  return (
    <Folha titulo={titulo} aoFechar={aoFechar}>
      <p className="texto-secundario">
        {lancamentos.length === 0
          ? 'Nenhum lançamento neste mês.'
          : `${lancamentos.length} lançamento${lancamentos.length === 1 ? '' : 's'} · ${formatarComSinal(total)}. Toque num deles para ver ou reclassificar.`}
      </p>
      <div className="lista">
        {lancamentos.map((l) => (
          <ItemLista
            key={l.id}
            Icone={l.valor > 0 ? TrendingUp : classificado(l) ? TrendingDown : CircleHelp}
            tom="escuro"
            titulo={l.descricao}
            subtitulo={diaMes(l.data)}
            valor={formatarComSinal(l.valor)}
            aoClicar={() => aoAbrir(l)}
            daMae={l.perfil === 'mae'}
          />
        ))}
      </div>
    </Folha>
  )
}
