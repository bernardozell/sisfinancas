import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { serve } from '@hono/node-server'
import { timingSafeEqual } from 'node:crypto'
import { Hono } from 'hono'
import { autenticar, NaoAutorizado, type Usuario } from './auth.ts'
import { config } from './config.ts'
import { PERFIS } from './dominio.ts'
import { ExtratoInvalido } from './extrato.ts'
import { repositorioDoUsuario } from './firestore.ts'
import { importarExtrato } from './importacao.ts'
import { criarServidorMcp } from './mcp.ts'

const app = new Hono<{ Variables: { usuario: Usuario } }>()

app.get('/api/saude', (c) => c.json({ ok: true }))

// --- MCP (Claude): chave fixa no cabeçalho, comparada em tempo constante.
function chaveMcpValida(cabecalho: string | undefined) {
  const recebida = Buffer.from(cabecalho?.match(/^Bearer (.+)$/)?.[1] ?? '')
  const esperada = Buffer.from(config.mcpToken)
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada)
}

app.all('/mcp', async (c) => {
  if (!chaveMcpValida(c.req.header('authorization'))) return c.json({ erro: 'Não autorizado' }, 401)
  // Sem sessão: cada requisição cria o servidor e o transporte (as ferramentas não guardam estado).
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await criarServidorMcp((perfil) => repositorioDoUsuario(config.mcpUid, perfil)).connect(transporte)
  return transporte.handleRequest(c.req.raw)
})

// --- API do app: login do Firebase.
app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/saude') return next()
  try {
    c.set('usuario', await autenticar(c.req.header('authorization')))
  } catch (erro) {
    if (erro instanceof NaoAutorizado) return c.json({ erro: 'Não autorizado' }, 401)
    throw erro
  }
  await next()
})

app.post('/api/extratos/importar', async (c) => {
  const { uid } = c.get('usuario')
  const corpo = await c.req.parseBody()
  const perfil = String(corpo.perfil ?? '')
  if (!PERFIS.includes(perfil as 'eu' | 'mae')) return c.json({ erro: 'Perfil inválido' }, 400)
  const arquivo = corpo.arquivo
  if (!(arquivo instanceof File)) return c.json({ erro: 'Arquivo ausente' }, 400)
  if (arquivo.size > config.tamanhoMaxArquivo) return c.json({ erro: 'Arquivo maior que 5 MB' }, 400)

  try {
    const dados = new Uint8Array(await arquivo.arrayBuffer())
    return c.json(await importarExtrato(repositorioDoUsuario(uid, perfil as 'eu' | 'mae'), perfil as 'eu' | 'mae', dados))
  } catch (erro) {
    if (erro instanceof ExtratoInvalido) return c.json({ erro: erro.message }, 422)
    // Nunca registrar o conteúdo do extrato em log.
    console.error('importação falhou:', erro instanceof Error ? erro.message : 'erro desconhecido')
    return c.json({ erro: 'Não foi possível importar o extrato agora.' }, 500)
  }
})

serve({ fetch: app.fetch, port: config.porta }, ({ port }) => console.log(`API na porta ${port}`))
