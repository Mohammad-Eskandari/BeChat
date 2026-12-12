import { useEffect, useRef, useState } from 'react'
import { version } from '../../../package.json'
import { useOnline, useStandalone } from '../../app/browser'
import { useI18n } from '../../app/i18n'
import { activatePwaUpdate, usePwaStatus } from '../../app/pwa'
import {
  appAsset,
  connectivityMarker,
  connectivityPath,
} from '../../deployment'

type Connectivity = 'unchecked' | 'checking' | 'reachable' | 'failed'

export function Diagnostics() {
  const { t } = useI18n()
  const online = useOnline()
  const standalone = useStandalone()
  const { worker, hasUpdate, status } = usePwaStatus()
  const [connectivity, setConnectivity] = useState<Connectivity>('unchecked')
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  async function checkConnection() {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setConnectivity('checking')
    const timeout = window.setTimeout(() => controller.abort(), 6_000)
    try {
      const response = await fetch(appAsset(connectivityPath), {
        cache: 'no-store',
        credentials: 'omit',
        mode: 'same-origin',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Unsuccessful connectivity response')
      const marker: { service?: unknown } | null = await response.json()
      setConnectivity(
        marker?.service === connectivityMarker ? 'reachable' : 'failed',
      )
    } catch {
      setConnectivity('failed')
    } finally {
      window.clearTimeout(timeout)
      request.current = null
    }
  }

  const workerLabels = {
    development: t.workerDevelopment,
    unsupported: t.workerUnsupported,
    registering: t.workerRegistering,
    registered: t.workerRegistered,
    controlled: t.workerControlled,
    failed: t.workerFailed,
  }
  const connectionLabels = {
    unchecked: t.connectionUnchecked,
    checking: t.connectionChecking,
    reachable: t.connectionReachable,
    failed: t.connectionFailed,
  }

  return (
    <section className="setting-card" aria-labelledby="diagnostics-heading">
      <h2 id="diagnostics-heading">{t.diagnostics}</h2>
      <dl className="diagnostics-list">
        <div>
          <dt>{t.version}</dt>
          <dd>
            <bdi>{version}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t.buildCommit}</dt>
          <dd>
            <bdi dir="ltr" title={__BECHAT_COMMIT__ ?? undefined}>
              {__BECHAT_COMMIT__?.slice(0, 12) ?? t.unknownBuild}
            </bdi>
          </dd>
        </div>
        <div>
          <dt>{t.networkHint}</dt>
          <dd role="status">{online ? t.networkOnline : t.networkOffline}</dd>
        </div>
        <div>
          <dt>{t.connectionResult}</dt>
          <dd role="status">{connectionLabels[connectivity]}</dd>
        </div>
        <div>
          <dt>{t.displayMode}</dt>
          <dd>{standalone ? t.standaloneMode : t.browserMode}</dd>
        </div>
        <div>
          <dt>{t.serviceWorker}</dt>
          <dd role="status">{workerLabels[worker]}</dd>
        </div>
        <div>
          <dt>{t.applicationUpdate}</dt>
          <dd role="status">
            {status === 'updating'
              ? t.updating
              : hasUpdate
                ? t.updateAvailable
                : t.noWaitingUpdate}
          </dd>
        </div>
      </dl>
      <p className="diagnostics-note">{t.connectionNote}</p>
      <div className="diagnostics-actions">
        <button
          type="button"
          className="button button--secondary"
          disabled={connectivity === 'checking'}
          onClick={() => void checkConnection()}
        >
          {t.checkConnection}
        </button>
        {hasUpdate && status !== 'updating' && (
          <button
            type="button"
            className="button button--secondary"
            onClick={activatePwaUpdate}
          >
            {t.reload}
          </button>
        )}
      </div>
    </section>
  )
}
