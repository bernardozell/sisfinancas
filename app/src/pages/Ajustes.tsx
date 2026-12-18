import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Carregando, Pagina } from '../components/Controles'
import { criarCategoria, criarVarios, excluirCategoria, excluirRegra, renomearCategoria, useCategorias, useFixas, useRegras } from '../dados'
import { auth } from '../firebase'
import { MODELO_CATEGORIAS } from '../financas'
import { diaMes, periodoDoMes } from '../formatacao'
import { useAuth } from '../useAuth'
import { useCiclo } from '../useCiclo'
import { useEspaco } from '../perfil'

export function Ajustes() {
  const esp = useEspaco()
  const { sair } = useAuth()
  const { cal, definirFechamento } = useCiclo()
  const categorias = useCategorias(esp)
  const regras = useRegras(esp)
  const fixas = useFixas(esp)
  const [nova, setNova] = useState('')

  if (!categorias || !regras || !fixas) return <Carregando />
  const nomeDe = new Map([...categorias.map((c) => [c.id, c.nome] as const), ...fixas.map((f) => [f.id, f.nome] as const)])

  const adicionar = async () => {
    if (!nova.trim()) return
    await criarCategoria(esp, nova)
    setNova('')
  }
  const renomear = async (id: string, atual: string) => {
    const nome = window.prompt('Novo nome da categoria', atual)
    if (nome?.trim()) await renomearCategoria(esp, id, nome)
  }
  const remover = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir a categoria "${nome}"? Os lançamentos dela voltam para "sem classificação".`)) return
    await excluirCategoria(esp, id, regras)
  }

  return (
    <Pagina titulo="Ajustes">
      <h2 className="secao">Mês financeiro</h2>
      <div className="cartao linha">
        <label className="grow" htmlFor="dia-fechamento">
          Fechamento padrão do cartão: dia
        </label>
        <select id="dia-fechamento" className="campo campo-curto" value={cal.fechamento} onChange={(e) => definirFechamento(Number(e.target.value))}>
          {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <p className="texto-secundario">
        O mês financeiro leva o nome do mês em que <strong>termina</strong>: com fechamento no dia {cal.fechamento}, dezembro vai de {diaMes(periodoDoMes('2026-12', cal)[0])} a{' '}
        {diaMes(periodoDoMes('2026-12', cal)[1])}. Cada mês começa no dia seguinte ao fim do anterior. Para ajustar um mês específico (o fechamento muda entre os dias 21 e 25), toque no nome do mês no seletor, em
        Resumo ou Lançamentos, e informe o dia exato em que ele começou e terminou.
      </p>

      <h2 className="secao">Categorias (despesas variáveis)</h2>
      {categorias.length === 0 && (
        <button className="botao-secundario" onClick={() => criarVarios(esp, 'categorias', MODELO_CATEGORIAS.map((nome) => ({ nome })))}>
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
              <button className="icone-botao" aria-label={`Excluir regra ${r.padrao}`} onClick={() => excluirRegra(esp, r.id)}>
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
