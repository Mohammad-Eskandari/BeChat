import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/vazirmatn/wght.css'
import './styles/index.css'
import { App, AppErrorBoundary } from './app/App'
import { setupPwa } from './app/pwa'
import { useSettings } from './app/stores'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </StrictMode>,
)
void useSettings.getState().initialize()
setupPwa()
