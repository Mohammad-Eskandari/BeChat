import { expect, test } from '@playwright/test'
import packageInfo from '../package.json' with { type: 'json' }
import { serveStatic } from './static-server'

test('serves direct fragment routes and all PWA resources within the project path', async ({
  page,
  request,
  baseURL,
}) => {
  const resourceFailures: string[] = []
  page.on('response', (response) => {
    if (response.status() >= 400) resourceFailures.push(response.url())
  })
  expect((await page.goto('./#/settings'))?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { name: 'Settings', level: 1 }),
  ).toBeVisible()
  expect((await page.reload())?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { name: 'Settings', level: 1 }),
  ).toBeVisible()
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/BeChat/icons/apple-touch-icon.png',
  )

  const manifestUrl = new URL(
    (await page.locator('link[rel="manifest"]').getAttribute('href'))!,
    baseURL,
  )
  expect(manifestUrl.pathname).toBe('/BeChat/manifest.webmanifest')
  const manifest = await (await request.get(manifestUrl.href)).json()
  expect(manifest).toMatchObject({
    id: '/BeChat/',
    start_url: '/BeChat/',
    scope: '/BeChat/',
    display: 'standalone',
  })
  for (const icon of manifest.icons) {
    const iconUrl = new URL(icon.src, manifestUrl)
    expect(iconUrl.pathname).toMatch(/^\/BeChat\/icons\//)
    expect((await request.get(iconUrl.href)).headers()['content-type']).toBe(
      'image/png',
    )
  }
  expect((await request.get('./settings')).status()).toBe(404)
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Our Universe' })
    .click()
  await expect(page).toHaveURL(/\/BeChat\/#\/universe$/)
  const photo = page.locator('.memory-grid img').first()
  await photo.scrollIntoViewIfNeeded()
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  expect(resourceFailures).toEqual([])
  const worker = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    return { scope: registration.scope, script: registration.active?.scriptURL }
  })
  expect(worker).toEqual({
    scope: baseURL,
    script: new URL('sw.js', baseURL).href,
  })
})

test('checks the actual host independently of browser hints and reopens offline', async ({
  page,
  context,
}) => {
  let marker = 'bechat-static-v1'
  const server = await serveStatic({
    directory: 'dist-pages',
    base: '/BeChat/',
    connectivityPayload: () => ({ service: marker }),
  })
  const settings = `${server.url}#/settings`
  try {
    await page.goto(settings)
    const diagnostics = page.getByRole('region', { name: 'Diagnostics' })
    await expect(
      diagnostics.getByText(packageInfo.version, { exact: true }),
    ).toBeVisible()
    await expect(diagnostics.locator('bdi[title]')).toHaveAttribute(
      'title',
      /^[a-f0-9]{40}$/,
    )
    await expect(diagnostics).toContainText('Online reported')
    await expect(diagnostics).toContainText('Not checked')
    await expect(
      diagnostics.getByText('Browser', { exact: true }),
    ).toBeVisible()
    await expect(diagnostics).toContainText('Active and controlling this page')

    const probe = page.waitForResponse('**/BeChat/connectivity.json')
    await diagnostics.getByRole('button', { name: 'Check connection' }).click()
    expect((await probe).fromServiceWorker()).toBe(false)
    await expect(diagnostics).toContainText('BeChat server reached')
    await expect(diagnostics).toContainText('No update detected')
    marker = 'wrong'
    await diagnostics.getByRole('button', { name: 'Check connection' }).click()
    await expect(diagnostics).toContainText(
      'BeChat server could not be verified',
    )
    await expect(diagnostics).toContainText('Online reported')
    marker = 'bechat-static-v1'

    const cachedProbe = await page.evaluate(async () =>
      Boolean(await caches.match(new URL('connectivity.json', location.href))),
    )
    expect(cachedProbe).toBe(false)
    await context.setOffline(true)
    const reopened = await context.newPage()
    await reopened.addInitScript(() =>
      Object.defineProperty(navigator, 'standalone', { value: true }),
    )
    await reopened.goto(settings)
    const offlineDiagnostics = reopened.getByRole('region', {
      name: 'Diagnostics',
    })
    await expect(offlineDiagnostics).toContainText('Offline reported')
    await expect(
      offlineDiagnostics.getByText('Standalone', { exact: true }),
    ).toBeVisible()
    await offlineDiagnostics
      .getByRole('button', { name: 'Check connection' })
      .click()
    await expect(offlineDiagnostics).toContainText(
      'BeChat server could not be verified',
    )
    await context.setOffline(false)
    await offlineDiagnostics
      .getByRole('button', { name: 'Check connection' })
      .click()
    await expect(offlineDiagnostics).toContainText('BeChat server reached')
  } finally {
    server.close()
  }
})

test('offers a deferred service worker update from Settings and preserves the fragment on reload', async ({
  page,
}) => {
  let revision = 1
  const server = await serveStatic({
    directory: 'dist-pages',
    base: '/BeChat/',
    workerRevision: () => revision,
  })
  try {
    await page.goto(`${server.url}#/settings`)
    const diagnostics = page.getByRole('region', { name: 'Diagnostics' })
    await expect(diagnostics).toContainText('Active and controlling this page')
    revision = 2
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    await page.getByRole('button', { name: 'Later', exact: true }).click()
    await expect(diagnostics).toContainText('Update waiting')
    await Promise.all([
      page.waitForEvent('load'),
      diagnostics.getByRole('button', { name: 'Update and reload' }).click(),
    ])
    await expect(page).toHaveURL(/#\/settings$/)
    await expect(diagnostics).toContainText('No update detected')
  } finally {
    server.close()
  }
})

test('keeps the composer available for mixed RTL input at narrow and short viewport sizes', async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize({ width: 320, height: 650 })
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('fa')
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'گفت‌وگو' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const composer = page.getByRole('textbox', { name: 'پیام', exact: true })
  const mixed = 'پیام آزمایشی سلام BeChat 🌙 '.repeat(28).trim()
  await composer.fill(mixed)
  expect(
    await composer.evaluate((field) => getComputedStyle(field).fontSize),
  ).toBe('16px')
  await expect(composer).toBeInViewport()
  await page.getByRole('button', { name: 'ارسال محلی' }).click()
  const message = page.getByText(mixed, { exact: true })
  await expect(message).toHaveAttribute('dir', 'auto')
  expect(
    await page
      .locator('.chat-panel')
      .evaluate((element) => element.scrollWidth),
  ).toBeLessThanOrEqual(320)

  await page.setViewportSize({ width: 844, height: 390 })
  await composer.fill('به‌روزرسانی BeChat 😊\nسطر دوم')
  await expect(composer).toBeInViewport()
  if (isMobile) {
    await composer.focus()
    await page.evaluate(() => {
      if (!window.visualViewport) throw new Error('Missing VisualViewport')
      Object.defineProperty(window.visualViewport, 'height', {
        configurable: true,
        value: 245,
      })
      window.visualViewport.dispatchEvent(new Event('resize'))
    })
    await expect(page.locator('html')).toHaveAttribute('data-keyboard', '')
    await expect(page.getByRole('navigation')).toBeHidden()
    expect(
      await composer.evaluate((field) => field.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(245)
  }
})
