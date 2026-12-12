import { expect, test } from '@playwright/test'
import { serveStatic } from './static-server'

test('activates a waiting worker and reloads a first-visit session only after confirmation', async ({
  page,
}) => {
  let revision = 1
  const server = await serveStatic({
    directory: 'dist',
    base: '/',
    workerRevision: () => revision,
  })

  try {
    await page.goto(server.url)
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
  }
})
