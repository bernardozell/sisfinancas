# Finanças

Controle das finanças da família (as minhas e as da minha mãe) em PWA, substituindo uma planilha.

- **Importa o extrato** do banco (OFX ou CSV) e cria os lançamentos sozinho — pelo app ou pelo Claude, via **MCP**.
- **Classifica** cada lançamento em despesa fixa ou categoria variável, e **aprende regras** (`IFOOD*` → iFood) para os próximos.
- **Resumo do mês** como na planilha: despesa fixa, variável e total, por perfil ("Minhas" ou "Mãe"), trocando com um toque.

## Stack

PWA React + TypeScript + Vite · Login Google e Firestore (Firebase) · API Hono/Node na VPS Hostinger (Docker + Caddy) · CI no GitHub Actions. É a mesma stack do sispersonal.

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
