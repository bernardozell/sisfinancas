import { ArrowLeft, Bell, TrendingDown } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Carregando, ItemLista, Pagina, SeletorMes, SeletorPerfil } from '../components/Controles'
import { useCategorias, useFixas, useLancamentosDoMes, useNaoClassificados } from '../dados'
import { GraficoSemanas } from '../components/GraficoSemanas'
import { doPerfil, porSemana } from '../financas'
import { formatarComSinal, mesAtual, diaMes } from '../formatacao'
import { usePerfil } from '../perfil'
import { useUid } from '../useAuth'
import { useCiclo } from '../useCiclo'

export function Analise() {
  const uid = useUid()
  const voltar = useNavigate()
  const { perfil } = usePerfil()
  const { inicio } = useCiclo()
  const [mes, setMes] = useState(mesAtual(inicio))
  const lancamentos = useLancamentosDoMes(uid, mes, inicio)
  const categorias = useCategorias(uid)
  const fixas = useFixas(uid)
  const aClassificar = doPerfil(useNaoClassificados(uid) ?? [], perfil).length

  const doMes = lancamentos && doPerfil(lancamentos, perfil)
  const nomes = new Map([...(categorias ?? []).map((c) => [c.id, c.nome] as const), ...(fixas ?? []).map((f) => [f.id, f.nome] as const)])
  const maiores = (doMes ?? [])
    .filter((l) => l.valor < 0)
    .sort((a, b) => a.valor - b.valor)
    .slice(0, 5)

  const cabecalho = (
    <div className="topo-linha">
      <button className="topo-botao" aria-label="Voltar" onClick={() => voltar(-1)}>
        <ArrowLeft size={22} />
      </button>
      <h1 className="topo-titulo-central">Análise</h1>
      <Link to="/lancamentos" className="sino" aria-label="Lançamentos">
        <Bell size={20} />
        {aClassificar > 0 && <span className="selo">{aClassificar > 99 ? '99+' : aClassificar}</span>}
      </Link>
    </div>
  )

  return (
    <Pagina cabecalho={cabecalho}>
      <SeletorPerfil />
      <SeletorMes mes={mes} aoMudar={setMes} />
      {!doMes ? (
        <Carregando />
      ) : (
        <>
          <GraficoSemanas semanas={porSemana(doMes, mes, inicio)} />
          <h2 className="secao">Maiores gastos do mês</h2>
          {maiores.length === 0 ? (
            <p className="texto-secundario">Nenhum gasto neste mês.</p>
          ) : (
            <div className="lista">
              {maiores.map((l) => (
                <ItemLista
                  key={l.id}
                  Icone={TrendingDown}
                  tom={l.categoriaId || l.fixaId ? 'escuro' : 'claro'}
                  titulo={l.descricao}
                  subtitulo={diaMes(l.data)}
                  meio={nomes.get(l.categoriaId ?? l.fixaId ?? '') ?? '—'}
                  valor={formatarComSinal(l.valor)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </Pagina>
  )
}
