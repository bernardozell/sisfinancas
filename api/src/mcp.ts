import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { normalizar, PERFIS, type Lancamento } from './dominio.ts'
import { importarExtrato } from './importacao.ts'
import type { Repositorio } from './repositorio.ts'
import { resumirMes } from './resumo.ts'

const perfil = z.enum(PERFIS as [string, ...string[]]).describe('"eu" (Bernardo) ou "mae"')
const reais = (centavos: number) => centavos / 100

const texto = (obj: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(obj, null, 2) }] })
const erro = (mensagem: string) => ({ isError: true, content: [{ type: 'text' as const, text: mensagem }] })

const publico = (l: Lancamento) => ({ id: l.id, perfil: l.perfil, data: l.data, descricao: l.descricao, valor: reais(l.valor) })

/** Ferramentas do Claude para o fluxo: importar o extrato → classificar o que sobrou → conferir o mês. */
export function criarServidorMcp(repo: Repositorio) {
  const servidor = new McpServer({ name: 'sisfinancas', version: '1.0.0' })

  servidor.registerTool(
    'importar_extrato',
    {
      description:
        'Importa um extrato bancário (conteúdo de um arquivo OFX ou CSV, como texto). perfil "eu" (padrão) para as contas e o cartão do usuário; ' +
        '"mae" para um extrato da conta da mãe. Compras da mãe feitas no cartão dele entram como "eu" e são marcadas depois, em classificar_lancamento (mae: true). ' +
        'Só as saídas entram: créditos do extrato são ignorados, porque as entradas de dinheiro o usuário lança à mão no app. ' +
        'Lançamentos já importados antes são ignorados. Os novos passam pelas regras de classificação; ' +
        'o que nenhuma regra reconhece fica sem classificação (use listar_nao_classificados).',
      inputSchema: { perfil: perfil.default('eu'), conteudo: z.string().min(1).describe('Texto completo do arquivo OFX ou CSV') },
    },
    async ({ perfil: p, conteudo }) => {
      try {
        return texto(await importarExtrato(repo, p as 'eu' | 'mae', new TextEncoder().encode(conteudo)))
      } catch (e) {
        return erro(e instanceof Error ? e.message : 'Falha ao importar o extrato')
      }
    },
  )

  servidor.registerTool(
    'listar_nao_classificados',
    {
      description: 'Lista lançamentos ainda sem categoria nem despesa fixa, do mais recente ao mais antigo. Valor em reais (negativo = saída).',
      inputSchema: { perfil: perfil.optional(), limite: z.number().int().min(1).max(200).default(50) },
    },
    async ({ perfil: p, limite }) => texto((await repo.naoClassificados(p as 'eu' | 'mae' | undefined, limite)).map(publico)),
  )

  servidor.registerTool(
    'listar_categorias_e_fixas',
    { description: 'Categorias das despesas variáveis e despesas fixas cadastradas (use os nomes em classificar_lancamento).', inputSchema: {} },
    async () => {
      const [categorias, fixas] = await Promise.all([repo.categorias(), repo.fixas()])
      return texto({
        categorias: categorias.map((c) => c.nome),
        fixas: fixas.filter((f) => f.ativa).map((f) => ({ nome: f.nome, perfil: f.perfil, valor: reais(f.valor) })),
      })
    },
  )

  servidor.registerTool(
    'criar_categoria',
    { description: 'Cria uma categoria de despesa variável (ex.: "Lazer").', inputSchema: { nome: z.string().min(1).max(40) } },
    async ({ nome }) => {
      const existente = (await repo.categorias()).find((c) => normalizar(c.nome) === normalizar(nome))
      return texto(existente ?? (await repo.criarCategoria(nome.trim())))
    },
  )

  servidor.registerTool(
    'classificar_lancamento',
    {
      description:
        'Classifica um lançamento em UMA categoria (despesa variável) OU em uma despesa fixa, pelo nome. ' +
        'Com criar_regra, passa a classificar sozinho os próximos lançamentos cuja descrição contenha o padrão, ' +
        'e já aplica aos lançamentos sem classificação que combinem.',
      inputSchema: {
        id: z.string(),
        categoria: z.string().optional().describe('Nome de uma categoria existente'),
        fixa: z.string().optional().describe('Nome de uma despesa fixa existente'),
        mae: z.boolean().optional().describe('true = despesa da mãe (paga no cartão do usuário); false = do usuário. Omitido: não muda.'),
        criar_regra: z.boolean().default(false),
        padrao: z.string().optional().describe('Trecho da descrição para a regra (padrão: a descrição inteira)'),
      },
    },
    async ({ id, categoria, fixa, mae, criar_regra, padrao }) => {
      if (!!categoria === !!fixa) return erro('Informe categoria ou fixa (apenas uma).')
      const lancamento = await repo.obter(id)
      if (!lancamento) return erro('Lançamento não encontrado.')

      let categoriaId: string | null = null
      let fixaId: string | null = null
      if (categoria) {
        const achada = (await repo.categorias()).find((c) => normalizar(c.nome) === normalizar(categoria))
        if (!achada) return erro(`Categoria "${categoria}" não existe. Crie com criar_categoria.`)
        categoriaId = achada.id
      } else {
        const achada = (await repo.fixas()).find((f) => normalizar(f.nome) === normalizar(fixa!))
        if (!achada) return erro(`Despesa fixa "${fixa}" não existe.`)
        fixaId = achada.id
      }
      await repo.classificar(id, { categoriaId, fixaId }, mae === undefined ? undefined : mae ? 'mae' : 'eu')

      let aplicadas = 0
      if (criar_regra) {
        const trecho = padrao?.trim() || lancamento.descricao
        if (!normalizar(lancamento.descricao).includes(normalizar(trecho))) return erro('O padrão não aparece na descrição do lançamento.')
        const regra = await repo.criarRegra({ padrao: trecho, categoriaId, fixaId, perfil: null })
        for (const outro of await repo.naoClassificados(undefined, 1000)) {
          if (outro.id !== id && normalizar(outro.descricao).includes(normalizar(regra.padrao))) {
            await repo.classificar(outro.id, { categoriaId, fixaId })
            aplicadas++
          }
        }
      }
      return texto({ ok: true, regraCriada: criar_regra, tambemClassificados: aplicadas })
    },
  )

  servidor.registerTool(
    'resumo_mes',
    {
      description: 'Totais do mês (valores em reais): despesas fixas previstas e pagas, variáveis por categoria, não classificado e entradas.',
      inputSchema: { mes: z.string().regex(/^\d{4}-\d{2}$/).describe('AAAA-MM do mês em que o exercício financeiro TERMINA (2026-12 = o exercício de dezembro, p. ex. 22/11 a 21/12)'), perfil: perfil.optional() },
    },
    async ({ mes, perfil: p }) => {
      const [lancamentos, categorias, fixas] = await Promise.all([repo.doMes(mes, p as 'eu' | 'mae' | undefined), repo.categorias(), repo.fixas()])
      const r = resumirMes(lancamentos, categorias, p ? fixas.filter((f) => f.perfil === p) : fixas)
      return texto({
        fixasPrevistas: reais(r.fixasPrevistas),
        fixasPagas: reais(r.fixasPagas),
        variaveis: reais(r.variaveis),
        naoClassificado: reais(r.naoClassificado),
        entradas: reais(r.entradas),
        porCategoria: r.porCategoria.map((c) => ({ ...c, total: reais(c.total) })),
        fixas: r.fixas.map((f) => ({ nome: f.nome, previsto: reais(f.previsto), pago: reais(f.pago) })),
      })
    },
  )

  return servidor
}

