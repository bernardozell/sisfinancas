import { ArrowLeftRight, FileUp, House, ListChecks, Settings } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useNaoClassificados } from '../dados'
import { useUid } from '../useAuth'

const ABAS = [
  { para: '/', Icone: House, nome: 'Resumo' },
  { para: '/lancamentos', Icone: ListChecks, nome: 'Lançamentos' },
  { para: '/fixas', Icone: ArrowLeftRight, nome: 'Fixas' },
  { para: '/importar', Icone: FileUp, nome: 'Importar' },
  { para: '/ajustes', Icone: Settings, nome: 'Ajustes' },
]

export function Layout() {
  const uid = useUid()
  const pendentes = useNaoClassificados(uid)?.length ?? 0
  return (
    <div className="layout">
      <main className="conteudo">
        <Outlet />
      </main>
      <nav className="abas">
        {ABAS.map(({ para, Icone, nome }) => (
          <NavLink key={para} to={para} end={para === '/'} className="aba" aria-label={nome} title={nome}>
            <span className="aba-icone">
              <Icone strokeWidth={1.75} aria-hidden />
              {para === '/lancamentos' && pendentes > 0 && <span className="selo">{pendentes > 99 ? '99+' : pendentes}</span>}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
