import { createRemoteJWKSet, jwtVerify } from 'jose'
import { config } from './config.ts'

// Chaves públicas do Google para tokens do Firebase Auth (cacheadas pelo jose).
const chaves = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

export class NaoAutorizado extends Error {}

export type Usuario = { uid: string; email: string }

/** Valida o token de login do Firebase ("Authorization: Bearer ...") e a lista de acesso. */
export async function autenticar(cabecalho: string | undefined): Promise<Usuario> {
  const token = cabecalho?.match(/^Bearer (.+)$/)?.[1]
  if (!token) throw new NaoAutorizado('Token ausente')

  let payload
  try {
    ;({ payload } = await jwtVerify(token, chaves, {
      issuer: `https://securetoken.google.com/${config.projetoFirebase}`,
      audience: config.projetoFirebase,
    }))
  } catch {
    throw new NaoAutorizado('Token inválido')
  }

  const email = String(payload.email ?? '').toLowerCase()
  if (!payload.sub || payload.email_verified !== true || !config.emailsAutorizados.includes(email)) {
    throw new NaoAutorizado('Conta sem acesso')
  }
  return { uid: payload.sub, email }
}
