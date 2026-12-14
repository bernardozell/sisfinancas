function obrigatoria(nome: string) {
  const valor = process.env[nome]
  if (!valor) throw new Error(`Variável de ambiente ${nome} não definida`)
  return valor
}

export const config = {
  porta: Number(process.env.PORT ?? 3000),
  projetoFirebase: obrigatoria('FIREBASE_PROJECT_ID'),
  // Espelho da lista de firestore.rules: só esses e-mails usam a API.
  emailsAutorizados: obrigatoria('EMAILS_AUTORIZADOS')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  // Chave de acesso do MCP (Claude). Quem tem a chave lê e grava no espaço do MCP_UID — tratar como senha.
  mcpToken: obrigatoria('MCP_TOKEN'),
  mcpUid: obrigatoria('MCP_UID'),
  tamanhoMaxArquivo: 5 * 1024 * 1024,
}
