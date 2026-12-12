import { expect, test } from '@playwright/test'

function route(baseURL: string | undefined, fragment: string) {
  return new URL(
    baseURL!.endsWith('/BeChat/') ? `#${fragment}` : fragment,
    baseURL,
  ).href
}

test('previews expiry and logout without persisting an identity or gating the fictional chat', async ({
  page,
  baseURL,
}) => {
  await page.goto(route(baseURL, '/settings'))
  await page.getByRole('link', { name: 'Authentication demo' }).click()
  await expect(
    page.getByRole('heading', { name: 'Welcome to BeChat' }),
  ).toBeVisible()
  const unexpectedRequests: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (
      request.method() !== 'GET' ||
      url.origin !== new URL(baseURL!).origin ||
      !/\/(?:demo\/laleh\.webp|assets\/[^/]+\.woff2)$/.test(url.pathname)
    ) {
      unexpectedRequests.push(request.url())
    }
  })
  await page.getByRole('button', { name: 'Open demo sign-in' }).click()
  await page.getByLabel('Fictional identity').selectOption('laleh')
  await page.getByRole('button', { name: 'Sign in with demo account' }).click()
  await expect(
    page.getByRole('heading', { name: 'Demo session active' }),
  ).toBeVisible()
  await expect(page.locator('.auth-demo-identity')).toHaveText('Laleh')
  await page.getByRole('button', { name: 'Simulate session expiry' }).click()
  await expect(
    page.getByRole('heading', { name: 'Demo session expired' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Back to demo sign-in' }).click()
  await page.getByRole('button', { name: 'Sign in with demo account' }).click()
  await page.getByRole('button', { name: 'Log out of demo' }).click()
  const dialog = page.getByRole('dialog', { name: 'Log out of the demo?' })
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(
    page.getByRole('heading', { name: 'Demo session active' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Log out of demo' }).click()
  await dialog.getByRole('button', { name: 'Log out of demo' }).click()
  await expect(
    page.getByRole('heading', { name: 'Welcome to BeChat' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Open demo sign-in' }).click()
  await expect(page.getByLabel('Fictional identity')).toHaveValue('arman')
  expect(unexpectedRequests).toEqual([])
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Welcome to BeChat' }),
  ).toBeVisible()
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Chat', exact: true })
    .click()
  await expect(
    page.getByRole('textbox', { name: 'Message', exact: true }),
  ).toBeVisible()
})

test('reopens the localized dark sign-in preview offline with no horizontal overflow', async ({
  page,
  context,
  baseURL,
}) => {
  await page.setViewportSize({ width: 320, height: 660 })
  await page.goto(route(baseURL, '/settings'))
  await page.getByText('Dark', { exact: true }).click()
  await page.getByLabel('Language', { exact: true }).selectOption('fa')
  await expect(
    page.getByRole('link', { name: 'نمونهٔ ورود به حساب' }),
  ).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true)
  await context.setOffline(true)
  const offline = await context.newPage()
  await offline.setViewportSize({ width: 320, height: 660 })
  await offline.goto(route(baseURL, '/auth-demo'))
  await expect(offline.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(offline.locator('html')).toHaveAttribute('data-theme', 'dark')
  await offline.getByRole('button', { name: 'باز کردن ورود آزمایشی' }).click()
  await expect(
    offline.getByRole('heading', { name: 'ورود آزمایشی', exact: true }),
  ).toBeVisible()
  const width = await offline
    .locator('.auth-demo')
    .evaluate((element) => element.scrollWidth)
  expect(width).toBeLessThanOrEqual(320)
})
