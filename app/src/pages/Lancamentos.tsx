import { CircleCheck, CircleHelp, Circle, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Carregando, Folha, ItemLista, Pagina, SeletorMes, Vazio } from '../components/Controles'
import {
  classificarLancamento,
  criarCategoria,
  criarLancamentoManual,
  criarRegraEAplicar,
  excluirLancamento,
  excluirLancamentos,
  useCategorias,
  useFixas,
  useLancamentosDoMes,
  useNaoClassificados,
} from '../dados'
import { classificado, sugerirPadrao, type Categoria, type Fixa, type Lancamento, type Perfil } from '../financas'
import { diaMes, formatarComSinal, formatarReais, hojeIso, lerReais, mesAtual, normalizar } from '../formatacao'
import { usePerfil } from '../perfil'
import { useUid } from '../useAuth'
import { useCiclo } from '../useCiclo'

export function Lancamentos() {
  const uid = useUid()
  const [aba, setAba] = useState<'pendentes' | 'mes'>('pendentes')
  const { cal } = useCiclo()
  const [mes, setMes] = useState(mesAtual(cal))
  const [aberto, setAberto] = useState<Lancamento | null>(null)
  const [novo, setNovo] = useState(false)
  // Modo de seleção (excluir vários): null = desligado.
  const [selecao, setSelecao] = useState<Set<string> | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  const pendentes = useNaoClassificados(uid)
  const doMes = useLancamentosDoMes(uid, mes, cal)
  const categorias = useCategorias(uid)
  const fixas = useFixas(uid)

  const lista = aba === 'pendentes' ? pendentes : doMes
  // Seus e da mãe na mesma lista: os dela aparecem em marrom (ItemLista daMae).
  const filtrada = lista
  const nomes = new Map([...(categorias ?? []).map((c) => [c.id, c.nome] as const), ...(fixas ?? []).map((f) => [f.id, f.nome] as const)])
  const qtdPendentes = (pendentes ?? []).length

  const alternar = (id: string) =>
    setSelecao((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const visiveis = filtrada ?? []
  const todosMarcados = !!selecao && visiveis.length > 0 && visiveis.every((l) => selecao.has(l.id))
  const excluirSelecionados = async () => {
    if (!selecao?.size) return
    const n = selecao.size
    if (!window.confirm(`Excluir ${n} lançamento${n === 1 ? '' : 's'}? Reimportar o extrato não os traz de volta.`)) return
    setExcluindo(true)
    try {
      await excluirLancamentos(uid, [...selecao])
      setSelecao(null)
    } catch {
      window.alert('Não foi possível excluir agora. Tente de novo.')
    } finally {
      setExcluindo(false)
    }
  }
  const mudarAba = (a: 'pendentes' | 'mes') => {
    setAba(a)
    setSelecao(null)
  }

  return (
    <Pagina
      titulo="Lançamentos"
      acao={
        <button className="topo-botao" aria-label="Novo lançamento (gasto ou entrada)" onClick={() => setNovo(true)}>
          <Plus size={22} />
        </button>
      }
    >
      <div className="linha-legenda">
        <p className="texto-secundario legenda-mae">
          <span className="ponto-mae" aria-hidden /> Da mãe em marrom
        </p>
        {selecao ? (
          <span className="acoes-selecao">
            <button className="botao-texto" onClick={() => setSelecao(todosMarcados ? new Set() : new Set(visiveis.map((l) => l.id)))}>
              {todosMarcados ? 'Nenhum' : 'Todos'}
            </button>
            <button className="botao-texto" onClick={() => setSelecao(null)}>
              Cancelar
            </button>
          </span>
        ) : (
          visiveis.length > 0 && (
            <button className="botao-texto" onClick={() => setSelecao(new Set())}>
              Selecionar
            </button>
          )
        )}
      </div>
      <div className="segmentado">
        <button className={aba === 'pendentes' ? 'ativo' : ''} onClick={() => mudarAba('pendentes')}>
          Para classificar{qtdPendentes > 0 ? ` (${qtdPendentes})` : ''}
        </button>
        <button className={aba === 'mes' ? 'ativo' : ''} onClick={() => mudarAba('mes')}>
          Do mês
        </button>
      </div>
      {aba === 'mes' && (
        <SeletorMes
          mes={mes}
          aoMudar={(m) => {
            setMes(m)
            setSelecao(null)
          }}
        />
      )}

      {!filtrada || !categorias || !fixas ? (
        <Carregando />
      ) : filtrada.length === 0 ? (
        <Vazio
          titulo={aba === 'pendentes' ? 'Tudo classificado' : 'Nenhum lançamento neste mês'}
          texto={aba === 'pendentes' ? 'Importe um extrato para trazer novos lançamentos.' : undefined}
        />
      ) : (
        <div className="lista">
          {filtrada.map((l) => (
            <ItemLista
              key={l.id}
              Icone={selecao ? (selecao.has(l.id) ? CircleCheck : Circle) : l.valor > 0 ? TrendingUp : classificado(l) ? TrendingDown : CircleHelp}
              tom={selecao ? (selecao.has(l.id) ? 'escuro' : 'claro') : l.valor > 0 ? 'medio' : classificado(l) ? 'escuro' : 'claro'}
              titulo={l.descricao}
              subtitulo={diaMes(l.data)}
              meio={l.valor > 0 ? 'Entrada' : classificado(l) ? (nomes.get(l.categoriaId ?? l.fixaId ?? '') ?? 'Removida') : 'Classificar'}
              valor={formatarComSinal(l.valor)}
              aoClicar={() => (selecao ? alternar(l.id) : setAberto(l))}
              daMae={l.perfil === 'mae'}
              selecionado={selecao?.has(l.id)}
            />
          ))}
        </div>
      )}
      {selecao && <div className="espaco-barra" aria-hidden />}
      {selecao && (
        <div className="barra-selecao">
          <button className="botao-perigo-cheio" disabled={selecao.size === 0 || excluindo} onClick={excluirSelecionados}>
            <Trash2 size={18} />
            {excluindo ? 'Excluindo…' : selecao.size ? `Excluir ${selecao.size} selecionado${selecao.size === 1 ? '' : 's'}` : 'Toque nos lançamentos para marcar'}
          </button>
        </div>
      )}

      {aberto && categorias && fixas && (
        <ClassificarFolha uid={uid} lancamento={aberto} categorias={categorias} fixas={fixas} pendentes={pendentes ?? []} aoFechar={() => setAberto(null)} />
      )}
      {novo && categorias && fixas && <NovoLancamentoFolha uid={uid} categorias={categorias} fixas={fixas} aoFechar={() => setNovo(false)} />}
    </Pagina>
  )
}

/** Escolha do destino: uma categoria (despesa variável) ou uma despesa fixa. */
function EscolhaDestino({
  categorias,
  fixas,
  perfil,
  valor,
  aoMudar,
  novaCategoria,
  aoNovaCategoria,
}: {
  categorias: Categoria[]
  fixas: Fixa[]
  perfil: Perfil
  valor: string
  aoMudar: (v: string) => void
  novaCategoria: string
  aoNovaCategoria: (v: string) => void
}) {
  return (
    <>
      <h3 className="rotulo">Despesa variável</h3>
      {categorias.length === 0 && <p className="texto-secundario">Nenhuma categoria ainda: crie uma abaixo ou carregue as sugeridas em Ajustes.</p>}
      <div className="chips">
        {categorias.map((c) => (
          <button key={c.id} className={valor === `c:${c.id}` ? 'chip ativo' : 'chip'} onClick={() => aoMudar(`c:${c.id}`)}>
            {c.nome}
          </button>
        ))}
      </div>
      <input
        className="campo"
        placeholder="Ou crie uma categoria nova"
        value={novaCategoria}
        onChange={(e) => {
          aoNovaCategoria(e.target.value)
          if (e.target.value) aoMudar('')
        }}
      />
      <h3 className="rotulo">Despesa fixa</h3>
      <div className="chips">
        {fixas
          .filter((f) => f.ativa && f.perfil === perfil)
          .map((f) => (
            <button key={f.id} className={valor === `f:${f.id}` ? 'chip ativo' : 'chip'} onClick={() => aoMudar(`f:${f.id}`)}>
              {f.nome}
            </button>
          ))}
        {!fixas.some((f) => f.ativa && f.perfil === perfil) && <span className="texto-secundario">Nenhuma fixa cadastrada para este perfil.</span>}
      </div>
    </>
  )
}

export function ClassificarFolha({
  uid,
  lancamento,
  categorias,
  fixas,
  pendentes,
  aoFechar,
}: {
  uid: string
  lancamento: Lancamento
  categorias: Categoria[]
  fixas: Fixa[]
  pendentes: Lancamento[]
  aoFechar: () => void
}) {
  const atual = lancamento.categoriaId ? `c:${lancamento.categoriaId}` : lancamento.fixaId ? `f:${lancamento.fixaId}` : ''
  const [valor, setValor] = useState(atual)
  const [daMae, setDaMae] = useState(lancamento.perfil === 'mae')
  const [novaCategoria, setNovaCategoria] = useState('')
  // Entrada não tem categoria nem fixa: só se marca de quem é (ex.: Pix da conta da mãe → entrada da mãe).
  const ehEntrada = lancamento.valor > 0
  const [lembrar, setLembrar] = useState(!atual && !ehEntrada)
  const [padrao, setPadrao] = useState(sugerirPadrao(lancamento.descricao))
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const padraoValido = !lembrar || (!!normalizar(padrao) && normalizar(lancamento.descricao).includes(normalizar(padrao)))
  const escolheu = ehEntrada || !!valor || !!novaCategoria.trim()

  const salvar = async () => {
    setSalvando(true)
    setErro('')
    try {
      let categoriaId: string | null = valor.startsWith('c:') ? valor.slice(2) : null
      const fixaId = valor.startsWith('f:') ? valor.slice(2) : null
      if (novaCategoria.trim()) {
        const existente = categorias.find((c) => normalizar(c.nome) === normalizar(novaCategoria))
        categoriaId = existente?.id ?? (await criarCategoria(uid, novaCategoria))
      }
      const destino = { categoriaId, fixaId }
      await classificarLancamento(uid, lancamento.id, { ...destino, perfil: daMae ? 'mae' : 'eu' })
      if (lembrar) await criarRegraEAplicar(uid, padrao, destino, pendentes.filter((p) => p.id !== lancamento.id))
      aoFechar()
    } catch {
      setErro('Não foi possível salvar. Tente de novo.')
      setSalvando(false)
    }
  }

  const excluir = async () => {
    if (!window.confirm('Excluir este lançamento?')) return
    await excluirLancamento(uid, lancamento.id)
    aoFechar()
  }

  return (
    <Folha titulo={ehEntrada ? 'Entrada' : 'Classificar'} aoFechar={aoFechar}>
      <div className={daMae ? 'resumo-lancamento da-mae' : 'resumo-lancamento'}>
        <strong>{lancamento.descricao}</strong>
        <span className="texto-secundario">
          {diaMes(lancamento.data)} · {formatarReais(Math.abs(lancamento.valor))}
        </span>
      </div>
      {!ehEntrada && <EscolhaDestino
        categorias={categorias}
        fixas={fixas}
        perfil={daMae ? 'mae' : 'eu'}
        valor={valor}
        aoMudar={(v) => {
          setValor(v)
          if (v) setNovaCategoria('')
        }}
        novaCategoria={novaCategoria}
        aoNovaCategoria={setNovaCategoria}
      />}
      <label className="opcao">
        <input
          type="checkbox"
          checked={daMae}
          onChange={(e) => {
            setDaMae(e.target.checked)
            if (valor.startsWith('f:')) setValor('') // a fixa escolhida pode ser do outro perfil
          }}
        />
        {ehEntrada ? 'Entrada da mãe (dinheiro dela, não conta nas suas entradas)' : 'Despesa da mãe'}
      </label>
      {!ehEntrada && <label className="opcao">
        <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
        Lembrar para os próximos lançamentos
      </label>}
      {lembrar && (
        <>
          <input className="campo" value={padrao} onChange={(e) => setPadrao(e.target.value)} aria-label="Trecho da descrição" />
          <p className={padraoValido ? 'texto-secundario' : 'erro'}>
            {padraoValido
              ? 'Todo lançamento cuja descrição tiver este trecho será classificado assim.'
              : 'O trecho precisa aparecer na descrição do lançamento.'}
          </p>
        </>
      )}
      {erro && <p className="erro">{erro}</p>}
      <button className="botao-primario" disabled={!escolheu || !padraoValido || salvando} onClick={salvar}>
        Salvar
      </button>
      <button className="botao-perigo" onClick={excluir}>
        <Trash2 size={18} /> Excluir lançamento
      </button>
    </Folha>
  )
}

function NovoLancamentoFolha({ uid, categorias, fixas, aoFechar }: { uid: string; categorias: Categoria[]; fixas: Fixa[]; aoFechar: () => void }) {
  const { perfil: perfilGlobal } = usePerfil()
  const [daMae, setDaMae] = useState(perfilGlobal === 'mae')
  const perfil: Perfil = daMae ? 'mae' : 'eu'
  const [tipo, setTipo] = useState<'gasto' | 'entrada'>('gasto')
  const [descricao, setDescricao] = useState('')
  const [valorTexto, setValorTexto] = useState('')
  const [data, setData] = useState(hojeIso())
  const [valor, setValor] = useState('')
  const [novaCategoria, setNovaCategoria] = useState('')
  const [salvando, setSalvando] = useState(false)

  const centavos = lerReais(valorTexto)
  const ok = !!descricao.trim() && !!centavos && !!data

  const salvar = async () => {
    if (!centavos) return
    setSalvando(true)
    if (tipo === 'entrada') {
      // Entrada não é despesa: entra positiva e sem categoria nem fixa (nunca fica pendente).
      await criarLancamentoManual(uid, { perfil, data, descricao: descricao.trim(), valor: centavos, categoriaId: null, fixaId: null })
      aoFechar()
      return
    }
    let categoriaId: string | null = valor.startsWith('c:') ? valor.slice(2) : null
    if (novaCategoria.trim()) {
      categoriaId = categorias.find((c) => normalizar(c.nome) === normalizar(novaCategoria))?.id ?? (await criarCategoria(uid, novaCategoria))
    }
    await criarLancamentoManual(uid, {
      perfil,
      data,
      descricao: descricao.trim(),
      valor: -centavos,
      categoriaId,
      fixaId: valor.startsWith('f:') ? valor.slice(2) : null,
    })
    aoFechar()
  }

  return (
    <Folha titulo={tipo === 'entrada' ? 'Nova entrada' : 'Novo gasto'} aoFechar={aoFechar}>
      <div className="segmentado">
        {(['gasto', 'entrada'] as const).map((t) => (
          <button key={t} className={tipo === t ? 'ativo' : ''} onClick={() => setTipo(t)}>
            {t === 'gasto' ? 'Gasto' : 'Entrada'}
          </button>
        ))}
      </div>
      <label className="opcao">
        <input
          type="checkbox"
          checked={daMae}
          onChange={(e) => {
            setDaMae(e.target.checked)
            if (valor.startsWith('f:')) setValor('')
          }}
        />
        {tipo === 'entrada' ? 'Entrada da mãe' : 'Despesa da mãe'}
      </label>
      <input className="campo" placeholder={tipo === 'entrada' ? 'Descrição (ex.: Salário)' : 'Descrição'} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      <div className="duas-colunas">
        <input className="campo" inputMode="decimal" placeholder="Valor (R$)" value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} />
        <input className="campo" type="date" value={data} onChange={(e) => setData(e.target.value)} />
      </div>
      {tipo === 'gasto' && (
        <EscolhaDestino categorias={categorias} fixas={fixas} perfil={perfil} valor={valor} aoMudar={setValor} novaCategoria={novaCategoria} aoNovaCategoria={setNovaCategoria} />
      )}
      <button className="botao-primario" disabled={!ok || salvando} onClick={salvar}>
        Salvar
      </button>
    </Folha>
  )
}
