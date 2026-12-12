import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const wrangler = fileURLToPath(
  new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url),
)
const state = '.wrangler/synthetic-state'
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }

function run(args) {
  const result = spawnSync(process.execPath, [wrangler, ...args], {
    cwd,
    env,
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.signal) process.exit(1)
  return result.status ?? 1
}

const migration = run([
  'd1',
  'migrations',
  'apply',
  'bechat-local-synthetic',
  '--local',
  '--persist-to',
  state,
])
if (migration !== 0) process.exit(migration)
process.exit(
  run([
    'dev',
    '--local',
    '--no-tunnel',
    '--show-interactive-dev-session=false',
    '--ip',
    '127.0.0.1',
    '--port',
    '8787',
    '--persist-to',
    state,
    '--var',
    'BECHAT_LOCAL:synthetic-only',
  ]),
)
