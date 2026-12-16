// Cliente da API da VPS (/api/*). Toda chamada leva o token de login do Firebase.
import { auth } from './firebase'
import type { Perfil } from './financas'

export class ErroApi extends Error {}

export type ResultadoImportacao = {
  lidos: number
  novos: number
  entradasIgnoradas?: number
  descricoesAtualizadas?: number
  perfilCorrigido?: number
  duplicados: number
  classificados: number
  naoClassificados: number
  periodo: { de: string; ate: string }
}

/** Envia o extrato (OFX ou CSV). A API lê, descarta o que já foi importado e aplica as regras. */
export async function importarExtrato(perfil: Perfil, arquivo: File): Promise<ResultadoImportacao> {
  const usuario = auth.currentUser
  if (!usuario) throw new ErroApi('Sessão expirada. Entre de novo.')
  const corpo = new FormData()
  corpo.append('perfil', perfil)
  corpo.append('arquivo', arquivo)
  let resposta: Response
  try {
    resposta = await fetch('/api/extratos/importar', {
      method: 'POST',
      body: corpo,
      headers: { Authorization: `Bearer ${await usuario.getIdToken()}` },
    })
  } catch {
    throw new ErroApi('Sem conexão com o servidor. Tente de novo quando tiver sinal.')
  }
  const json = (await resposta.json().catch(() => ({}))) as ResultadoImportacao & { erro?: string }
  if (!resposta.ok) throw new ErroApi(json.erro ?? `Erro no servidor (${resposta.status}).`)
  return json
}
