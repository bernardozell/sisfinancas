# CLAUDE.md — sisfinancas

PWA para controlar as finanças da família (as do desenvolvedor), no lugar de uma planilha. Os lançamentos entram por **importação do extrato** (**só OFX**) — pelo app ou pelo **MCP**, que o Claude usa — e depois são classificados em despesa fixa ou categoria variável. Comece por [docs/specs/00-visao-geral.md](docs/specs/00-visao-geral.md), [docs/app/estrutura.md](docs/app/estrutura.md) e [docs/app/design.md](docs/app/design.md) (tema roxo; cores num bloco só).

**Retomando o trabalho?** [docs/proximos-passos.md](docs/proximos-passos.md) diz onde paramos e o que falta. Atualize-o ao encerrar cada sessão.

Projeto irmão: `../sispersonal` (mesma stack, mesma VPS). Quando faltar um padrão, olhe lá primeiro.

## Idioma

Tudo em **português do Brasil**: respostas, código (funções, variáveis, componentes, classes CSS), documentação e mensagens de commit.

## Git

- Desenvolvedor único. **Commit e push direto na `main`** — sem branches nem pull requests. Repositório: `github.com/bernardozell/sisfinancas`.
- Mensagem de commit: `área: resumo` (`app:`, `api:`, `docs:`, `infra:`, `ci:`).
- **Nunca** incluir atribuição ao Claude nos commits (sem `Co-Authored-By`, sem link de sessão).
- Desfazer algo publicado: `git revert <commit> && git push`.

## Antes de commitar

```bash
cd app && npm ci && npm run lint && npm test && npm run build
cd api && npm ci && npm run typecheck && npm test
```

Node.js 24 (a API roda `.ts` direto, sem build). O CI roda os mesmos passos.

## Deploy

| Mudança | Como publica |
|---|---|
| `app/**` | **Automático**: push na `main` → GitHub Actions → VPS |
| `api/**` e `infra/**` | **Manual**, do computador do desenvolvedor: `scripts/deploy.sh` (o CI só checa tipos e testes) |
| `firestore.rules` | **Manual**: `firebase deploy --only firestore:rules` |

Em sessão na nuvem não há chave SSH nem login do Firebase: faça a mudança e avise o desenvolvedor do que precisa publicar.

## Documentar cada entrega

Toda funcionalidade sai com a documentação no mesmo commit: spec em `docs/specs/`, `docs/app/estrutura.md` (pastas, rotas, convenções), `docs/infra/` (infraestrutura).

## Fatos do projeto

- **Domínio:** `financas.sispersonal.training` (subdomínio do domínio já pago; sem custo extra). Mesma VPS Hostinger, mesmo Caddy e mesmo Docker Compose do sispersonal, em `/opt/sispersonal/financas/`.
- **Dados:** Firestore, um espaço do usuário: `usuarios/{uid}/perfis/eu/...` (`lancamentos`, `categorias`, `fixas`, `regras`, `exercicios`, `excluidos`). No app, use sempre `useEspaco()`; na API, `repositorioDoUsuario(uid)`. Valores em **centavos** (negativo = saída). O perfil da mãe foi removido em 2026-12-20 (ela usa uma planilha); o nome `perfis/eu` ficou para não migrar dados nem ids, e os dados antigos de `perfis/mae` seguem no Firestore, sem uso.
- **Acesso:** só e-mails de `firestore.rules`, espelhados em `EMAILS_AUTORIZADOS` no `.env` da VPS — alterar os dois juntos.
- **API (`api/`):** Hono em Node. `/api/extratos/importar` (login Firebase) e `/mcp` (chave fixa `MCP_TOKEN`). Grava no Firestore com a conta de serviço.
- **Mês financeiro (exercício):** termina no fechamento do cartão e leva o nome do mês em que **termina** (dezembro = 22/11 a 21/12); fechamento padrão em `usuarios/{uid}/perfis/eu.diaFechamento` (21) e datas próprias por exercício em `.../perfis/eu/exercicios/{AAAA-MM}`. Nunca assuma o mês do calendário: use `periodoDoMes` e `mesDaData`.
- **Regras duplicadas de propósito:** `api/src/resumo.ts` ↔ `app/src/financas.ts`, `normalizar`, `periodoDoMes`, `mesDaData`, `limitarDia` e os tipos `Calendario`/`Exercicio` em `api/src/dominio.ts` ↔ `app/src/formatacao.ts`. Mudou um, mude o outro.
- **Privacidade:** nunca registrar em log o conteúdo de extratos nem descrições de lançamentos.
