# Próximos passos

**Estado (2026-12-14):** v1 escrita (app, API, MCP, infra, CI, docs) com o layout do Figma em tons de cinza; testes e build passando localmente. **Nada no ar ainda** — falta o roteiro de [colocar no ar](infra/01-colocar-no-ar.md) (projeto Firebase, DNS, VPS, segredos do GitHub).

## Pendências

1. Colocar no ar (Firebase, DNS, trechos do Caddyfile/compose também no repo do sispersonal, `.env`, chave de serviço, segredos do CI).
2. **Testar com extratos reais** (Nubank e Banco do Brasil): os leitores têm testes com formatos de exemplo, não com arquivos reais. Ajustar `api/src/extrato.ts` ao que o banco realmente exporta.
3. Conferir o Firestore em produção: a consulta de pendentes (`categoriaId == null` e `fixaId == null`) não precisa de índice composto, mas confirme que não aparece pedido de índice no console.
4. Testar o MCP no Claude e ajustar as descrições das ferramentas conforme o uso.

## Ideias (fora da v1)

- **Importar PDF** de extrato (leitura por IA, como o sispersonal faz com avaliações).
- **Open Finance** (Pluggy) no lugar do arquivo: a camada `importarExtrato` recebe movimentos já lidos, então uma nova fonte só precisa produzir `Movimento[]`. Custo/plano pessoal ainda não confirmado.
- Pagamento da fatura do cartão × lançamentos do cartão (evitar contar duas vezes).
- Marcar despesa fixa como paga sem lançamento; metas por categoria; visão combinada dos dois perfis (se fizer falta).
