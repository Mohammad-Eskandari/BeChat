import { expect, test } from '@playwright/test'

test('serves a standalone manifest with valid icons and installation instructions', async ({
  page,
  request,
}) => {
  await page.goto('/settings')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/icons/apple-touch-icon.png',
  )
  const manifestHref = await page
    .locator('link[rel="manifest"]')
    .getAttribute('href')
  expect(manifestHref).toBeTruthy()
  const response = await request.get(manifestHref!)
  expect(response.ok()).toBe(true)
  const manifest = await response.json()
  expect(manifest).toMatchObject({
    id: '/',
    name: 'BeChat',
    start_url: '/',
    scope: '/',
    display: 'standalone',
  })
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
    ]),
  )
  for (const icon of manifest.icons) {
    const asset = await request.get(new URL(icon.src, page.url()).href)
    expect(asset.ok()).toBe(true)
    expect(asset.headers()['content-type']).toContain('image/png')
    const body = await asset.body()
    const [width, height] = icon.sizes.split('x').map(Number)
    expect(body.readUInt32BE(16)).toBe(width)
    expect(body.readUInt32BE(20)).toBe(height)
  }
  await page
    .locator('.settings-footer')
    .getByRole('button', { name: 'Install on iPhone' })
    .click()
  await expect(page.getByRole('dialog')).toContainText('Add to Home Screen')
})

test('reopens the application shell on an offline cold navigation', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Laleh', level: 1 }),
  ).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker?.controller)),
    )
    .toBe(true)
  const precached = await page.evaluate(async () => {
    const names = await caches.keys()
    const entries = await Promise.all(
      names.map(async (name) =>
        (await (await caches.open(name)).keys()).map(
          (request) => new URL(request.url).pathname,
        ),
      ),
    )
    return entries.flat()
  })
  expect(precached).toContain('/index.html')
  expect(
    precached.every((path) =>
      /^\/(?:index\.html|manifest\.webmanifest|brand\.svg|(?:icons|demo|assets)\/)/.test(
        path,
      ),
    ),
  ).toBe(true)
  await context.setOffline(true)
  const offlinePage = await context.newPage()
  await offlinePage.goto('/universe')
  await expect(
    offlinePage.getByRole('heading', { name: 'Our Universe', level: 1 }),
  ).toBeVisible()
  await expect(
    offlinePage.getByText('Offline · local demo available'),
  ).toBeVisible()
  await offlinePage
    .getByRole('navigation')
    .getByRole('link', { name: 'Chat' })
    .click()
  await offlinePage
    .getByRole('textbox', { name: 'Message', exact: true })
    .fill('Offline fictional note.')
  await offlinePage.getByRole('button', { name: 'Send locally' }).click()
  await expect(
    offlinePage.getByText('Offline fictional note.', { exact: true }),
  ).toBeVisible()
})
