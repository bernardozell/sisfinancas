import { CheckCircle2, FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ErroApi, importarExtrato, type ResultadoImportacao } from '../api'
import { Pagina } from '../components/Controles'
import { useNomesPerfis, usePerfil } from '../perfil'

export function Importar() {
  const entrada = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null)
  // O extrato entra no espaço da pessoa em foco (troque em "Olá, …" no Resumo).
  const { perfil } = usePerfil()
  const nomes = useNomesPerfis()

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
      <p className="aviso-perfil">
        Importando para <strong>{nomes[perfil]}</strong>. Para importar para outra pessoa, troque o nome em “Olá” no Resumo.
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
            {resultado.novos} novos lançamentos de {nomes[perfil]}
          </strong>
          <ul>
            <li>{resultado.lidos} linhas lidas ({resultado.periodo.de.split('-').reverse().join('/')} a {resultado.periodo.ate.split('-').reverse().join('/')})</li>
            <li>{resultado.duplicados} já existiam</li>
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
