import { approvedTargets } from './approved-targets'
import { createBrowserTransport } from './browser-transport'
import { runQualification } from './probe'

const target = document.querySelector<HTMLSelectElement>('#target')!
const baseline = document.querySelector<HTMLButtonElement>('#baseline')!
const reconnect = document.querySelector<HTMLButtonElement>('#reconnect')!
const cancel = document.querySelector<HTMLButtonElement>('#cancel')!
const result = document.querySelector('#result')!
const approval = document.querySelector('#approval')!
let current: AbortController | null = null
let baselineComplete = false

for (const [index, item] of approvedTargets.entries()) {
  target.add(new Option(item.label, String(index)))
}

function refresh() {
  const unavailable = Boolean(current) || approvedTargets.length === 0
  target.disabled = unavailable
  baseline.disabled = unavailable
  reconnect.disabled = unavailable || !baselineComplete
  cancel.disabled = !current
  const selected = approvedTargets[Number(target.value)]
  if (selected) approval.textContent = `Approval ${selected.approvalReference}`
}

async function run(label: string) {
  const selected = approvedTargets[Number(target.value)]
  if (!selected || current) return
  const controller = new AbortController()
  current = controller
  refresh()
  try {
    const report = await runQualification(
      createBrowserTransport(selected),
      controller.signal,
    )
    const heading = selected.webSocket ? label : `${label} · HTTPS only`
    result.textContent += `${heading}\n${report
      .map((item) => `${item.step}  ${item.outcome}  ${item.milliseconds} ms`)
      .join('\n')}\n\n`
    baselineComplete = !controller.signal.aborted
  } catch {
    result.textContent +=
      'The approved target configuration could not be used.\n'
  } finally {
    current = null
    refresh()
  }
}

target.addEventListener('change', () => {
  baselineComplete = false
  result.textContent = ''
  refresh()
})
baseline.addEventListener('click', () => {
  void run('Baseline')
})
reconnect.addEventListener('click', () => {
  void run('After reconnection')
})
cancel.addEventListener('click', () => current?.abort())
window.addEventListener('pagehide', () => current?.abort())
refresh()
