import { Bell, ChevronRight, CircleCheck, CircleHelp, Receipt, Tag, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Anel, Carregando, Folha, ItemLista, Pagina, SeletorMes, Saudacao } from '../components/Controles'
import { criarLancamentoManual, useCategorias, useFixas, useLancamentosDoMes, useNaoClassificados } from '../dados'
import { classificado, ehEntrada, fracaoClassificada, resumirMes, saidasDoDestino, type Lancamento } from '../financas'
import { diaMes, formatarComSinal, formatarReais, formatarReaisCurto, hojeIso, mesAtual, nomeDoMes, periodoDoMes } from '../formatacao'
import { ClassificarFolha } from './Lancamentos'
import { useEspaco } from '../perfil'
import { useCiclo } from '../useCiclo'

const saudacao = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function Resumo() {
  const esp = useEspaco()
  const { cal } = useCiclo()
  const [mes, setMes] = useState(mesAtual(cal))
  const lancamentos = useLancamentosDoMes(esp, mes, cal)
  const categorias = useCategorias(esp)
  const fixas = useFixas(esp)
  const pendentes = useNaoClassificados(esp)
  // Linha do resumo aberta (categoria ou fixa) e lançamento aberto para reclassificar.
  const [detalhe, setDetalhe] = useState<{ titulo: string; categoriaId?: string; fixaId?: string; entradas?: boolean } | null>(null)
  const [aberto, setAberto] = useState<Lancamento | null>(null)

  const doMes = lancamentos
  const r = doMes && categorias && fixas ? resumirMes(doMes, categorias, fixas) : null
  const aClassificar = (pendentes ?? []).length

  // Saldo do mês: entradas menos a despesa total. A barra mostra quanto das entradas ainda sobra.
  const saldo = r ? r.entradas - r.total : 0
  const pct = r && r.entradas > 0 ? Math.round((Math.max(saldo, 0) / r.entradas) * 100) : 0
  const [marcando, setMarcando] = useState(false)

  // "Marcar como paga": lança à mão o que falta da fixa, já classificado nela. A data é hoje,
  // ou o limite mais próximo do mês financeiro aberto (para não cair em outro mês).
  const fixaAberta = detalhe?.fixaId ? r?.fixas.find((f) => f.fixa.id === detalhe.fixaId) : undefined
  const marcarComoPaga = async () => {
    if (!fixaAberta) return
    const falta = fixaAberta.fixa.valor - fixaAberta.pago
    if (falta <= 0) return
    const [inicio, fim] = periodoDoMes(mes, cal)
    const hoje = hojeIso()
    const data = hoje < inicio ? inicio : hoje > fim ? fim : hoje
    setMarcando(true)
    try {
      await criarLancamentoManual(esp, { data, descricao: `${fixaAberta.fixa.nome} (paga à mão)`, valor: -falta, categoriaId: null, fixaId: fixaAberta.fixa.id })
    } catch {
      window.alert('Não foi possível marcar agora. Tente de novo.')
    } finally {
      setMarcando(false)
    }
  }
  const qtdVariaveis = (id: string) => (doMes ?? []).filter((l) => l.categoriaId === id && !l.fixaId).length

  const cabecalho = (
    <>
      <div className="topo-linha">
        <div className="saudacao">
          <Saudacao />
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
      <div className="progresso" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Parte das entradas que sobra no mês">
        <span className="progresso-valor" style={{ width: `${Math.max(pct, 14)}%` }}>
          {pct}%
        </span>
        <span className="progresso-meta">{r ? `Saldo ${formatarComSinal(saldo)}` : ''}</span>
      </div>
      <p className="mensagem">
        <Wallet size={16} />
        {!r ? 'Saldo do mês' : r.entradas === 0 ? 'Lance suas entradas para ver o saldo do mês' : saldo < 0 ? 'Despesas acima das entradas do mês' : `Sobram ${pct}% das entradas do mês`}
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
          acao={
            fixaAberta && !fixaAberta.quitada ? (
              <button className="botao-primario" disabled={marcando} onClick={marcarComoPaga}>
                <CircleCheck size={18} />
                {marcando
                  ? 'Marcando…'
                  : fixaAberta.pago > 0
                    ? `Marcar como paga (falta ${formatarReais(fixaAberta.fixa.valor - fixaAberta.pago)})`
                    : `Marcar como paga (${formatarReais(fixaAberta.fixa.valor)})`}
              </button>
            ) : fixaAberta?.quitada ? (
              <p className="texto-secundario">Paga. Para desmarcar, toque no lançamento e exclua.</p>
            ) : null
          }
        />
      )}
      {aberto && categorias && fixas && (
        <ClassificarFolha esp={esp} lancamento={aberto} categorias={categorias} fixas={fixas} pendentes={pendentes ?? []} aoFechar={() => setAberto(null)} />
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
  acao,
}: {
  titulo: string
  lancamentos: Lancamento[]
  aoAbrir: (l: Lancamento) => void
  aoFechar: () => void
  acao?: ReactNode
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
          />
        ))}
      </div>
      {acao && <div className="acao-folha">{acao}</div>}
    </Folha>
  )
}
