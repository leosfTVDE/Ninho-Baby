import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import '@fontsource-variable/fraunces/wght.css'
import '@fontsource-variable/fraunces/wght-italic.css'
import './index.css'
import { startUpdates } from './lib/update'

startUpdates()

// Home-screen icon saved from a family link but opened at "/" (older iPhones): go back to that baby's page.
{
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  const last = localStorage.getItem('ninho.family.last')
  if (standalone && location.pathname === '/' && last && !localStorage.getItem('ninho.auth.email')) location.replace(`/f/${last}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
