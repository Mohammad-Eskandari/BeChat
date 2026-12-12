import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { expect, test } from '@playwright/test'

const mimeTypes: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
}

test('activates a waiting worker and reloads a first-visit session only after confirmation', async ({
  page,
}) => {
  let revision = 1
  // An isolated origin serves the production output with a byte change in the worker.
  const server = createServer(async (request, response) => {
    const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
    if (
      !/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]*$/.test(path) ||
      path.includes('..')
    ) {
      response.writeHead(404).end()
      return
    }

    const file = path === '/' ? 'index.html' : path.slice(1)
    try {
      const body = await readFile(join('dist', file))
      const contentType = mimeTypes[extname(file)] ?? 'application/octet-stream'
      response.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      })
      if (file === 'sw.js')
        response.end(
          Buffer.concat([body, Buffer.from(`\n// revision ${revision}\n`)]),
        )
      else response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })

  try {
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    await page.goto(origin)
    const note = 'Fictional note before an update.'
    const localMessage = page.getByText(note, { exact: true })
    await expect
      .poll(() =>
        page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
      )
      .toBe(true)
    await page.getByRole('textbox', { name: 'Message', exact: true }).fill(note)
    await page.getByRole('button', { name: 'Send locally' }).click()
    await expect(localMessage).toBeVisible()

    revision = 2
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    await expect(page.getByText(/^An update is available/)).toBeVisible()
    await expect(localMessage).toBeVisible()
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'Update and reload' }).click(),
    ])
    await expect(
      page.getByRole('heading', { name: 'Laleh', level: 1 }),
    ).toBeVisible()
    await expect(localMessage).toHaveCount(0)
  } finally {
    server.close()
    server.closeAllConnections()
  }
})
