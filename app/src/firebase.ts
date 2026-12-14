import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  // Em produção o login passa pelo próprio domínio (proxy do Caddy para /__/auth),
  // o que evita o bloqueio de cookies de terceiros no login por redirecionamento.
  authDomain: import.meta.env.DEV ? `${projectId}.firebaseapp.com` : window.location.host,
})

export const auth = getAuth(app)

// Cache local: o app continua funcionando com sinal ruim e sincroniza depois.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
