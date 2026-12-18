# Estrutura do projeto

```
app/            PWA (React + TypeScript + Vite)
api/            API (Hono, Node 24 rodando .ts direto): importação do extrato e MCP
infra/          trechos de Caddyfile e compose para a VPS, modelo do .env, script de deploy do CI
scripts/        deploy.sh (API e infra) e gerar_icones.mjs
docs/           specs e guias
firestore.rules acesso aos dados
```

## app/src

| Arquivo | O que faz |
|---|---|
| `main.tsx`, `App.tsx` | entrada e rotas; login → `Login`, sem acesso → `SemAcesso` |
| `auth.tsx`, `useAuth.ts`, `firebase.ts` | login Google; checagem de acesso lendo `usuarios/{uid}` |
| `ciclo.tsx` + `useCiclo.ts` | calendário financeiro: fechamento padrão (`usuarios/{uid}.diaFechamento`, 21) e exercícios com datas próprias (`usuarios/{uid}/exercicios/{AAAA-MM do fim}`: `inicio`, `fim`). O app só aparece depois de lê-los. `periodoDoMes`, `mesDaData` e `mesAtual(cal)` em `formatacao.ts`; a edição das datas é a folha do `SeletorMes` |
| `perfil.tsx` | pessoa em foco (`eu`/`mae`), guardada no aparelho; `useEspaco()` dá o caminho do espaço dela (`{uid}/perfis/{perfil}`), que toda leitura/gravação usa; `useNomesPerfis()`; põe `data-perfil` no `<html>` (tema marrom) |
| `financas.ts` | tipos e regras puras: resumo do mês, achar regra, modelo da planilha (com `financas.test.ts`) |
| `formatacao.ts` | reais, meses, normalização de texto (puro) |
| `dados.ts` | hooks de leitura (Firestore em tempo real) e gravações |
| `api.ts` | envio do extrato à API com o token do login |
| `memoria.ts`, `atualizacao.ts` | tela não pisca ao trocar de aba; aviso de versão nova (copiados do sispersonal) |
| `components/Controles.tsx` | `Pagina` (faixa + folha), `SeletorPessoa` ("Olá, Fulano ▾"), `SeletorMes`, `ItemLista`/`Azulejo`, `Anel`, `Folha` (sheet), `Vazio`, `Carregando` |
| `components/GraficoSemanas.tsx` | barras fixas × variáveis por semana, em SVG |
| `components/Layout.tsx` | barra de abas, com contador de pendentes |
| `pages/` | `Resumo` (+ folha com os lançamentos de cada fixa/categoria, que reusa `ClassificarFolha`), `Lancamentos` (+ folhas de classificar e de novo lançamento: gasto ou entrada), `Fixas`, `Importar`, `Ajustes` |

## Rotas

`/` Resumo · `/analise` (aberta pelo cartão do Resumo) · `/lancamentos` · `/fixas` · `/importar` · `/ajustes`

## Firestore (`usuarios/{uid}/perfis/{eu|mae}/...`: um espaço por pessoa)

O documento `perfis/{perfil}` guarda `diaFechamento` e, na mãe, `nome`. `App.tsx` remonta as telas (`key={perfil}`) ao trocar de pessoa.

| Coleção | Campos |
|---|---|
| `lancamentos` | `data` (AAAA-MM-DD), `descricao`, `valor` (centavos), `categoriaId`, `fixaId` (ambos `null` = pendente), `origem` (`extrato`/`manual`). O id do documento é o id estável do extrato |
| `categorias` | `nome` |
| `fixas` | `nome`, `valor`, `ativa` |
| `regras` | `padrao` (normalizado), `categoriaId` ou `fixaId` |

Consultas usadas (todas sem índice composto): `data` em intervalo (mês) e `categoriaId == null` + `fixaId == null` (pendentes).

## api/src

| Arquivo | O que faz |
|---|---|
| `extrato.ts` | leitura de OFX e CSV (Nubank extrato/fatura, genérico) |
| `dominio.ts` | tipos, normalização, regras, ids estáveis |
| `importacao.ts` | importar: ler → descartar duplicados → aplicar regras → gravar |
| `repositorio.ts`, `firestore.ts` | interface de dados e implementação com a conta de serviço |
| `mcp.ts` | ferramentas do MCP |
| `index.ts` | rotas `/api/extratos/importar` (Firebase) e `/mcp` (chave fixa) |
| `auth.ts`, `config.ts` | validação do token do Firebase e variáveis de ambiente |

## Convenções

Valores em centavos · datas `AAAA-MM-DD` · textos em português · nunca logar descrição de lançamento · ver "Regras duplicadas" no `CLAUDE.md`.
