# Próximos passos

**Estado (2026-12-15):** no ar em `financas.sispersonal.training`. Firebase `sisfinancas-4439` (Firestore em `southamerica-east1`, regras publicadas), API `financas-api` e Caddy na VPS, DNS e HTTPS ok, chave de deploy do CI instalada (comando forçado `receber-site.sh`). Falta: login Google ativado no console, `MCP_UID` real no `.env` da VPS (hoje `pendente`) e o bloco do Caddy/compose também no repo do sispersonal.

## Pendências

1. Trechos do Caddyfile/compose também no repo do sispersonal (senão o próximo deploy dele apaga o Finanças); trocar `MCP_UID` no `.env` da VPS após o primeiro login e reiniciar `financas-api`.
2. **Testar com extratos reais** (Nubank e Banco do Brasil): os leitores têm testes com formatos de exemplo, não com arquivos reais. Ajustar `api/src/extrato.ts` ao que o banco realmente exporta.
3. Conferir o Firestore em produção: a consulta de pendentes (`categoriaId == null` e `fixaId == null`) não precisa de índice composto, mas confirme que não aparece pedido de índice no console.
4. Testar o MCP no Claude e ajustar as descrições das ferramentas conforme o uso.

## Ideias (fora da v1)

- **Importar PDF** de extrato (leitura por IA, como o sispersonal faz com avaliações).
- **Open Finance** (Pluggy) no lugar do arquivo: a camada `importarExtrato` recebe movimentos já lidos, então uma nova fonte só precisa produzir `Movimento[]`. Custo/plano pessoal ainda não confirmado.
- Pagamento da fatura do cartão × lançamentos do cartão (evitar contar duas vezes).
- Marcar despesa fixa como paga sem lançamento; metas por categoria; visão combinada dos dois perfis (se fizer falta).
