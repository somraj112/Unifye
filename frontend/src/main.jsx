import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider'
import { Toaster } from 'react-hot-toast'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { color: 'var(--forest)', background: 'white' },
          success: { iconTheme: { primary: 'var(--pine)', secondary: 'white' } },
          error: { iconTheme: { primary: 'var(--clay)', secondary: 'white' } },
        }}
      />
      <App />
    </AuthProvider>
  </StrictMode>,
)
