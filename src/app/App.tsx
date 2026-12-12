import { Component, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Heart,
  Info,
  MessageCircle,
  Phone,
  Settings,
  Smartphone,
  WifiOff,
} from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ChatScreen } from '../features/chat/ChatScreen'
import { UniverseScreen } from '../features/universe/UniverseScreen'
import { CallsScreen } from '../features/calls/CallsScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { AuthDemoScreen } from '../features/auth-demo/AuthDemoScreen'
import { appAsset } from '../deployment'
import { Avatar, Modal } from '../ui/primitives'
import { demoUser } from '../data/fixtures'
import { dictionary, useI18n } from './i18n'
import { useSettings } from './stores'
import {
  useKeyboardViewport,
  useOnline,
  useSystemDark,
  useSystemReducedMotion,
} from './browser'
import { activatePwaUpdate, dismissPwaStatus, usePwaStatus } from './pwa'
import { version } from '../../package.json'

const sections = [
  { route: '/chat', key: 'chat', icon: MessageCircle },
  { route: '/universe', key: 'universe', icon: Heart },
  { route: '/calls', key: 'calls', icon: Phone },
  { route: '/settings', key: 'settings', icon: Settings },
] as const

function Brand() {
  const { t } = useI18n()
  return (
    <Link to="/chat" className="brand">
      <img src={appAsset('brand.svg')} alt="" width="42" height="42" />
      <span>
        <strong dir="ltr">
          bechat<span>.</span>
        </strong>
        <small>{t.tagline}</small>
      </span>
    </Link>
  )
}

function Navigation() {
  const { pathname } = useLocation()
  const { t } = useI18n()
  return (
    <nav className="navigation" aria-label={t.navigation}>
      {sections.map(({ route, key, icon: Icon }) => (
        <NavLink
          key={route}
          to={pathname === '/' && key === 'chat' ? '/' : route}
          end
        >
          <Icon size={20} strokeWidth={1.8} />
          <span>{t[key]}</span>
        </NavLink>
      ))}
    </nav>
  )
}

function InstallDialog({ onClose }: { onClose(): void }) {
  const { t } = useI18n()
  return (
    <Modal title={t.installTitle} onClose={onClose}>
      <ol className="install-steps">
        <li>{t.installStep1}</li>
        <li>{t.installStep2}</li>
        <li>{t.installStep3}</li>
      </ol>
      <p className="muted">{t.installNote}</p>
    </Modal>
  )
}

function Notices() {
  const { t } = useI18n()
  const online = useOnline()
  const storageError = useSettings((state) => state.storageError)
  const status = usePwaStatus((state) => state.status)
  return (
    <div className="notices">
      {!online && (
        <p className="notice" role="status">
          <WifiOff size={16} />
          {t.offline}
        </p>
      )}
      {storageError && (
        <p className="notice" role="alert">
          <Info size={16} />
          {t.storageError}
        </p>
      )}
      {status && (
        <div className="notice">
          <span role={status.endsWith('error') ? 'alert' : 'status'}>
            {status === 'update' && t.updateReady}
            {status === 'updating' && t.updating}
            {status === 'ready' && t.offlineReady}
            {status === 'registration-error' && t.workerError}
            {status === 'update-error' && t.updateError}
          </span>
          {status !== 'updating' && (
            <div className="notice-actions">
              {(status === 'update' || status === 'update-error') && (
                <button
                  type="button"
                  className="text-button"
                  onClick={activatePwaUpdate}
                >
                  {t.reload}
                </button>
              )}
              <button
                type="button"
                className="text-button"
                onClick={dismissPwaStatus}
              >
                {status === 'update' ? t.later : t.close}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function MissingPage() {
  const { t } = useI18n()
  return (
    <section className="center-state">
      <MessageCircle size={32} />
      <h1>{t.missingTitle}</h1>
      <p>{t.missingBody}</p>
      <Link className="button button--primary" to="/chat">
        {t.backToChat}
      </Link>
    </section>
  )
}

export function App() {
  const { t, language } = useI18n()
  const { ready, preferences } = useSettings()
  const [installOpen, setInstallOpen] = useState(false)
  const systemDark = useSystemDark()
  const systemReduced = useSystemReducedMotion()
  const theme =
    preferences.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : preferences.theme
  const reduced = systemReduced || preferences.reduceMotion
  const openInstallation = () => setInstallOpen(true)

  useKeyboardViewport()
  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'fa' ? 'rtl' : 'ltr'
    root.dataset.theme = theme
    root.dataset.density = preferences.density
    root.toggleAttribute('data-reduced-motion', reduced)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#241a25' : '#fff5f6')
  }, [language, theme, preferences.density, reduced])

  if (!ready)
    return (
      <div className="splash" role="status">
        <img src={appAsset('brand.svg')} width="72" height="72" alt="BeChat" />
        <span>{t.loading}</span>
      </div>
    )

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <Brand />
          </div>
          <Navigation />
          <div className="sidebar-bottom">
            <section className="demo-card">
              <span className="demo-card-dot" />
              <div>
                <strong>{t.demo}</strong>
                <p>{t.demoShort}</p>
              </div>
            </section>
            <button
              type="button"
              className="sidebar-install"
              onClick={openInstallation}
            >
              <Smartphone size={17} />
              {t.install}
            </button>
            <Link to="/settings" className="account">
              <Avatar src={demoUser.avatar} />
              <span>
                <strong>
                  <bdi>
                    {preferences.nickname.trim() || demoUser.name[language]}
                  </bdi>
                </strong>
                <small>
                  <bdi>BeChat · v{version}</bdi>
                </small>
              </span>
            </Link>
          </div>
        </aside>
        <main className="app-main">
          <Notices />
          <Routes>
            <Route path="/" element={<ChatScreen />} />
            <Route path="/chat" element={<ChatScreen />} />
            <Route path="/universe" element={<UniverseScreen />} />
            <Route path="/calls" element={<CallsScreen />} />
            <Route path="/auth-demo" element={<AuthDemoScreen />} />
            <Route
              path="/settings"
              element={<SettingsScreen onInstall={openInstallation} />}
            />
            <Route path="*" element={<MissingPage />} />
          </Routes>
        </main>
      </div>
      {installOpen && <InstallDialog onClose={() => setInstallOpen(false)} />}
    </>
  )
}

export class AppErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    const t =
      document.documentElement.lang === 'fa' ? dictionary.fa : dictionary.en
    return (
      <main className="splash">
        <img src={appAsset('brand.svg')} width="64" height="64" alt="BeChat" />
        <h1>{t.unexpectedTitle}</h1>
        <p>{t.unexpectedBody}</p>
        <button
          type="button"
          className="button button--primary"
          onClick={() => window.location.reload()}
        >
          {t.restart}
        </button>
      </main>
    )
  }
}
