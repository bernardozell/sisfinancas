import { aplicarAtualizacao, useAtualizacaoDisponivel } from '../atualizacao'

/** Aviso flutuante acima da barra de abas quando há versão nova do app. */
export function AvisoAtualizacao() {
  if (!useAtualizacaoDisponivel()) return null
  return (
    <div className="aviso-atualizacao" role="status">
      <span>Nova versão disponível</span>
      <button onClick={aplicarAtualizacao}>Atualizar</button>
    </div>
  )
}
