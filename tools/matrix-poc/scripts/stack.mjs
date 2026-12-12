import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const state = new URL('../.local/', import.meta.url)
const envFile = new URL('stack.env', state)
const configFile = new URL('homeserver.json', state)
const logFile = new URL('log.json', state)
const secret = () => randomBytes(32).toString('hex')

export function prepare() {
  const existing = [envFile, configFile, logFile].map(existsSync)
  if (existing.every(Boolean)) return
  if (existing.some(Boolean))
    throw new Error(
      'Restore the complete ignored .local/ configuration as a set.',
    )
  mkdirSync(state, { recursive: true, mode: 0o700 })
  const password = secret()
  const configuration = {
    server_name: 'bechat-lab.test',
    public_baseurl: 'http://127.0.0.1:8418/',
    pid_file: '/data/homeserver.pid',
    listeners: [
      {
        port: 8008,
        type: 'http',
        tls: false,
        bind_addresses: ['0.0.0.0'],
        resources: [{ names: ['client'], compress: false }],
      },
    ],
    database: {
      name: 'psycopg2',
      args: {
        user: 'synapse',
        password,
        database: 'synapse',
        host: 'postgres',
        cp_min: 1,
        cp_max: 4,
      },
    },
    log_config: '/lab/log.json',
    media_store_path: '/data/media_store',
    signing_key_path: '/data/bechat-lab.test.signing.key',
    registration_shared_secret: secret(),
    macaroon_secret_key: secret(),
    form_secret: secret(),
    enable_registration: false,
    allow_guest_access: false,
    allow_public_rooms_without_auth: false,
    allow_public_rooms_over_federation: false,
    user_directory: { enabled: false },
    enable_authenticated_media: true,
    enable_media_repo: true,
    url_preview_enabled: false,
    allow_profile_lookup_over_federation: false,
    federation_domain_whitelist: [],
    trusted_key_servers: [],
    suppress_key_server_warning: true,
    report_stats: false,
    max_upload_size: '5M',
  }
  const logging = {
    version: 1,
    handlers: { console: { class: 'logging.StreamHandler' } },
    root: { level: 'WARNING', handlers: ['console'] },
    disable_existing_loggers: false,
  }
  writeFileSync(envFile, `POSTGRES_PASSWORD=${password}\n`, {
    flag: 'wx',
    mode: 0o600,
  })
  // The unprivileged Synapse image needs to read these via the private directory mount.
  writeFileSync(configFile, JSON.stringify(configuration, null, 2), {
    flag: 'wx',
    mode: 0o644,
  })
  writeFileSync(logFile, JSON.stringify(logging, null, 2), {
    flag: 'wx',
    mode: 0o644,
  })
}

export function compose(args, options = {}) {
  const project = options.project ? ['--project-name', options.project] : []
  const result = spawnSync(
    'docker',
    ['compose', '--env-file', '.local/stack.env', ...project, ...args],
    {
      cwd,
      encoding: 'utf8',
      stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      timeout: options.capture ? 20_000 : 240_000,
    },
  )
  if (result.error) throw result.error
  if (result.status !== 0)
    throw new Error(
      `Compose ${args[0]} failed with status ${result.status}. ${result.stderr ?? ''}`,
    )
  return result.stdout
}

export function startStack(project) {
  try {
    compose(['up', '-d', '--wait'], { project })
  } catch (error) {
    try {
      compose(['logs', '--no-color', '--tail=35', 'synapse'], { project })
    } catch {
      // Preserve the startup error if Docker cannot retrieve logs.
    }
    throw error
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const action = process.argv[2]
  if (action === 'prepare' || action === 'up') prepare()
  if (action === 'up') startStack()
  else if (action === 'down') compose(['down'])
  else if (action !== 'prepare') throw new Error('Use prepare, up or down.')
}
