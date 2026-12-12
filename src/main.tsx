import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/vazirmatn/wght.css'
import './styles/index.css'
import { App, AppErrorBoundary } from './app/App'
import { setupPwa } from './app/pwa'
import { useSettings } from './app/stores'

const Router = __BECHAT_FRAGMENT_ROUTES__ ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <Router>
        <App />
      </Router>
    </AppErrorBoundary>
  </StrictMode>,
)
void useSettings.getState().initialize()
setupPwa()
