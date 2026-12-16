import { CheckCircle2, FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ErroApi, importarExtrato, type ResultadoImportacao } from '../api'
import { Pagina } from '../components/Controles'
import { usePerfil } from '../perfil'

export function Importar() {
  const entrada = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null)
  // De quem é a conta do extrato: segue o perfil em foco (e a escolha aqui muda o perfil e as cores do app).
  const { perfil, definir } = usePerfil()

  const aoEscolher = async (arquivo: File | undefined) => {
    if (!arquivo) return
    setEnviando(true)
    setErro('')
    setResultado(null)
    try {
      setResultado(await importarExtrato(perfil, arquivo))
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível importar o extrato.')
    } finally {
      setEnviando(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  return (
    <Pagina titulo="Importar extrato">
      <p className="texto-secundario">
        Exporte o extrato (ou a fatura) no app do banco em <strong>OFX</strong> ou <strong>CSV</strong> e envie aqui. O que já foi importado
        antes é ignorado, então pode enviar períodos que se sobrepõem. Só as saídas entram; entradas de dinheiro você lança à mão.
      </p>
      <h2 className="secao">De quem é este extrato?</h2>
      <div className="segmentado" role="radiogroup" aria-label="De quem é este extrato">
        <button role="radio" aria-checked={perfil === 'eu'} className={perfil === 'eu' ? 'ativo' : ''} onClick={() => definir('eu')}>
          Minha conta
        </button>
        <button role="radio" aria-checked={perfil === 'mae'} className={perfil === 'mae' ? 'ativo' : ''} onClick={() => definir('mae')}>
          Conta da mãe
        </button>
      </div>
      <p className="texto-secundario">
        {perfil === 'mae'
          ? 'Os lançamentos entram no perfil Mãe e aparecem em marrom nas listas.'
          : <>Os lançamentos entram no seu perfil. Compras da sua mãe feitas no seu cartão: marque <strong>Despesa da mãe</strong> ao classificar.</>}
      </p>

      <input ref={entrada} type="file" accept=".ofx,.csv,.txt,text/csv" hidden onChange={(e) => aoEscolher(e.target.files?.[0])} />
      <button className="botao-primario botao-icone" disabled={enviando} onClick={() => entrada.current?.click()}>
        <FileUp size={20} />
        {enviando ? 'Importando…' : 'Escolher arquivo'}
      </button>
      {erro && <p className="erro">{erro}</p>}

      {resultado && (
        <div className="resultado">
          <CheckCircle2 size={28} />
          <strong>
            {resultado.novos} novos lançamentos {perfil === 'mae' ? 'da mãe' : 'seus'}
          </strong>
          <ul>
            <li>{resultado.lidos} linhas lidas ({resultado.periodo.de.split('-').reverse().join('/')} a {resultado.periodo.ate.split('-').reverse().join('/')})</li>
            <li>{resultado.duplicados} já existiam</li>
            {!!resultado.perfilCorrigido && <li>{resultado.perfilCorrigido} já existiam no outro perfil e passaram para este (não duplicaram)</li>}
            {!!resultado.descricoesAtualizadas && <li>{resultado.descricoesAtualizadas} descrições completadas (ex.: nome de quem recebeu o Pix)</li>}
            {!!resultado.entradasIgnoradas && <li>{resultado.entradasIgnoradas} entradas ignoradas (lance as entradas à mão)</li>}
            <li>{resultado.classificados} classificados pelas regras</li>
            <li>{resultado.naoClassificados} esperando você classificar</li>
          </ul>
          {resultado.naoClassificados > 0 && (
            <Link className="botao-secundario" to="/lancamentos">
              Classificar agora
            </Link>
          )}
        </div>
      )}
    </Pagina>
  )
}
