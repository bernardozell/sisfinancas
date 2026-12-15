# Finanças

Controle das finanças da família (as minhas e as da minha mãe) em PWA, substituindo uma planilha.

- **Importa o extrato** do banco (OFX ou CSV) e cria os lançamentos sozinho — pelo app ou pelo Claude, via **MCP**.
- **Classifica** cada lançamento em despesa fixa ou categoria variável, e **aprende regras** (`IFOOD*` → iFood) para os próximos.
- **Resumo do mês** como na planilha: despesa fixa, variável e total, por perfil ("Minhas" ou "Mãe"), trocando com um toque.

## Stack

PWA React + TypeScript + Vite · Login Google e Firestore (Firebase) · API Hono/Node na VPS Hostinger (Docker + Caddy) · CI no GitHub Actions. É a mesma stack do sispersonal.

## Arquitetura e deploy

```mermaid
flowchart LR
  dev["Computador do desenvolvedor"]
  subgraph gh["GitHub (bernardozell/sisfinancas)"]
    repo["Repositório (main)"]
    ci["GitHub Actions<br/>lint, testes, build do app"]
  end
  subgraph vps["VPS Hostinger (/opt/sispersonal)"]
    caddy["Caddy<br/>HTTPS e roteamento"]
    site["financas/site<br/>PWA (arquivos estáticos)"]
    api["financas-api<br/>Hono em Docker"]
  end
  subgraph fb["Firebase (sisfinancas-4439)"]
    auth["Authentication<br/>login Google"]
    fs[("Firestore<br/>southamerica-east1")]
  end
  user["Navegador / PWA"]
  claude["Claude (MCP)"]

  dev -- "git push (app/**)" --> repo
  repo --> ci
  ci -- "tar via SSH, chave com comando forçado" --> site
  dev -- "scripts/deploy.sh (api/**, infra/**)" --> api

  user -- "financas.sispersonal.training" --> caddy
  caddy -- "/" --> site
  caddy -- "/api/*" --> api
  claude -- "/mcp + MCP_TOKEN" --> caddy
  caddy -- "/mcp" --> api
  caddy -- "/__/* (login no mesmo domínio)" --> auth
  user -- "login e leitura/escrita" --> auth
  user --> fs
  api -- "conta de serviço" --> fs
```

| O que muda | Como publica |
|---|---|
| `app/**` | Automático: push na `main` → GitHub Actions → `receber-site.sh` na VPS |
| `api/**` e `infra/**` | Manual: `scripts/deploy.sh` do computador do desenvolvedor |
| `firestore.rules` | Manual: `firebase deploy --only firestore:rules` |

O Caddy é o mesmo do sispersonal e do sispaciente: ele atende os três sites. Detalhes em [Colocar no ar](docs/infra/01-colocar-no-ar.md).

## Documentação

- [Visão geral e escopo](docs/specs/00-visao-geral.md)
- [Estrutura do app](docs/app/estrutura.md) · [Design e cores](docs/app/design.md)
- [Colocar no ar: Firebase, VPS, CI e MCP](docs/infra/01-colocar-no-ar.md)
- [Próximos passos](docs/proximos-passos.md)
- Regras do projeto para o Claude Code: [`CLAUDE.md`](CLAUDE.md)

## Desenvolvimento

```bash
cd app && cp .env.example .env.local   # preencher com a config do Firebase
npm ci && npm run dev
cd api && npm ci && npm test           # Node 24
```
