import {
  Bell,
  Eye,
  KeyRound,
  Laptop,
  Moon,
  Smartphone,
  Sun,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../app/i18n'
import { useSettings } from '../../app/stores'
import { PageHeading } from '../../ui/primitives'
import type { Density, Language } from '../../domain/models'
import { Diagnostics } from './Diagnostics'

const themeOptions = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Laptop },
] as const

const futureOptions = [
  { key: 'security', icon: KeyRound },
  { key: 'notifications', icon: Bell },
  { key: 'devices', icon: Laptop },
  { key: 'privacy', icon: Eye },
] as const

export function SettingsScreen({ onInstall }: { onInstall(): void }) {
  const { t } = useI18n()
  const { preferences, updatePreferences } = useSettings()
  return (
    <div className="page-scroll">
      <div className="page-content settings-page">
        <PageHeading title={t.settings}>{t.settingsSubtitle}</PageHeading>
        <section className="setting-card">
          <h2>{t.preferences}</h2>
          <div className="setting-row">
            <div>
              <label htmlFor="nickname">{t.nickname}</label>
              <small id="nickname-hint">{t.nicknameHint}</small>
            </div>
            <input
              id="nickname"
              aria-describedby="nickname-hint"
              type="text"
              maxLength={32}
              dir="auto"
              value={preferences.nickname}
              autoComplete="off"
              onChange={(event) =>
                updatePreferences({ nickname: event.target.value })
              }
            />
          </div>
          <div className="setting-row">
            <label htmlFor="language">{t.language}</label>
            <select
              id="language"
              value={preferences.language}
              onChange={(event) =>
                updatePreferences({ language: event.target.value as Language })
              }
            >
              <option value="en" lang="en">
                English
              </option>
              <option value="fa" lang="fa">
                فارسی
              </option>
            </select>
          </div>
        </section>
        <section className="setting-card">
          <h2>{t.appearance}</h2>
          <fieldset className="theme-fieldset">
            <legend>{t.theme}</legend>
            <div className="theme-options">
              {themeOptions.map(({ value, icon: Icon }) => (
                <label key={value}>
                  <input
                    className="sr-only"
                    type="radio"
                    name="theme"
                    value={value}
                    checked={preferences.theme === value}
                    onChange={() => updatePreferences({ theme: value })}
                  />
                  <span>
                    <Icon size={20} />
                    {t[value]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="setting-row">
            <label htmlFor="density">{t.density}</label>
            <select
              id="density"
              value={preferences.density}
              onChange={(event) =>
                updatePreferences({ density: event.target.value as Density })
              }
            >
              <option value="comfortable">{t.comfortable}</option>
              <option value="compact">{t.compact}</option>
            </select>
          </div>
          <div className="setting-row">
            <div>
              <label htmlFor="reduce-motion">{t.reduceMotion}</label>
              <small id="motion-hint">{t.reduceMotionHint}</small>
            </div>
            <label className="switch">
              <input
                id="reduce-motion"
                className="sr-only"
                type="checkbox"
                checked={preferences.reduceMotion}
                aria-describedby="motion-hint"
                onChange={(event) =>
                  updatePreferences({ reduceMotion: event.target.checked })
                }
              />
              <span />
            </label>
          </div>
        </section>
        <section className="setting-card">
          <h2>{t.futureSettings}</h2>
          <ul className="future-list">
            {futureOptions.map(({ key, icon: Icon }) => (
              <li key={key}>
                <Icon size={18} />
                <span>{t[key]}</span>
                <span className="pill">{t.planned}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/auth-demo"
            className="button button--secondary auth-demo-link"
          >
            <KeyRound size={17} />
            {t.authDemo}
          </Link>
        </section>
        <Diagnostics />
        <footer className="settings-footer">
          <button
            type="button"
            className="button button--secondary"
            onClick={onInstall}
          >
            <Smartphone size={17} />
            {t.install}
          </button>
          <p>{t.demo}</p>
        </footer>
      </div>
    </div>
  )
}
