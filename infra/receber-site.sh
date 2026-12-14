#!/usr/bin/env bash
# Recebe o build do PWA do Finanças (tar.gz pela entrada padrão) e publica em /opt/sispersonal/financas/site.
# É o único comando que a chave de deploy do GitHub Actions pode executar
# (comando forçado no ~/.ssh/authorized_keys do zell).
set -euo pipefail

SITE=/opt/sispersonal/financas/site
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

tar -xzf - -C "$TMP" --no-same-owner --no-same-permissions

if [ -n "$(find "$TMP" -type l -print -quit)" ]; then
  echo "erro: o build contém links simbólicos" >&2
  exit 1
fi
if [ ! -f "$TMP/index.html" ]; then
  echo "erro: index.html ausente no build" >&2
  exit 1
fi

mkdir -p "$SITE"
# Arquivos novos de /assets primeiro, para o index.html novo nunca apontar para arquivo ainda inexistente.
[ -d "$TMP/assets" ] && cp -r "$TMP/assets" "$SITE/"
cp -r "$TMP"/. "$SITE"/

echo "publicado em $(date -Is)"
