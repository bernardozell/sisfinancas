import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, ScrollRestoration } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { CicloProvider } from './ciclo'
import { Layout } from './components/Layout'
import { Ajustes } from './pages/Ajustes'
import { Analise } from './pages/Analise'
import { Fixas } from './pages/Fixas'
import { Importar } from './pages/Importar'
import { Lancamentos } from './pages/Lancamentos'
import { Login } from './pages/Login'
import { Resumo } from './pages/Resumo'
import { SemAcesso } from './pages/SemAcesso'
import { useAuth } from './useAuth'

function Raiz() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}

const roteador = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Raiz />}>
      <Route element={<Layout />}>
        <Route index element={<Resumo />} />
        <Route path="lancamentos" element={<Lancamentos />} />
        <Route path="fixas" element={<Fixas />} />
        <Route path="importar" element={<Importar />} />
        <Route path="ajustes" element={<Ajustes />} />
        <Route path="analise" element={<Analise />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Route>,
  ),
)

export default function App() {
  const auth = useAuth()
  if (auth.status === 'carregando') return <div className="tela-centro" aria-busy="true" />
  if (auth.status === 'deslogado') return <Login />
  if (auth.status === 'nao-autorizado') return <SemAcesso />
  return (
    <CicloProvider>
      <RouterProvider router={roteador} />
    </CicloProvider>
  )
}
