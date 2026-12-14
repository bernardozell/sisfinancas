// Atualização do app instalado (PWA).
// No iPhone, o app da tela de início volta do segundo plano sem recarregar, e o navegador não procura
// versão nova sozinho. Aqui o app procura ao abrir e sempre que volta para a frente. Achando uma:
// - com o app em segundo plano, aplica na hora (o personal não vê a recarga);
// - com o app na tela, avisa ("Nova versão disponível") e espera o toque — recarregar sozinho
//   poderia apagar um formulário preenchido pela metade. Se o app for para o segundo plano, aplica.
import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

let disponivel = false
const ouvintes = new Set<() => void>()
let atualizarSW: ((recarregar?: boolean) => Promise<void>) | undefined

function avisar(valor: boolean) {
  disponivel = valor
  ouvintes.forEach((ouvinte) => ouvinte())
}

/** Ativa a versão nova e recarrega o app. */
export function aplicarAtualizacao() {
  avisar(false)
  void atualizarSW?.(true)
}

export function iniciarAtualizacao() {
  atualizarSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (document.visibilityState === 'hidden') aplicarAtualizacao()
      else avisar(true)
    },
    onRegisteredSW(_url, registro) {
      if (!registro) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registro.update().catch(() => {}) // sem sinal: tenta na próxima
        else if (disponivel) aplicarAtualizacao()
      })
    },
  })
}

/** true quando há versão nova esperando o toque em "Atualizar". */
export function useAtualizacaoDisponivel() {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte)
      return () => ouvintes.delete(ouvinte)
    },
    () => disponivel,
  )
}
