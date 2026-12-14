#!/usr/bin/env bash
# Publica a API e recarrega o Caddy/compose na VPS. O app é publicado pelo CI a cada push.
# Requer o host "sispersonal" no ~/.ssh/config (o mesmo do sispersonal: a VPS é uma só).
# Antes da primeira vez: docs/infra/01-vps.md (trechos do Caddyfile e do compose, .env e chave da conta de serviço).
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Script de deploy do CI"
ssh sispersonal 'mkdir -p /opt/sispersonal/financas/site /opt/sispersonal/financas/api'
scp infra/receber-site.sh sispersonal:/opt/sispersonal/financas/receber-site.sh

echo "==> Código da API"
tar -C api --exclude=node_modules --exclude='*.test.ts' -czf - package.json package-lock.json Dockerfile .dockerignore src \
  | ssh sispersonal 'tar -xzf - -C /opt/sispersonal/financas/api'

echo "==> Subindo o container da API"
ssh sispersonal 'cd /opt/sispersonal && docker compose up -d --build financas-api'

echo "==> Publicado em https://financas.sispersonal.training"
