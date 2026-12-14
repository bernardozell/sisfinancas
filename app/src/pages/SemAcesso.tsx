import { useAuth } from '../useAuth'

export function SemAcesso() {
  const auth = useAuth()
  const email = auth.status === 'nao-autorizado' ? auth.user.email : ''

  return (
    <div className="tela-centro">
      <h1>Acesso não autorizado</h1>
      <p className="texto-secundario">
        A conta <strong>{email}</strong> não tem acesso ao Finanças.
      </p>
      <button className="botao-secundario" onClick={auth.sair}>
        Sair e usar outra conta
      </button>
    </div>
  )
}
