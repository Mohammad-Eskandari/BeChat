import { useEffect, useRef, useState } from 'react'
import {
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  LockKeyhole,
  LogOut,
  TimerReset,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../app/i18n'
import { appAsset } from '../../deployment'
import { demoPartner, demoUser } from '../../data/fixtures'
import { Avatar, IconButton, Modal } from '../../ui/primitives'
import { authDemoCopy } from './copy'

const identities = [demoUser, demoPartner]
const outcomes = ['success', 'error', 'unauthorized'] as const
type Outcome = (typeof outcomes)[number]
type Step = 'welcome' | 'signIn' | 'loading' | 'expired' | Outcome

export function AuthDemoScreen() {
  const { t, language } = useI18n()
  const copy = authDemoCopy[language]
  const [step, setStep] = useState<Step>('welcome')
  const [identity, setIdentity] = useState(demoUser)
  const [outcome, setOutcome] = useState<Outcome>('success')
  const [showPassword, setShowPassword] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (step === 'loading') return
    heading.current?.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    if (step !== 'loading') return
    const timer = window.setTimeout(() => setStep(outcome), 450)
    return () => window.clearTimeout(timer)
  }, [step, outcome])

  function openSignIn() {
    setShowPassword(false)
    setOutcome('success')
    setStep('signIn')
  }

  function logout() {
    setConfirmLogout(false)
    setIdentity(demoUser)
    setShowPassword(false)
    setOutcome('success')
    setStep('welcome')
  }

  const signIn = step === 'signIn' || step === 'loading'
  const result = {
    success: {
      title: copy.signedIn,
      body: copy.sessionBody,
      icon: CircleCheck,
    },
    error: {
      title: copy.signInError,
      body: copy.signInErrorBody,
      icon: CircleAlert,
    },
    unauthorized: {
      title: copy.unauthorized,
      body: copy.unauthorizedBody,
      icon: LockKeyhole,
    },
    expired: { title: copy.expired, body: copy.expiredBody, icon: TimerReset },
  }
  const currentResult = step === 'welcome' || signIn ? undefined : result[step]

  return (
    <div className="page-scroll auth-demo">
      <div className="auth-demo-card">
        <div className="auth-demo-art" aria-hidden="true">
          <img src={appAsset('demo/coast.webp')} alt="" />
          <div className="auth-demo-art-caption">
            <Heart size={20} />
            <span>{t.tagline}</span>
          </div>
        </div>
        <section className="auth-demo-panel" aria-labelledby="auth-demo-title">
          <header className="auth-demo-header">
            <img src={appAsset('brand.svg')} alt="" width="42" height="42" />
            <span className="pill">{t.authDemo}</span>
          </header>
          <h1 id="auth-demo-title" ref={heading} tabIndex={-1}>
            {step === 'welcome'
              ? copy.welcome
              : signIn
                ? copy.signIn
                : currentResult?.title}
          </h1>
          <p className="muted">
            {step === 'welcome'
              ? copy.welcomeBody
              : signIn
                ? copy.signInBody
                : currentResult?.body}
          </p>
          {step === 'welcome' && (
            <button
              type="button"
              className="button button--primary"
              onClick={openSignIn}
            >
              <KeyRound size={17} />
              {copy.openSignIn}
            </button>
          )}
          {signIn && (
            <fieldset
              className="auth-demo-form"
              disabled={step === 'loading'}
              aria-busy={step === 'loading'}
            >
              <label>
                <span>{copy.identity}</span>
                <select
                  value={identity.id}
                  onChange={(event) => {
                    const selected = identities.find(
                      ({ id }) => id === event.target.value,
                    )
                    if (selected) setIdentity(selected)
                  }}
                >
                  {identities.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name[language]}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className="auth-demo-label">{copy.password}</span>
                <div className="auth-demo-password">
                  <bdi
                    dir="ltr"
                    aria-label={showPassword ? undefined : copy.hiddenPassword}
                  >
                    {showPassword ? 'BeChat-example-only' : '••••••••••••'}
                  </bdi>
                  <IconButton
                    label={showPassword ? copy.hidePassword : copy.showPassword}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </IconButton>
                </div>
              </div>
              <label>
                <span>{copy.scenario}</span>
                <select
                  value={outcome}
                  onChange={(event) => {
                    const selected = outcomes.find(
                      (candidate) => candidate === event.target.value,
                    )
                    if (selected) setOutcome(selected)
                  }}
                >
                  {outcomes.map((item) => (
                    <option key={item} value={item}>
                      {copy[item]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="button button--primary"
                onClick={() => setStep('loading')}
              >
                {step === 'loading' ? copy.loading : copy.submit}
              </button>
            </fieldset>
          )}
          {step === 'loading' && (
            <span className="sr-only" role="status">
              {copy.loading}
            </span>
          )}
          {currentResult && (
            <div className="auth-demo-result">
              <div className="auth-demo-result-icon" aria-hidden="true">
                <currentResult.icon size={22} />
              </div>
              {step === 'success' ? (
                <>
                  <div className="auth-demo-identity">
                    <Avatar src={identity.avatar} />
                    <strong>{identity.name[language]}</strong>
                  </div>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => setStep('expired')}
                  >
                    {copy.expire}
                  </button>
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => setConfirmLogout(true)}
                  >
                    <LogOut size={17} />
                    {copy.logout}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="button button--primary"
                  onClick={openSignIn}
                >
                  {copy.tryAgain}
                </button>
              )}
            </div>
          )}
          <footer className="auth-demo-footer">
            <p>{copy.notice}</p>
            <Link to="/settings" className="button button--secondary">
              {copy.back}
            </Link>
          </footer>
        </section>
      </div>
      {confirmLogout && (
        <Modal title={copy.logoutTitle} onClose={() => setConfirmLogout(false)}>
          <p>{copy.logoutBody}</p>
          <div className="dialog-actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirmLogout(false)}
            >
              {t.cancel}
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={logout}
            >
              {copy.logout}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
