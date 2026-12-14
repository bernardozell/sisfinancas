import { Plus, Receipt } from 'lucide-react'
import { useState } from 'react'
import { Carregando, Folha, ItemLista, Pagina, SeletorPerfil, Vazio } from '../components/Controles'
import { atualizarFixa, criarFixa, criarVarios, excluirFixa, useFixas, useRegras } from '../dados'
import { doPerfil, MODELO_FIXAS, NOME_PERFIL, type Fixa, type Perfil, type Regra } from '../financas'
import { formatarReais, formatarReaisCurto, lerReais, paraCampo } from '../formatacao'
import { usePerfil } from '../perfil'
import { useUid } from '../useAuth'

export function Fixas() {
  const uid = useUid()
  const { perfil } = usePerfil()
  const fixas = useFixas(uid)
  const regras = useRegras(uid) ?? []
  const [editando, setEditando] = useState<Fixa | 'nova' | null>(null)
  const perfilAtivo: Perfil = perfil

  const lista = fixas && doPerfil(fixas, perfil)
  const total = (lista ?? []).filter((f) => f.ativa).reduce((s, f) => s + f.valor, 0)

  return (
    <Pagina
      titulo="Despesas fixas"
      acao={
        <button className="topo-botao" aria-label="Nova despesa fixa" onClick={() => setEditando('nova')}>
          <Plus size={22} />
        </button>
      }
    >
      <SeletorPerfil />
      {!lista ? (
        <Carregando />
      ) : lista.length === 0 ? (
        <Vazio titulo="Nenhuma despesa fixa" texto="Cadastre as contas que se repetem todo mês: condomínio, energia, plano de saúde…">
          <button className="botao-secundario" onClick={() => criarVarios(uid, 'fixas', MODELO_FIXAS.map((f) => ({ ...f, perfil: perfilAtivo, ativa: true })))}>
            Carregar as da planilha ({NOME_PERFIL[perfilAtivo]})
          </button>
        </Vazio>
      ) : (
        <>
          <p className="texto-secundario centro">
            Previsto por mês: <strong>{formatarReais(total)}</strong>
          </p>
          <div className="lista">
            {lista.map((f) => (
              <ItemLista
                key={f.id}
                Icone={Receipt}
                tom={f.ativa ? 'escuro' : 'claro'}
                titulo={f.nome}
                subtitulo={f.ativa ? undefined : 'Inativa'}
                meio="Mensal"
                valor={`-${formatarReaisCurto(f.valor)}`}
                aoClicar={() => setEditando(f)}
              />
            ))}
          </div>
        </>
      )}
      {editando && <FormFixa uid={uid} regras={regras} fixa={editando === 'nova' ? null : editando} perfilInicial={perfilAtivo} aoFechar={() => setEditando(null)} />}
    </Pagina>
  )
}

function FormFixa({ uid, regras, fixa, perfilInicial, aoFechar }: { uid: string; regras: Regra[]; fixa: Fixa | null; perfilInicial: Perfil; aoFechar: () => void }) {
  const [nome, setNome] = useState(fixa?.nome ?? '')
  const [valorTexto, setValorTexto] = useState(fixa ? paraCampo(fixa.valor) : '')
  const [perfil, setPerfil] = useState<Perfil>(fixa?.perfil ?? perfilInicial)
  const [ativa, setAtiva] = useState(fixa?.ativa ?? true)
  const centavos = lerReais(valorTexto)

  const salvar = async () => {
    if (centavos === null) return
    const dados = { nome: nome.trim(), valor: centavos, perfil, ativa }
    await (fixa ? atualizarFixa(uid, fixa.id, dados) : criarFixa(uid, dados))
    aoFechar()
  }
  const excluir = async () => {
    if (!fixa || !window.confirm(`Excluir "${fixa.nome}"? Os lançamentos já classificados nela ficam sem classificação.`)) return
    await excluirFixa(uid, fixa.id, regras)
    aoFechar()
  }

  return (
    <Folha titulo={fixa ? 'Editar despesa fixa' : 'Nova despesa fixa'} aoFechar={aoFechar}>
      <input className="campo" placeholder="Nome (ex.: Condomínio)" value={nome} onChange={(e) => setNome(e.target.value)} />
      <input className="campo" inputMode="decimal" placeholder="Valor mensal (R$)" value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} />
      <div className="segmentado">
        {(['eu', 'mae'] as const).map((p) => (
          <button key={p} className={perfil === p ? 'ativo' : ''} onClick={() => setPerfil(p)}>
            {NOME_PERFIL[p]}
          </button>
        ))}
      </div>
      <label className="opcao">
        <input type="checkbox" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} />
        Ativa (entra no total do mês)
      </label>
      <button className="botao-primario" disabled={!nome.trim() || centavos === null} onClick={salvar}>
        Salvar
      </button>
      {fixa && (
        <button className="botao-perigo" onClick={excluir}>
          Excluir
        </button>
      )}
    </Folha>
  )
}
