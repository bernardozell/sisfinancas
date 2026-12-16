import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Carregando, Pagina } from '../components/Controles'
import { criarCategoria, criarVarios, excluirCategoria, excluirRegra, renomearCategoria, useCategorias, useFixas, useRegras } from '../dados'
import { auth } from '../firebase'
import { MODELO_CATEGORIAS } from '../financas'
import { useAuth, useUid } from '../useAuth'
import { useCiclo } from '../useCiclo'

export function Ajustes() {
  const uid = useUid()
  const { sair } = useAuth()
  const { inicio, definirInicio } = useCiclo()
  const categorias = useCategorias(uid)
  const regras = useRegras(uid)
  const fixas = useFixas(uid)
  const [nova, setNova] = useState('')

  if (!categorias || !regras || !fixas) return <Carregando />
  const nomeDe = new Map([...categorias.map((c) => [c.id, c.nome] as const), ...fixas.map((f) => [f.id, f.nome] as const)])

  const adicionar = async () => {
    if (!nova.trim()) return
    await criarCategoria(uid, nova)
    setNova('')
  }
  const renomear = async (id: string, atual: string) => {
    const nome = window.prompt('Novo nome da categoria', atual)
    if (nome?.trim()) await renomearCategoria(uid, id, nome)
  }
  const remover = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir a categoria "${nome}"? Os lançamentos dela voltam para "sem classificação".`)) return
    await excluirCategoria(uid, id, regras)
  }

  return (
    <Pagina titulo="Ajustes">
      <h2 className="secao">Mês financeiro</h2>
      <label className="cartao linha" htmlFor="dia-inicio">
        <span className="grow">O mês começa no dia</span>
        <select id="dia-inicio" className="campo campo-curto" value={inicio} onChange={(e) => definirInicio(Number(e.target.value))}>
          {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <p className="texto-secundario">
        {inicio === 1
          ? 'O mês vai do dia 1 ao último dia, como no calendário.'
          : `Cada mês vai do dia ${inicio} ao dia ${inicio - 1} do mês seguinte e leva o nome do mês em que começa. Use o dia em que a sua renda cai, para o salário e as compras do cartão ficarem no mesmo ciclo.`}
      </p>

      <h2 className="secao">Categorias (despesas variáveis)</h2>
      {categorias.length === 0 && (
        <button className="botao-secundario" onClick={() => criarVarios(uid, 'categorias', MODELO_CATEGORIAS.map((nome) => ({ nome })))}>
          Carregar as sugeridas (Lazer, Alimentação, Moradia, Saúde, Diversos)
        </button>
      )}
      <ul className="cartoes">
        {categorias.map((c) => (
          <li key={c.id} className="cartao linha">
            <button className="grow texto-botao" onClick={() => renomear(c.id, c.nome)}>
              {c.nome}
            </button>
            <button className="icone-botao" aria-label={`Excluir ${c.nome}`} onClick={() => remover(c.id, c.nome)}>
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>
      <div className="duas-colunas">
        <input className="campo" placeholder="Nova categoria" value={nova} onChange={(e) => setNova(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && adicionar()} />
        <button className="botao-secundario" onClick={adicionar} disabled={!nova.trim()}>
          Adicionar
        </button>
      </div>

      <h2 className="secao">Regras de classificação</h2>
      {regras.length === 0 ? (
        <p className="texto-secundario">Ao classificar um lançamento, marque "Lembrar para os próximos" e a regra aparece aqui.</p>
      ) : (
        <ul className="cartoes">
          {regras.map((r) => (
            <li key={r.id} className="cartao linha">
              <span className="grow">
                <strong>{r.padrao}</strong>
                <small className="texto-secundario"> → {nomeDe.get(r.categoriaId ?? r.fixaId ?? '') ?? 'removida'}</small>
              </span>
              <button className="icone-botao" aria-label={`Excluir regra ${r.padrao}`} onClick={() => excluirRegra(uid, r.id)}>
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className="secao">Conta</h2>
      <p className="texto-secundario">{auth.currentUser?.email}</p>
      <button className="botao-secundario" onClick={sair}>
        Sair
      </button>
      <p className="texto-secundario centro versao">Versão {__VERSAO__}</p>
    </Pagina>
  )
}
