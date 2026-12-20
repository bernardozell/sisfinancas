import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from './firebase'
import { useAuth, useUid } from './useAuth'

/** Caminho do espaço de dados do usuário, abaixo de `usuarios/`: `{uid}/perfis/eu`. Só depois do login. */
export function useEspaco() {
  const uid = useUid()
  return `${uid}/perfis/eu`
}

/** Primeiro nome para a saudação: `usuarios/{uid}/perfis/eu.nome`, se houver; senão o do Google. */
export function useNome(): string {
  const auth = useAuth()
  const uid = useUid()
  const [nome, setNome] = useState<string>()
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'usuarios', uid, 'perfis', 'eu'),
        (snap) => setNome(typeof snap.data()?.nome === 'string' ? snap.data()!.nome : undefined),
        () => setNome(undefined),
      ),
    [uid],
  )
  const doGoogle = auth.status === 'autorizado' ? auth.user.displayName?.split(' ')[0] : undefined
  return nome ?? doGoogle ?? 'Eu'
}
