import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore, type DocumentData } from 'firebase-admin/firestore'
import { config } from './config.ts'
import { ehData, limitarDia, normalizar, periodoDoMes, type Calendario, type Lancamento, type Perfil, type Regra } from './dominio.ts'
import type { Categoria, Existente, Fixa, Repositorio } from './repositorio.ts'

// Credencial: GOOGLE_APPLICATION_CREDENTIALS aponta para o JSON da conta de serviço (montado no container).
const app = initializeApp({ credential: applicationDefault(), projectId: config.projetoFirebase })
const db = getFirestore(app)

const paraLancamento = (id: string, d: DocumentData): Lancamento => ({
  id,
  perfil: d.perfil,
  data: d.data,
  descricao: d.descricao,
  valor: d.valor,
  categoriaId: d.categoriaId ?? null,
  fixaId: d.fixaId ?? null,
  origem: d.origem ?? 'extrato',
})

/** Repositório do Firestore: tudo sob `usuarios/{uid}/...`, o mesmo caminho que o app lê e grava. */
export function repositorioDoUsuario(uid: string): Repositorio {
  const base = db.collection('usuarios').doc(uid)
  const col = (nome: string) => base.collection(nome)

  return {
    async regras() {
      const snap = await col('regras').get()
      return snap.docs.map((d) => ({
        id: d.id,
        padrao: d.get('padrao'),
        categoriaId: d.get('categoriaId') ?? null,
        fixaId: d.get('fixaId') ?? null,
        perfil: d.get('perfil') ?? null,
      }))
    },
    async categorias() {
      const snap = await col('categorias').get()
      return snap.docs.map((d) => ({ id: d.id, nome: d.get('nome') as string }))
    },
    async fixas() {
      const snap = await col('fixas').get()
      return snap.docs.map((d) => ({
        id: d.id,
        nome: d.get('nome'),
        valor: d.get('valor') ?? 0,
        perfil: d.get('perfil'),
        ativa: d.get('ativa') !== false,
      }))
    },
    async existentes(ids) {
      const achados = new Map<string, Existente | null>()
      for (let i = 0; i < ids.length; i += 150) {
        const parte = ids.slice(i, i + 150)
        const docs = await db.getAll(...parte.map((id) => col('lancamentos').doc(id)), ...parte.map((id) => col('excluidos').doc(id)))
        for (const d of docs) {
          if (!d.exists) continue
          if (d.ref.parent.id === 'excluidos') achados.set(d.id, null)
          else if (!achados.has(d.id)) achados.set(d.id, { descricao: d.get('descricao') ?? '', perfil: d.get('perfil') })
        }
      }
      return achados
    },
    async atualizar(mudancas) {
      for (let i = 0; i < mudancas.length; i += 400) {
        const lote = db.batch()
        for (const { id, ...campos } of mudancas.slice(i, i + 400)) lote.update(col('lancamentos').doc(id), campos)
        await lote.commit()
      }
    },
    async gravar(lancamentos) {
      for (let i = 0; i < lancamentos.length; i += 400) {
        const lote = db.batch()
        for (const { id, ...resto } of lancamentos.slice(i, i + 400)) {
          lote.set(col('lancamentos').doc(id), { ...resto, criadoEm: FieldValue.serverTimestamp() })
        }
        await lote.commit()
      }
    },
    async calendario(): Promise<Calendario> {
      const [usuario, snap] = await Promise.all([base.get(), col('exercicios').get()])
      return {
        fechamento: limitarDia(usuario.data()?.diaFechamento),
        exercicios: Object.fromEntries(
          snap.docs.map((d) => [d.id, { inicio: ehData(d.data().inicio) ? d.data().inicio : undefined, fim: ehData(d.data().fim) ? d.data().fim : undefined }]),
        ),
      }
    },
    async doMes(mes, perfil) {
      const [de, ate] = periodoDoMes(mes, await this.calendario())
      const snap = await col('lancamentos').where('data', '>=', de).where('data', '<=', ate).get()
      return snap.docs.map((d) => paraLancamento(d.id, d.data())).filter((l) => !perfil || l.perfil === perfil)
    },
    async naoClassificados(perfil, limite) {
      // Só saídas (entrada não é despesa). Sem filtro composto (evita índice): decidido aqui.
      const snap = await col('lancamentos').orderBy('data', 'desc').get()
      return snap.docs
        .map((d) => paraLancamento(d.id, d.data()))
        .filter((l) => l.valor < 0 && !l.categoriaId && !l.fixaId && (!perfil || l.perfil === perfil))
        .slice(0, limite)
    },
    async obter(id) {
      const d = await col('lancamentos').doc(id).get()
      return d.exists ? paraLancamento(d.id, d.data()!) : null
    },
    async classificar(id, destino, perfil) {
      await col('lancamentos').doc(id).update({ categoriaId: destino.categoriaId, fixaId: destino.fixaId, ...(perfil ? { perfil } : {}) })
    },
    async criarCategoria(nome): Promise<Categoria> {
      const ref = await col('categorias').add({ nome, criadoEm: FieldValue.serverTimestamp() })
      return { id: ref.id, nome }
    },
    async criarRegra(regra): Promise<Regra> {
      const ref = await col('regras').add({ ...regra, padrao: normalizar(regra.padrao) })
      return { id: ref.id, ...regra }
    },
  }
}

export type { Categoria, Fixa, Perfil }
