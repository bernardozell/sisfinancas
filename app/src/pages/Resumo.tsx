import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Carregando, SeletorMes, SeletorPerfil, Topo } from '../components/Controles'
import { useCategorias, useFixas, useLancamentosDoMes, useNaoClassificados } from '../dados'
import { doPerfil, resumirMes } from '../financas'
import { formatarReais, formatarReaisCurto, mesAtual } from '../formatacao'
import { usePerfil } from '../perfil'
import { useUid } from '../useAuth'

export function Resumo() {
  const uid = useUid()
  const { perfil } = usePerfil()
  const [mes, setMes] = useState(mesAtual())
  const lancamentos = useLancamentosDoMes(uid, mes)
  const categorias = useCategorias(uid)
  const fixas = useFixas(uid)
  const pendentes = useNaoClassificados(uid)

  const carregando = !lancamentos || !categorias || !fixas
  const r = carregando ? null : resumirMes(doPerfil(lancamentos, perfil), categorias, doPerfil(fixas, perfil))
  const aClassificar = doPerfil(pendentes ?? [], perfil).length

  return (
    <section className="pagina">
      <Topo titulo="Resumo" />
      <SeletorPerfil />
      <SeletorMes mes={mes} aoMudar={setMes} />

      {!r ? (
        <Carregando />
      ) : (
        <>
          {aClassificar > 0 && (
            <Link to="/lancamentos" className="aviso-classificar">
              <strong>{aClassificar}</strong> {aClassificar === 1 ? 'lançamento espera' : 'lançamentos esperam'} classificação
              <span>Classificar ›</span>
            </Link>
          )}

          <div className="totais">
            <div className="total">
              <span>Despesa fixa mensal</span>
              <strong className="cor-fixa">{formatarReais(r.fixasPrevistas)}</strong>
              <small>{formatarReaisCurto(r.fixasPagas)} pago</small>
            </div>
            <div className="total">
              <span>Despesa variável</span>
              <strong className="cor-variavel">{formatarReais(r.variaveis)}</strong>
              {r.naoClassificado > 0 && <small>+ {formatarReaisCurto(r.naoClassificado)} sem classificar</small>}
            </div>
            <div className="total total-grande">
              <span>Despesa total do mês</span>
              <strong className="cor-total">{formatarReais(r.total)}</strong>
            </div>
          </div>

          <h2 className="secao">Variáveis por categoria</h2>
          {r.porCategoria.length === 0 ? (
            <p className="texto-secundario">Nenhum gasto classificado neste mês.</p>
          ) : (
            <ul className="cartoes">
              {r.porCategoria.map((c) => (
                <li key={c.id} className="cartao linha">
                  <span>{c.nome}</span>
                  <strong>{formatarReais(c.total)}</strong>
                </li>
              ))}
            </ul>
          )}

          <h2 className="secao">Despesas fixas</h2>
          {r.fixas.length === 0 ? (
            <p className="texto-secundario">
              Nenhuma despesa fixa cadastrada. <Link to="/fixas">Cadastrar</Link>
            </p>
          ) : (
            <ul className="cartoes">
              {r.fixas.map(({ fixa, pago, quitada }) => (
                <li key={fixa.id} className="cartao linha">
                  <span className={quitada ? 'status status-ok' : 'status'} aria-label={quitada ? 'Pago' : 'Pendente'}>
                    {quitada && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className="grow">{fixa.nome}</span>
                  <span className="valor-fixa">
                    {pago > 0 && pago !== fixa.valor ? `${formatarReaisCurto(pago)} / ` : ''}
                    {formatarReaisCurto(fixa.valor)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
