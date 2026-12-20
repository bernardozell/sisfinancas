# Próximos passos

**Estado (2026-12-15):** no ar em `financas.sispersonal.training`. Firebase `sisfinancas-4439` (Firestore em `southamerica-east1`, regras publicadas), API `financas-api` e Caddy na VPS, DNS e HTTPS ok, chave de deploy do CI instalada (comando forçado `receber-site.sh`). CI do app funcionando (push em `app/**` publica) e bloco do Caddy/compose já no repo do sispersonal. Falta: concluir o primeiro login Google (URI de redirecionamento com o caminho `/__/auth/handler`, ver o roteiro) e, só se for usar o MCP, trocar `MCP_UID` (hoje `pendente`) pelo uid do primeiro login.

## Pendências

0. **(2026-12-20) Só OFX e só um perfil.** Código pronto, falta publicar: `app/**` sobe com o push; a API precisa de `scripts/deploy.sh`. Antes de reimportar, limpar o exercício de dezembro (22/11–21/12) na aba Lançamentos (*Selecionar* → *Todos* → *Excluir*) e importar o `.ofx`. Os `perfis/mae` antigos continuam no Firestore (apagar à mão no console, se quiser).

1. Primeiro login em `financas.sispersonal.training`; depois, para o MCP, colocar o uid (*Authentication → Usuários*) em `MCP_UID` no `.env` da VPS e reiniciar `financas-api` (ou fazer a API achar o uid pelo e-mail, dispensando a variável).
2. **Testar com extratos reais** (Nubank e Banco do Brasil): os leitores têm testes com formatos de exemplo, não com arquivos reais. Ajustar `api/src/extrato.ts` ao que o banco realmente exporta.
3. Conferir o Firestore em produção: a consulta de pendentes (`categoriaId == null` e `fixaId == null`) não precisa de índice composto, mas confirme que não aparece pedido de índice no console.
4. Testar o MCP no Claude e ajustar as descrições das ferramentas conforme o uso.

## Ideias (fora da v1)

- **Importar PDF** de extrato (leitura por IA, como o sispersonal faz com avaliações).
- **Open Finance** (Pluggy) no lugar do arquivo: a camada `importarExtrato` recebe movimentos já lidos, então uma nova fonte só precisa produzir `Movimento[]`. Custo/plano pessoal ainda não confirmado.
- Pagamento da fatura do cartão × lançamentos do cartão (evitar contar duas vezes).
- Marcar despesa fixa como paga sem lançamento; metas por categoria; visão combinada dos dois perfis (se fizer falta).
