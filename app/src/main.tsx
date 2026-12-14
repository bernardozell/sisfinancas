import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Poppins empacotada no app (funciona sem internet); só o alfabeto latino, que cobre o português.
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import './index.css'
import App from './App.tsx'
import { iniciarAtualizacao } from './atualizacao.ts'
import { AuthProvider } from './auth.tsx'
import { AvisoAtualizacao } from './components/AvisoAtualizacao.tsx'
import { PerfilProvider } from './perfil.tsx'

iniciarAtualizacao()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <PerfilProvider>
        <App />
        <AvisoAtualizacao />
      </PerfilProvider>
    </AuthProvider>
  </StrictMode>,
)
